package main

// Constant save reading. One watcher in the exe follows two things:
//   - current_run.save: the game rewrites it when you enter a room and when a fight ends.
//   - logs/godot.log: the game logs rewards, potions, card picks and fights as they happen,
//     so the advisor can update between save writes.
// Every advisor window long-polls /api/live and gets changes the moment they land,
// even when its tab is in the background.

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
)

type liveEvent struct {
	ID    int64    `json:"id"`
	K     string   `json:"k"`
	P     string   `json:"p,omitempty"`
	X     string   `json:"x,omitempty"`
	N     int      `json:"n,omitempty"`
	Cards []string `json:"cards,omitempty"`
	Room  string   `json:"room,omitempty"`
	Desc  []string `json:"desc,omitempty"`
}

var lv = struct {
	sync.Mutex
	sid     string
	seq     int64
	ch      chan struct{}
	none    bool
	path    string
	mtime   int64
	text    string
	steamID string
	// log
	logOK       bool
	logOff      int64
	logPartial  []byte
	evID        int64
	pending     []liveEvent
	wroteSeen   int
	wroteAtSave int
	waitWrote   bool
	room        string
	enc         string
	shotID      int64
	shot        []byte
	shotClaimed int64
	shotErr     string
	shotWhy     string
	logReady    bool // past the first read of the log (which replays old fights)
	// co-op: a guest has no current_run.save (the host keeps it), so the run is followed from the log
	localID  string
	embark   *embarkInfo
	saveSeed string
	runEv    []liveEvent // every player event since the run began (or since this log began)
	gen      int64
	lastLoc  string
	roomsRun int            // rooms entered since the run began
	rwOpen   map[string]int // card rewards opened, per player
	rwDone   map[string]int // ...and how many of those were settled (a card taken, skipped, or the room left)
	actStart bool           // moved to the next act: its first room is the act's Ancient
	// combat tips: when the player's turn starts
	lastMove   time.Time // enemies acting
	turnAsk    time.Time // last turn-start capture
	fightStart time.Time
	sawPlay    bool // co-op logs "PlayPhase" at each turn start; solo doesn't
	turnDue    time.Time
}{ch: make(chan struct{})}

type mpPlayer struct {
	ID   string `json:"id"`
	Char string `json:"char"`
}
type embarkInfo struct {
	MP      bool       `json:"mp"`
	Players []mpPlayer `json:"players"`
	Asc     int        `json:"asc"`
	Seed    string     `json:"seed"`
	InLog   bool       `json:"inLog"` // false once the game restarted: the log no longer starts at the run's start
}

// call with lv locked
func lvBump() {
	lv.seq++
	close(lv.ch)
	lv.ch = make(chan struct{})
}

func logPath() string {
	if p := os.Getenv("ADVISOR_LOG"); p != "" {
		return p
	}
	return filepath.Join(filepath.Dir(saveRoot()), "logs", "godot.log")
}

var (
	reWrote   = regexp.MustCompile(`^Wrote \d+ bytes to path=.*current_run(?:_mp)?\.save(?:\s|$)`)
	reGold    = regexp.MustCompile(`^Player (\S+) obtained (\d+) gold from reward`)
	reObtain  = regexp.MustCompile(`^Player (\S+) obtained ((?:CARD|RELIC|POTION)\.\S+) from (\w+) reward`)
	reCardRw  = regexp.MustCompile(`^Player (\S+) selected card reward`)
	rePotUse  = regexp.MustCompile(`^Player (\S+) using potion (\S+)`)
	reChose   = regexp.MustCompile(`^Player (\S+) chose cards \[(.*)\]`)
	reRoom    = regexp.MustCompile(`^Preloading '(\w+) Room' assets\.\.\.`)
	reCombat  = regexp.MustCompile(`^Creating NCombatRoom with mode=(\w+) encounter=([A-Z0-9_]+)`)
	reWon     = regexp.MustCompile(`has won against encounter`)
	reActNext = regexp.MustCompile(`All players ready to move to next act`)
	reRunEnd  = regexp.MustCompile(`^Saved run history`)
	reEmbark  = regexp.MustCompile(`^Embarking on a (multiplayer|singleplayer) .*?Ascension: (\d+) Seed: (\S+)`)
	reMPPlr   = regexp.MustCompile(`Player (\d+), ([A-Z_]+)`)
	reLocalID = regexp.MustCompile(`user://steam/(\d+)/`)
	rePlay    = regexp.MustCompile(`Combat state becomes PlayPhase`)
	reMove    = regexp.MustCompile(`^Monster \S+ performing move`)
	reLoc     = regexp.MustCompile(`Run location changed to act (\d+) coord \(([^)]*)\) room`)
	reEvOpts  = regexp.MustCompile(`Event EVENT\.(\w+) began for player (\S+) with options: (.*)`)
	reOptT    = regexp.MustCompile(`EventOption title: (.*?) description: (.*?) textKey:`)
	reRest    = regexp.MustCompile(`Rest site option index \d+ chosen for player (\S+) with success True\. Option: (\w+)`)
	reSkipRw  = regexp.MustCompile(`Skipping remaining rewards for local player (\S+)`)
	reVote    = regexp.MustCompile(`Player vote changed for (\S+): ->MapVote`) // picked the next room on the map
	reMarkup  = regexp.MustCompile(`\[/?[a-z]+\]`)
)

