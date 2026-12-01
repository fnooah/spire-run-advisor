package main

// Live save reading and a small shared-state channel so the main window and
// the overlay window always show the same run.

import (
	"encoding/json"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"
)

// %AppData%\SlayTheSpire2\steam\<steam id>\profile<N>\saves\current_run.save
func saveRoot() string {
	if r := os.Getenv("ADVISOR_SAVE_ROOT"); r != "" {
		return r
	}
	dir, err := os.UserConfigDir()
	if err != nil {
		return ""
	}
	return filepath.Join(dir, "SlayTheSpire2", "steam")
}

// The run save to follow. Solo runs are current_run.save; co-op runs the host keeps in
// current_run_mp.save (guests have neither). The game log says which kind of run is on
// ("Embarking on a singleplayer/multiplayer run"), so that picks the file; with no log yet,
// the newest of the two wins.
func findSave() (path string, mod time.Time, steamID string) {
	lv.Lock()
	mode := ""
	if e := lv.embark; e != nil && e.InLog { // after a game restart the log may not show the resumed run's start
		mode = "solo"
		if e.MP {
			mode = "mp"
		}
	}
	lv.Unlock()
	names := []string{"current_run.save", "current_run_mp.save"}
	switch mode {
	case "solo":
		names = names[:1]
	case "mp":
		names = names[1:]
	}
	for _, name := range names {
		matches, _ := filepath.Glob(filepath.Join(saveRoot(), "*", "profile*", "saves", name))
		modded, _ := filepath.Glob(filepath.Join(saveRoot(), "*", "modded", "profile*", "saves", name)) // playing with mods on
		matches = append(matches, modded...)
		for _, m := range matches {
			st, err := os.Stat(m)
			if err != nil || st.IsDir() {
				continue
			}
			if st.ModTime().After(mod) {
				path, mod = m, st.ModTime()
				rel, _ := filepath.Rel(saveRoot(), m)
				steamID = strings.Split(filepath.ToSlash(rel), "/")[0]
			}
		}
	}
	return
}

func handleSave(w http.ResponseWriter, r *http.Request) {
	path, mod, steamID := findSave()
	if path == "" {
		writeJSON(w, 200, map[string]any{"none": true, "root": saveRoot()})
		return
	}
	since, _ := strconv.ParseInt(r.URL.Query().Get("since"), 10, 64)
	ms := mod.UnixMilli()
	if ms <= since {
		writeJSON(w, 200, map[string]any{"same": true, "mtime": ms})
		return
	}
	// the game may be mid-write: wait until the file stops changing
	var b []byte
	for i := 0; i < 5; i++ {
		b, _ = os.ReadFile(path)
		if json.Valid(b) {
			break
		}
		time.Sleep(150 * time.Millisecond)
	}
	if !json.Valid(b) {
		writeJSON(w, 200, map[string]any{"same": true, "mtime": since})
		return
	}
	writeJSON(w, 200, map[string]any{"mtime": ms, "text": string(b), "steamId": steamID})
}

var (
	stMu    sync.Mutex
	stVer   int64
	stBy    string
	stState json.RawMessage
	stMain  time.Time // last time a main window pushed or polled
	stOvl   time.Time // last time the overlay polled
)

func handleState(w http.ResponseWriter, r *http.Request) {
	role := r.URL.Query().Get("role")
	if r.Method == "POST" {
		var in struct {
			By    string          `json:"by"`
			State json.RawMessage `json:"state"`
		}
		if err := json.NewDecoder(io.LimitReader(r.Body, 4<<20)).Decode(&in); err != nil || len(in.State) == 0 {
			fail(w, 400, "invalid_request", "Bad request")
			return
		}
		stMu.Lock()
		stVer++
		stBy, stState = in.By, in.State
		if role == "main" {
			stMain = time.Now()
		}
		v := stVer
		stMu.Unlock()
		writeJSON(w, 200, map[string]any{"ver": v})
		return
	}
	since, _ := strconv.ParseInt(r.URL.Query().Get("since"), 10, 64)
	stMu.Lock()
	defer stMu.Unlock()
	if role == "main" {
		stMain = time.Now()
	} else if role == "overlay" {
		stOvl = time.Now()
	}
	out := map[string]any{"ver": stVer, "mainAlive": time.Since(stMain) < 6*time.Second, "ovlAlive": time.Since(stOvl) < 6*time.Second}
	if stVer > since && stState != nil {
		out["by"] = stBy
		out["state"] = stState
	}
	writeJSON(w, 200, out)
}

func handleOpen(w http.ResponseWriter, r *http.Request) {
	openBrowser(origin + "/")
	writeJSON(w, 200, map[string]any{"ok": true})
}

func handleOverlay(w http.ResponseWriter, r *http.Request) {
	msg, ok := showOverlay()
	writeJSON(w, 200, map[string]any{"ok": ok, "message": msg})
}
