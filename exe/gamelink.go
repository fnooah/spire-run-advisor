package main

// Game link: reads the exact game state from a game mod instead of the screen.
// It works with our read-only Spire Advisor Link mod (localhost:15527, see linkmod.go) and with
// STS2MCP (github.com/Gennadiyev/STS2MCP, MIT, localhost:15526). The advisor only ever reads (GET).

import (
	"bytes"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
)

var gl = struct {
	sync.Mutex
	ok      bool
	mode    string // "singleplayer" or "multiplayer"
	data    []byte
	seq     int64
	err     string
	hello   string
	gameDir string
}{}

// Our own read-only Spire Advisor Link (port 15527) first, then STS2MCP (15526).
var glBases = []string{"http://127.0.0.1:15527", "http://127.0.0.1:15526"}
var glBaseIdx int

func gameLinkBase() string {
	if u := os.Getenv("ADVISOR_GAMELINK"); u != "" {
		return strings.TrimRight(u, "/")
	}
	gl.Lock()
	defer gl.Unlock()
	return glBases[glBaseIdx%len(glBases)]
}

func startGameLink() {
	go func() {
		c := &http.Client{Timeout: 3 * time.Second}
		for {
			wait := gameLinkPoll(c)
			time.Sleep(wait)
		}
	}()
}

func gameLinkPoll(c *http.Client) time.Duration {
	get := func(path string) (int, []byte, error) {
		resp, err := c.Get(gameLinkBase() + path)
		if err != nil {
			return 0, nil, err
		}
		defer resp.Body.Close()
		b, _ := io.ReadAll(io.LimitReader(resp.Body, 8<<20))
		return resp.StatusCode, b, nil
	}
	gl.Lock()
	mode := gl.mode
	gl.Unlock()
	if mode == "" {
		mode = "singleplayer"
	}
	code, body, err := get("/api/v1/" + mode + "?format=json")
	if err == nil && code == 409 { // the other kind of run is on
		if mode == "singleplayer" {
			mode = "multiplayer"
		} else {
			mode = "singleplayer"
		}
		code, body, err = get("/api/v1/" + mode + "?format=json")
	}
	gl.Lock()
	defer gl.Unlock()
	if err != nil { // nothing on this port: try the other mod's next time
		glBaseIdx++
		gl.hello = ""
	}
	if err != nil || code != 200 {
		changed := gl.ok
		gl.ok, gl.data = false, nil
		if err != nil {
			gl.err = "not running"
		} else {
			gl.err = http.StatusText(code)
		}
		if changed {
			gl.seq++
			go func() { lv.Lock(); lvBump(); lv.Unlock() }()
		}
		return 3 * time.Second // the mod isn't there: check now and then
	}
	if !gl.ok && gl.hello == "" {
		if _, h, e := get("/"); e == nil {
			gl.hello = string(bytes.TrimSpace(h))
		}
	}
	gl.mode, gl.err = mode, ""
	if !gl.ok || !bytes.Equal(body, gl.data) {
		gl.ok, gl.data = true, body
		gl.seq++
		go func() { lv.Lock(); lvBump(); lv.Unlock() }()
	}
	return 500 * time.Millisecond
}

// for /api/live (call without lv locked)
func gameLinkStatus(have int64) map[string]any {
	gl.Lock()
	defer gl.Unlock()
	out := map[string]any{"ok": gl.ok, "seq": gl.seq, "mode": gl.mode}
	if gl.ok && have != gl.seq {
		out["data"] = string(gl.data)
	}
	if !gl.ok {
		out["err"] = gl.err
	}
	return out
}

var reGameDir = regexp.MustCompile(`Found release_info\.json at: (.+)[\\/]release_info\.json`)

// The game's install folder, from its own log ("Found release_info.json at: ...").
func gameDir() string {
	gl.Lock()
	d := gl.gameDir
	gl.Unlock()
	if d != "" {
		return d
	}
	b, err := os.ReadFile(logPath())
	if err != nil {
		return ""
	}
	if m := reGameDir.FindSubmatch(b[:min(len(b), 200000)]); m != nil {
		d = strings.TrimSpace(string(m[1]))
	}
	gl.Lock()
	gl.gameDir = d
	gl.Unlock()
	return d
}

// POST /api/gamelink/folder: makes <game>/mods and opens it in Explorer.
func handleModsFolder(w http.ResponseWriter, r *http.Request) {
	d := gameDir()
	if d == "" {
		fail(w, 404, "not_found", "Couldn't find the game's folder. Start Slay the Spire 2 once, then try again.")
		return
	}
	mods := filepath.Join(d, "mods")
	if err := os.MkdirAll(mods, 0o755); err != nil {
		fail(w, 500, "upstream_error", "Couldn't make the mods folder: "+err.Error())
		return
	}
	openFolder(mods)
	writeJSON(w, 200, map[string]any{"path": mods})
}