// call with lv locked; returns true if something the windows care about changed
func parseLogLine(line string) bool {
	line = strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(line), "[INFO]"))
	if line == "" {
		return false
	}
	add := func(e liveEvent) bool {
		lv.evID++
		e.ID = lv.evID
		e.Room = lv.room
		guest := lv.embark != nil && lv.embark.MP
		if guest && len(lv.runEv) < 5000 {
			lv.runEv = append(lv.runEv, e)
		}
		if lv.waitWrote { // logged before the save we already read: it's in that save
			return guest
		}
		lv.pending = append(lv.pending, e)
		return true
	}
	if lv.localID == "" {
		if m := reLocalID.FindStringSubmatch(line); m != nil {
			lv.localID = m[1]
		}
	}
	switch {
	case reEmbark.MatchString(line):
		m := reEmbark.FindStringSubmatch(line)
		asc, _ := strconv.Atoi(m[2])
		e := &embarkInfo{MP: m[1] == "multiplayer", Asc: asc, Seed: m[3], InLog: true}
		if e.MP {
			for _, p := range reMPPlr.FindAllStringSubmatch(line, -1) {
				e.Players = append(e.Players, mpPlayer{ID: p[1], Char: p[2]})
			}
		}
		lv.embark, lv.runEv, lv.lastLoc, lv.roomsRun, lv.actStart = e, nil, "", 0, false
		lv.gen++
		return true
	case reWrote.MatchString(line):
		lv.wroteSeen++
		lv.pending = nil
		if lv.waitWrote {
			lv.waitWrote = false
			lv.wroteAtSave = lv.wroteSeen
		}
		return true
	case reLoc.MatchString(line): // a new spot on the map (the game logs it again and again; only changes count)
		m := reLoc.FindStringSubmatch(line)
		key := m[1] + "|" + m[2]
		if key == lv.lastLoc {
			return false
		}
		lv.lastLoc = key
		return add(liveEvent{K: "loc", X: key})
	case reEvOpts.MatchString(line): // co-op logs every player's event or Ancient options
		m := reEvOpts.FindStringSubmatch(line)
		var opts, desc []string
		for _, t := range reOptT.FindAllStringSubmatch(m[3], -1) {
			opts = append(opts, strings.TrimSpace(t[1]))
			desc = append(desc, strings.TrimSpace(reMarkup.ReplaceAllString(t[2], "")))
		}
		return add(liveEvent{K: "evopts", P: m[2], X: m[1], Cards: opts, Desc: desc})
	case reRest.MatchString(line): // what you did at a rest site (co-op logs it)
		m := reRest.FindStringSubmatch(line)
		return add(liveEvent{K: "rest", P: m[1], X: m[2]})
	case reVote.MatchString(line): // you've left this room (whatever was left of its rewards is skipped)
		rwSettle(reVote.FindStringSubmatch(line)[1])
		return add(liveEvent{K: "vote", P: reVote.FindStringSubmatch(line)[1]})
	case reSkipRw.MatchString(line): // you left rewards behind (skipped the card)
		m := reSkipRw.FindStringSubmatch(line)
		rwSettle(m[1])
		return add(liveEvent{K: "skip", P: m[1]})
	case reGold.MatchString(line):
		m := reGold.FindStringSubmatch(line)
		n, _ := strconv.Atoi(m[2])
		return add(liveEvent{K: "gold", P: m[1], N: n})
	case reObtain.MatchString(line):
		m := reObtain.FindStringSubmatch(line)
		if m[3] == "card" && strings.HasPrefix(m[2], "CARD.") {
			rwSettle(m[1])
		}
		return add(liveEvent{K: "obtain", P: m[1], X: m[2]})
	case reCardRw.MatchString(line):
		m := reCardRw.FindStringSubmatch(line)
		if lv.rwOpen == nil {
			lv.rwOpen, lv.rwDone = map[string]int{}, map[string]int{}
		}
		lv.rwOpen[m[1]]++
		return add(liveEvent{K: "cardreward", P: m[1]})
	case rePotUse.MatchString(line):
		m := rePotUse.FindStringSubmatch(line)
		return add(liveEvent{K: "potuse", P: m[1], X: m[2]})
	case reChose.MatchString(line):
		m := reChose.FindStringSubmatch(line)
		var cards []string
		for _, c := range strings.Split(m[2], ",") {
			if c = strings.TrimSpace(c); c != "" {
				cards = append(cards, c)
			}
		}
		if lv.enc != "" || len(cards) == 0 { // picks inside a fight don't change the deck
			return false
		}
		return add(liveEvent{K: "chose", P: m[1], Cards: cards})
	case reRoom.MatchString(line):
		lv.room = reRoom.FindStringSubmatch(line)[1]
		lv.enc = ""
		lv.roomsRun++
		add(liveEvent{K: "room"}) // tells a ? room what it turned into
		return true
	case reCombat.MatchString(line):
		m := reCombat.FindStringSubmatch(line)
		if m[1] == "ActiveCombat" {
			lv.enc = m[2]
			lv.fightStart, lv.lastMove = time.Now(), time.Time{}
		} else {
			lv.enc = ""
		}
		return true
	case rePlay.MatchString(line):
		lv.sawPlay = true
		if lv.enc != "" && lv.logReady {
			lv.turnDue = time.Now().Add(1200 * time.Millisecond) // let the hand finish drawing
		}
		return false
	case reMove.MatchString(line):
		lv.lastMove = time.Now()
		return false
	case reWon.MatchString(line):
		lv.enc = ""
		return true
	case reActNext.MatchString(line):
		lv.actStart = true
		return add(liveEvent{K: "act"})
	case reRunEnd.MatchString(line):
		lv.enc = ""
		return add(liveEvent{K: "runend"})
	}
	return false
}

