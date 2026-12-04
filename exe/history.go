package main

// Your finished runs, straight from the game's own history folder (read only). Each run file is
// boiled down to what the advisor uses: result, character, how far you got, final deck and relics,
// every card choice (offered and picked) and the bosses you met. Cached by file time, so only new
// runs are read again.

import (
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

type histChoice struct {
	Offered []string `json:"o"`
	Picked  string   `json:"p,omitempty"`
}

type histPlayer struct {
	ID     string       `json:"id"`
	Char   string       `json:"char"`
	Deck   []string     `json:"deck"`
	Relics []string     `json:"relics"`
	Picks  []histChoice `json:"picks"`
}

type histRun struct {
	File      string       `json:"file"`
	Start     int64        `json:"start"`
	Win       bool         `json:"win"`
	Abandoned bool         `json:"abandoned"`
	Asc       int          `json:"asc"`
	Acts      int          `json:"acts"`
	Floors    int          `json:"floors"`
	KilledBy  string       `json:"killedBy,omitempty"`
	Bosses    []string     `json:"bosses"`
	Seed      string       `json:"seed"`
	Build     string       `json:"build"`
	Players   []histPlayer `json:"players"`
}

var histCache = struct {
	sync.Mutex
	runs map[string]histRun // path -> run
	mod  map[string]int64
}{runs: map[string]histRun{}, mod: map[string]int64{}}

func readRunFile(path string) (histRun, bool) {
	b, err := os.ReadFile(path)
	if err != nil {
		return histRun{}, false
	}
	var raw struct {
		Acts      []string            `json:"acts"`
		Asc       int                 `json:"ascension"`
		Build     string              `json:"build_id"`
		KilledBy  string              `json:"killed_by_encounter"`
		Seed      string              `json:"seed"`
		Start     int64               `json:"start_time"`
		Abandoned bool                `json:"was_abandoned"`
		Win       bool                `json:"win"`
		History   [][]json.RawMessage `json:"map_point_history"`
		Players   []struct {
			ID   json.Number `json:"id"`
			Char string      `json:"character"`
			Deck []struct {
				ID string `json:"id"`
			} `json:"deck"`
			Relics []struct {
				ID string `json:"id"`
			} `json:"relics"`
		} `json:"players"`
	}
	dec := json.NewDecoder(strings.NewReader(string(b)))
	dec.UseNumber() // Steam ids are too long for floats
	if dec.Decode(&raw) != nil || len(raw.Players) == 0 {
		return histRun{}, false
	}
	run := histRun{File: filepath.Base(path), Start: raw.Start, Win: raw.Win, Abandoned: raw.Abandoned, Asc: raw.Asc,
		Acts: len(raw.History), Seed: raw.Seed, Build: raw.Build}
	if raw.KilledBy != "" && raw.KilledBy != "NONE.NONE" {
		run.KilledBy = raw.KilledBy
	}
	byID := map[string]*histPlayer{}
	for _, p := range raw.Players {
		hp := histPlayer{ID: p.ID.String(), Char: p.Char}
		for _, c := range p.Deck {
			hp.Deck = append(hp.Deck, c.ID)
		}
		for _, r := range p.Relics {
			hp.Relics = append(hp.Relics, r.ID)
		}
		run.Players = append(run.Players, hp)
	}
	for i := range run.Players {
		byID[run.Players[i].ID] = &run.Players[i]
	}
	for _, act := range raw.History {
		for _, ptRaw := range act {
			run.Floors++
			var pt struct {
				Type  string `json:"map_point_type"`
				Rooms []struct {
					Model string `json:"model_id"`
					Type  string `json:"room_type"`
				} `json:"rooms"`
				Stats []struct {
					Player  json.Number `json:"player_id"`
					Choices []struct {
						Card struct {
							ID string `json:"id"`
						} `json:"card"`
						Picked bool `json:"was_picked"`
					} `json:"card_choices"`
				} `json:"player_stats"`
			}
			d := json.NewDecoder(strings.NewReader(string(ptRaw)))
			d.UseNumber()
			if d.Decode(&pt) != nil {
				continue
			}
			for _, rm := range pt.Rooms {
				if rm.Type == "boss" && rm.Model != "" {
					run.Bosses = append(run.Bosses, rm.Model)
				}
			}
			for _, st := range pt.Stats {
				if len(st.Choices) == 0 {
					continue
				}
				p := byID[st.Player.String()]
				if p == nil && len(run.Players) == 1 {
					p = &run.Players[0]
				}
				if p == nil {
					continue
				}
				ch := histChoice{}
				for _, c := range st.Choices {
					ch.Offered = append(ch.Offered, c.Card.ID)
					if c.Picked {
						ch.Picked = c.Card.ID
					}
				}
				p.Picks = append(p.Picks, ch)
			}
		}
	}
	return run, true
}

// GET /api/history: every finished run on this PC (newest first), plus which player is you.
func handleHistory(w http.ResponseWriter, r *http.Request) {
	files, _ := filepath.Glob(filepath.Join(saveRoot(), "*", "profile*", "saves", "history", "*.run"))
	histCache.Lock()
	seen := map[string]bool{}
	for _, f := range files {
		seen[f] = true
		st, err := os.Stat(f)
		if err != nil {
			continue
		}
		if m := st.ModTime().UnixNano(); histCache.mod[f] != m {
			if run, ok := readRunFile(f); ok {
				histCache.runs[f], histCache.mod[f] = run, m
			}
		}
	}
	out := []histRun{}
	for f, run := range histCache.runs {
		if !seen[f] {
			delete(histCache.runs, f)
			delete(histCache.mod, f)
			continue
		}
		out = append(out, run)
	}
	histCache.Unlock()
	sort.Slice(out, func(i, j int) bool { return out[i].Start > out[j].Start })
	_, _, steamID := findSave()
	if steamID == "" && len(files) > 0 {
		rel, _ := filepath.Rel(saveRoot(), files[0])
		steamID = strings.Split(filepath.ToSlash(rel), "/")[0]
	}
	writeJSON(w, 200, map[string]any{"runs": out, "steamId": steamID, "at": time.Now().Unix()})
}
