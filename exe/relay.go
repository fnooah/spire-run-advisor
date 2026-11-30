package main

// Co-op link. Only the host's PC keeps current_run.save, so the host's advisor sends the run
// to the group through a relay and each teammate's advisor picks its own player from it.
//
// The relay is ntfy (https://ntfy.sh, free, no account), or your own ntfy server. Everything is
// encrypted on this PC with a key made from the group's code (AES-256-GCM), so the relay only
// ever sees noise; the code itself is never sent, only a hash of it picks the channel.

import (
	"bufio"
	"bytes"
	"compress/gzip"
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"regexp"
	"strings"
	"sync"
	"time"
)

const relayChunk = 3000 // ntfy keeps messages up to 4096 bytes

var rl = struct {
	sync.Mutex
	code     string
	state    string // "", "connecting", "on", "error"
	err      string
	sentSave int64 // save mtime last sent
	sentAt   time.Time
	gotAt    time.Time
	gotFrom  string
	text     string // the newest run from the host
	textID   int64
	parts    map[string][]string
	cancel   chan struct{}
	lastMsg  string
}{parts: map[string][]string{}}

var reRelayCode = regexp.MustCompile(`^[A-Z0-9]{4}(-[A-Z0-9]{4}){2,5}$`)

func relayBase() string {
	if u := os.Getenv("ADVISOR_RELAY"); u != "" {
		return strings.TrimRight(u, "/")
	}
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if cfg.RelayURL != "" {
		return strings.TrimRight(cfg.RelayURL, "/")
	}
	return "https://ntfy.sh"
}
func relayTopic(code string) string {
	h := sha256.Sum256([]byte("spire-run-advisor topic:" + code))
	return "sra" + hex.EncodeToString(h[:12])
}
func relayKey(code string) []byte {
	h := sha256.Sum256([]byte("spire-run-advisor key:" + code))
	return h[:]
}
func newRelayCode() string {
	const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	b := make([]byte, 12)
	_, _ = rand.Read(b)
	out := ""
	for i, c := range b {
		if i > 0 && i%4 == 0 {
			out += "-"
		}
		out += string(abc[int(c)%len(abc)])
	}
	return out
}

func seal(code string, plain []byte) (string, error) {
	var z bytes.Buffer
	gw, _ := gzip.NewWriterLevel(&z, gzip.BestCompression)
	_, _ = gw.Write(plain)
	_ = gw.Close()
	blk, err := aes.NewCipher(relayKey(code))
	if err != nil {
		return "", err
	}
	g, _ := cipher.NewGCM(blk)
	nonce := make([]byte, g.NonceSize())
	_, _ = rand.Read(nonce)
	return base64.StdEncoding.EncodeToString(g.Seal(nonce, nonce, z.Bytes(), nil)), nil
}
func open_(code, sealed string) ([]byte, error) {
	b, err := base64.StdEncoding.DecodeString(sealed)
	if err != nil {
		return nil, err
	}
	blk, _ := aes.NewCipher(relayKey(code))
	g, _ := cipher.NewGCM(blk)
	if len(b) < g.NonceSize() {
		return nil, errors.New("short")
	}
	z, err := g.Open(nil, b[:g.NonceSize()], b[g.NonceSize():], nil)
	if err != nil {
		return nil, err
	}
	gr, err := gzip.NewReader(bytes.NewReader(z))
	if err != nil {
		return nil, err
	}
	return io.ReadAll(io.LimitReader(gr, 8<<20))
}

type relayEnv struct {
	V  int    `json:"v"`
	ID string `json:"id"`
	I  int    `json:"i"`
	N  int    `json:"n"`
	D  string `json:"d"`
}
type relayRun struct {
	From string          `json:"from"`
	Seed string          `json:"seed"`
	Save json.RawMessage `json:"save"`
}

// Only what the advisor reads, so the message stays small.
func trimSave(text string) ([]byte, string, int) {
	var d map[string]any
	dec := json.NewDecoder(strings.NewReader(text))
	dec.UseNumber() // Steam ids are too big for float64; keep every number exactly as written
	if dec.Decode(&d) != nil {
		return nil, "", 0
	}
	t := map[string]any{}
	for _, k := range []string{"ascension", "current_act_index", "acts", "visited_map_coords", "start_time", "pre_finished_room", "seed"} {
		if v, ok := d[k]; ok {
			t[k] = v
		}
	}
	seed, _ := d["seed"].(string)
	if r, ok := d["rng"].(map[string]any); ok {
		if s, ok := r["seed"].(string); ok {
			t["rng"] = map[string]any{"seed": s}
			if seed == "" {
				seed = s
			}
		}
	}
	ai := 0
	if f, ok := d["current_act_index"].(json.Number); ok {
		if n, err := f.Int64(); err == nil {
			ai = int(n)
		}
	}
	if h, ok := d["map_point_history"].([]any); ok {
		out := make([]any, len(h))
		for i := range h {
			if i == ai || i == len(h)-1 {
				out[i] = h[i]
			} else if pts, ok := h[i].([]any); ok { // keep the count of rooms (the floor number), not their details
				blank := make([]any, len(pts))
				for j := range blank {
					blank[j] = map[string]any{}
				}
				out[i] = blank
			} else {
				out[i] = []any{}
			}
		}
		t["map_point_history"] = out
	}
	ps, _ := d["players"].([]any)
	var keep []any
	for _, p := range ps {
		pm, _ := p.(map[string]any)
		q := map[string]any{}
		for _, k := range []string{"character_id", "current_hp", "deck", "gold", "max_hp", "max_potion_slot_count", "net_id", "potions", "relics", "extra_fields"} {
			if v, ok := pm[k]; ok {
				q[k] = v
			}
		}
		keep = append(keep, q)
	}
	t["players"] = keep
	b, _ := json.Marshal(t)
	return b, seed, len(ps)
}