// The player's latest card reward is settled: a card was taken, it was skipped, or they moved on.
// A screen read of that reward that finishes afterwards must not put its cards back. (callers hold lv's lock)
func rwSettle(p string) {
	if lv.rwOpen == nil {
		lv.rwOpen, lv.rwDone = map[string]int{}, map[string]int{}
	}
	lv.rwDone[p] = lv.rwOpen[p]
}

// At Neow: the first room of a run that began in this log, and it's an event room.
// (callers hold lv's lock)
func atNeow() bool {
	return lv.embark != nil && lv.embark.InLog && lv.roomsRun == 1 && lv.room == "Event"
}

// Reads whatever the game added to its log since last time.
func tailLog() bool {
	p := logPath()
	st, err := os.Stat(p)
	lv.Lock()
	defer lv.Unlock()
	if err != nil {
		lv.logOK = false
		return false
	}
	if st.Size() < lv.logOff { // the game restarted and began a fresh log
		lv.logOff, lv.logPartial = 0, nil
		lv.pending, lv.wroteSeen, lv.wroteAtSave, lv.waitWrote = nil, 0, 0, false
		lv.room, lv.enc = "", ""
		lv.runEv = nil
		lv.gen++
		if lv.embark != nil { // same run may be resumed, but its start is no longer in this log
			e := *lv.embark
			e.InLog = false
			lv.embark = &e
		}
	}
	if st.Size() == lv.logOff {
		lv.logOK = true
		return false
	}
	f, err := os.Open(p)
	if err != nil {
		return false
	}
	defer f.Close()
	if _, err := f.Seek(lv.logOff, io.SeekStart); err != nil {
		return false
	}
	b, _ := io.ReadAll(io.LimitReader(f, 32<<20))
	lv.logOff += int64(len(b))
	lv.logOK = true
	b = append(lv.logPartial, b...)
	cut := bytes.LastIndexByte(b, '\n')
	if cut < 0 {
		lv.logPartial = b
		return false
	}
	lv.logPartial = append([]byte(nil), b[cut+1:]...)
	changed := false
	inFight := lv.enc != ""
	rewardOpened, treasure, neow, merchant, ancient, event := false, false, false, false, false, false
	for _, line := range strings.Split(string(b[:cut]), "\n") {
		was, rooms := lv.room, lv.roomsRun
		if parseLogLine(line) {
			changed = true
		}
		// A new act opens with its Ancient (an event room): read its three offers, like Neow's.
		if lv.roomsRun != rooms {
			if lv.actStart && lv.room == "Event" {
				ancient = true
			} else if lv.room == "Event" && !atNeow() {
				event = true // an ordinary event: read which options it shows (some change each visit)
			}
			lv.actStart = false
		}
		if lv.room == "Treasure" && was != "Treasure" {
			treasure = true
		}
		if lv.room == "Merchant" && was != "Merchant" {
			merchant = true
		}
		// Neow: the first room of a new run, before any step on the map. Neither the log nor the save
		// says what Neow offers, so the screen gets read.
		if lv.room == "Event" && was != "Event" && atNeow() {
			neow = true
		}
		if reCardRw.MatchString(strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(line), "[INFO]"))) {
			rewardOpened = true
		}
	}
	// The card choices aren't in the save, so read the screen as soon as the card reward opens.
	// A treasure room: read the chest's relic once it has had a moment to open.
	if treasure && lv.logReady && autoReadOn() {
		go func() { time.Sleep(3500 * time.Millisecond); _, _ = takeSettledShot("treasure") }()
	}
	// A shop: read what's for sale once the Merchant's wares are on screen (the page looks again if not yet).
	if merchant && lv.logReady && autoReadOn() {
		go func() { time.Sleep(2500 * time.Millisecond); _, _ = takeSettledShot("shop") }()
	}
	if neow && lv.logReady && autoReadOn() {
		go func() { time.Sleep(3500 * time.Millisecond); _, _ = takeSettledShot("neow") }() // after Neow's opening line
	}
	if event && !ancient && lv.logReady && autoReadOn() {
		go func() { time.Sleep(2500 * time.Millisecond); _, _ = takeSettledShot("event") }()
	}
	if ancient && lv.logReady && autoReadOn() {
		go func() { time.Sleep(3500 * time.Millisecond); _, _ = takeSettledShot("ancient") }() // after its opening line
	}
	if rewardOpened && lv.logReady && autoReadOn() {
		go func() { time.Sleep(1100 * time.Millisecond); _, _ = takeSettledShot("reward") }()
	}
	if now := lv.enc != ""; now != inFight && lv.logReady {
		go overlayCombat(now) // tuck the overlay away during fights
	}
	return changed
}

// Reads the save when the game has rewritten it.
func checkSave() bool {
	path, mod, steamID := findSave()
	lv.Lock()
	if path == "" {
		defer lv.Unlock()
		if !lv.none || lv.text != "" {
			lv.none, lv.text, lv.mtime, lv.path, lv.pending = true, "", 0, "", nil
			return true
		}
		return false
	}
	ms := mod.UnixMilli()
	if ms == lv.mtime && path == lv.path && !lv.none {
		lv.Unlock()
		return false
	}
	lv.Unlock()
	var b []byte
	for i := 0; i < 6; i++ { // the game may be mid-write
		b, _ = os.ReadFile(path)
		if json.Valid(b) {
			break
		}
		time.Sleep(120 * time.Millisecond)
	}
	if !json.Valid(b) {
		return false
	}
	if st, err := os.Stat(path); err == nil {
		ms = st.ModTime().UnixMilli()
	}
	lv.Lock()
	defer lv.Unlock()
	lv.none, lv.path, lv.mtime, lv.text, lv.steamID = false, path, ms, string(b), steamID
	var sd struct {
		Seed string `json:"seed"`
		Rng  struct {
			Seed string `json:"seed"`
		} `json:"rng"`
	}
	_ = json.Unmarshal(b, &sd)
	lv.saveSeed = sd.Seed
	if lv.saveSeed == "" {
		lv.saveSeed = sd.Rng.Seed
	}
	// Log lines from before this save are already in it. If the log hasn't shown the
	// matching "Wrote current_run.save" line yet, hold new log events until it does.
	if lv.wroteSeen > lv.wroteAtSave || !lv.logOK {
		lv.waitWrote = false
	} else {
		lv.waitWrote = true
	}
	lv.wroteAtSave = lv.wroteSeen
	lv.pending = nil
	return true
}