func relayPublish(code string, body []byte) error {
	sealed, err := seal(code, body)
	if err != nil {
		return err
	}
	idb := make([]byte, 6)
	_, _ = rand.Read(idb)
	id := hex.EncodeToString(idb)
	n := (len(sealed) + relayChunk - 1) / relayChunk
	url := relayBase() + "/" + relayTopic(code)
	for i := 0; i < n; i++ {
		end := (i + 1) * relayChunk
		if end > len(sealed) {
			end = len(sealed)
		}
		env, _ := json.Marshal(relayEnv{V: 1, ID: id, I: i, N: n, D: sealed[i*relayChunk : end]})
		req, _ := http.NewRequest("POST", url, bytes.NewReader(env))
		req.Header.Set("Cache", "yes")
		resp, err := (&http.Client{Timeout: 20 * time.Second}).Do(req)
		if err != nil {
			return err
		}
		io.Copy(io.Discard, resp.Body)
		resp.Body.Close()
		if resp.StatusCode == 429 {
			return errors.New("the relay is busy (too many messages); it retries on the next room")
		}
		if resp.StatusCode >= 300 {
			return errors.New("the relay answered " + resp.Status)
		}
	}
	return nil
}

// The host side: send the run whenever the game rewrites the save.
func relaySendLoop() {
	for {
		time.Sleep(1500 * time.Millisecond)
		rl.Lock()
		code, sent := rl.code, rl.sentSave
		rl.Unlock()
		if code == "" {
			continue
		}
		lv.Lock()
		text, mt, none, me := lv.text, lv.mtime, lv.none, lv.localID
		if e := lv.embark; e != nil && e.MP && lv.saveSeed != e.Seed {
			none = true // an old co-op save from a run you hosted before: this run's host sends theirs
		}
		if me == "" {
			me = lv.steamID
		}
		lv.Unlock()
		if none || text == "" || mt == sent {
			continue
		}
		save, seed, np := trimSave(text)
		if save == nil || np < 2 { // solo runs stay on this PC
			rl.Lock()
			rl.sentSave = mt
			rl.Unlock()
			continue
		}
		body, _ := json.Marshal(relayRun{From: me, Seed: seed, Save: save})
		err := relayPublish(code, body)
		rl.Lock()
		if rl.code == code {
			if err != nil {
				rl.state, rl.err = "error", "Couldn't send the run: "+err.Error()
			} else {
				rl.sentSave, rl.sentAt, rl.err = mt, time.Now(), ""
				if rl.state != "on" {
					rl.state = "on"
				}
			}
		}
		rl.Unlock()
		lv.Lock()
		lvBump()
		lv.Unlock()
		if err != nil {
			time.Sleep(10 * time.Second)
		}
	}
}

// The teammate side: listen on the group's channel.
func relayListen(code string, stop chan struct{}) {
	since := "all"
	for {
		select {
		case <-stop:
			return
		default:
		}
		ctx, cancel := context.WithCancel(context.Background())
		go func() {
			select {
			case <-stop:
			case <-ctx.Done():
			}
			cancel()
		}()
		req, _ := http.NewRequestWithContext(ctx, "GET", relayBase()+"/"+relayTopic(code)+"/json?since="+since, nil)
		resp, err := (&http.Client{}).Do(req)
		if err != nil {
			cancel()
			relaySetState(code, "error", "Can't reach the relay: "+err.Error())
			if sleepOrStop(15*time.Second, stop) {
				return
			}
			continue
		}
		if resp.StatusCode != 200 {
			resp.Body.Close()
			cancel()
			relaySetState(code, "error", "The relay answered "+resp.Status)
			if sleepOrStop(30*time.Second, stop) {
				return
			}
			continue
		}
		relaySetState(code, "on", "")
		sc := bufio.NewScanner(resp.Body)
		sc.Buffer(make([]byte, 64<<10), 1<<20)
		for sc.Scan() {
			var m struct {
				ID      string `json:"id"`
				Event   string `json:"event"`
				Message string `json:"message"`
			}
			if json.Unmarshal(sc.Bytes(), &m) != nil || m.Event != "message" {
				continue
			}
			since = m.ID
			relayGot(code, m.Message)
		}
		resp.Body.Close()
		cancel()
		if sleepOrStop(3*time.Second, stop) {
			return
		}
	}
}