func startWatcher() {
	buf := make([]byte, 8)
	_, _ = rand.Read(buf)
	lv.sid = hex.EncodeToString(buf)
	go func() {
		first := true
		for {
			a := tailLog()
			b := checkSave()
			if first {
				// the first log read can replay a whole session; only events after the last save write count
				lv.Lock()
				lv.waitWrote = false
				lv.wroteAtSave = lv.wroteSeen
				lv.logReady = true
				lv.Unlock()
				first = false
			}
			if a || b {
				lv.Lock()
				lvBump()
				lv.Unlock()
			}
			if combatTipsOn() && autoReadOn() && canPlanTurns() && turnStarted() {
				go func() { _, _ = takeSettledShot("turn") }()
			}
			time.Sleep(400 * time.Millisecond)
		}
	}()
}

// GET /api/live?seq=N&have=<save mtime>&sid=<server id the page last saw>
// Waits up to 25s for something newer than seq.
func handleLive(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	seq, _ := strconv.ParseInt(q.Get("seq"), 10, 64)
	have, _ := strconv.ParseInt(q.Get("have"), 10, 64)
	sid := q.Get("sid")
	lv.Lock()
	if seq >= lv.seq {
		ch := lv.ch
		lv.Unlock()
		select {
		case <-ch:
		case <-time.After(25 * time.Second):
		case <-r.Context().Done():
			return
		}
		lv.Lock()
	}
	out := map[string]any{"seq": lv.seq, "sid": lv.sid, "none": lv.none, "mtime": lv.mtime, "steamId": lv.steamID,
		"events": lv.pending, "neow": atNeow(), "engine": enginePref(), "room": lv.room, "enc": lv.enc, "log": lv.logOK, "shot": lv.shotID, "shotWhy": lv.shotWhy, "shotErr": lv.shotErr, "rwOpen": lv.rwOpen, "rwDone": lv.rwDone}
	if lv.pending == nil {
		out["events"] = []liveEvent{}
	}
	if lv.localID != "" {
		out["localId"] = lv.localID
	}
	if lv.embark != nil {
		out["embark"] = lv.embark
	}
	// A co-op guest: the host's PC keeps the save, so this run is rebuilt from the log.
	if e := lv.embark; e != nil && e.MP && (lv.none || lv.saveSeed != e.Seed) {
		out["guest"] = map[string]any{"embark": e, "gen": lv.gen, "events": lv.runEv}
		if lv.runEv == nil {
			out["guest"].(map[string]any)["events"] = []liveEvent{}
		}
	}
	if !lv.none && (have != lv.mtime || sid != lv.sid) {
		out["text"] = lv.text
	}
	lv.Unlock()
	if gseq, err := strconv.ParseInt(q.Get("gseq"), 10, 64); err == nil || q.Get("gseq") == "" {
		out["game"] = gameLinkStatus(gseq)
	}
	if st := relayStatus(); st != nil {
		out["relay"] = st
		haveRun, _ := strconv.ParseInt(q.Get("relayRun"), 10, 64)
		if t, id := relayRunText(haveRun); t != "" {
			out["relayText"], out["relayRun"] = t, id
		}
	}
	writeJSON(w, 200, out)
}

// Combat tips: is it the start of the player's turn? The log has no "your turn" line in solo,
// so it's the first moment after the fight opens, or once the enemies have finished acting.
func turnStarted() bool {
	lv.Lock()
	defer lv.Unlock()
	if lv.enc == "" || !lv.logReady {
		return false
	}
	now, fire := time.Now(), false
	if !lv.turnDue.IsZero() && now.After(lv.turnDue) {
		fire, lv.turnDue = true, time.Time{}
	}
	if !lv.fightStart.IsZero() && lv.lastMove.IsZero() && now.Sub(lv.fightStart) > 3*time.Second && lv.turnAsk.Before(lv.fightStart) {
		fire = true // turn 1
	}
	if !lv.lastMove.IsZero() && now.Sub(lv.lastMove) > 2*time.Second && lv.turnAsk.Before(lv.lastMove) {
		fire = true // the enemies are done: your turn
	}
	if !fire || now.Sub(lv.turnAsk) < 4*time.Second {
		return false
	}
	lv.turnAsk = now
	return true
}

func enginePref() string {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	return cfg.Engine
}