func sleepOrStop(d time.Duration, stop chan struct{}) bool {
	select {
	case <-stop:
		return true
	case <-time.After(d):
		return false
	}
}

func relaySetState(code, state, err string) {
	rl.Lock()
	changed := false
	if rl.code == code && (rl.state != state || rl.err != err) {
		rl.state, rl.err, changed = state, err, true
	}
	rl.Unlock()
	if changed {
		lv.Lock()
		lvBump()
		lv.Unlock()
	}
}

func relayGot(code, msg string) {
	var e relayEnv
	if json.Unmarshal([]byte(msg), &e) != nil || e.V != 1 || e.N < 1 || e.N > 200 || e.I < 0 || e.I >= e.N {
		return
	}
	rl.Lock()
	ps := rl.parts[e.ID]
	if ps == nil {
		ps = make([]string, e.N)
		if len(rl.parts) > 20 {
			rl.parts = map[string][]string{}
		}
	}
	if len(ps) != e.N {
		rl.Unlock()
		return
	}
	ps[e.I] = e.D
	rl.parts[e.ID] = ps
	for _, p := range ps {
		if p == "" {
			rl.Unlock()
			return
		}
	}
	delete(rl.parts, e.ID)
	rl.Unlock()
	plain, err := open_(code, strings.Join(ps, ""))
	if err != nil {
		return // someone else's message, or a wrong code
	}
	var r relayRun
	if json.Unmarshal(plain, &r) != nil || len(r.Save) == 0 {
		return
	}
	lv.Lock()
	me := lv.localID
	if me == "" {
		me = lv.steamID
	}
	lv.Unlock()
	if r.From != "" && r.From == me {
		return // our own run coming back
	}
	rl.Lock()
	rl.text, rl.gotAt, rl.gotFrom = string(r.Save), time.Now(), r.From
	rl.textID++
	rl.Unlock()
	lv.Lock()
	lvBump()
	lv.Unlock()
}

func relayStart(code string) {
	rl.Lock()
	if rl.cancel != nil {
		close(rl.cancel)
		rl.cancel = nil
	}
	rl.code, rl.err, rl.sentSave, rl.text, rl.gotFrom = code, "", 0, "", ""
	rl.state = ""
	if code != "" {
		rl.state = "connecting"
		rl.cancel = make(chan struct{})
		go relayListen(code, rl.cancel)
	}
	rl.Unlock()
}

func startRelay() {
	cfgMu.Lock()
	code := cfg.RelayCode
	cfgMu.Unlock()
	relayStart(code)
	go relaySendLoop()
}

// relay status for /api/live (call with lv unlocked)
func relayStatus() map[string]any {
	rl.Lock()
	defer rl.Unlock()
	if rl.code == "" {
		return nil
	}
	out := map[string]any{"code": rl.code, "state": rl.state, "err": rl.err, "runId": rl.textID, "from": rl.gotFrom}
	if !rl.sentAt.IsZero() {
		out["sentAgo"] = int(time.Since(rl.sentAt).Seconds())
	}
	if !rl.gotAt.IsZero() {
		out["gotAgo"] = int(time.Since(rl.gotAt).Seconds())
	}
	return out
}
func relayRunText(have int64) (string, int64) {
	rl.Lock()
	defer rl.Unlock()
	if rl.textID == 0 || rl.textID == have {
		return "", rl.textID
	}
	return rl.text, rl.textID
}

// POST /api/relay {"code":"new"|"<code>"|""}
func handleRelay(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Code string `json:"code"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&in); err != nil {
		fail(w, 400, "invalid_request", "Bad request")
		return
	}
	code := strings.ToUpper(strings.TrimSpace(in.Code))
	code = strings.ReplaceAll(code, " ", "")
	if code == "NEW" {
		code = newRelayCode()
	}
	if code != "" && !reRelayCode.MatchString(code) {
		fail(w, 400, "invalid_request", "That doesn't look like a link code (like ABCD-EFGH-JKLM)")
		return
	}
	cfgMu.Lock()
	cfg.RelayCode = code
	err := saveCfg()
	cfgMu.Unlock()
	if err != nil {
		fail(w, 500, "upstream_error", "Couldn't save the code: "+err.Error())
		return
	}
	relayStart(code)
	lv.Lock()
	lvBump()
	lv.Unlock()
	writeJSON(w, 200, map[string]any{"code": code})
}
