package main

// Spire Advisor Link: a read-only game mod that versions 1.29 could install. The advisor no longer
// carries or installs it (mods make the game keep separate saves); it only checks whether it's
// still there and can remove its two files. Nothing else in the game folder is ever touched.

import (
	"errors"
	"net/http"
	"os"
	"path/filepath"
)

const linkFolder = "SpireAdvisorLink"

func linkDir() (string, error) {
	d := gameDir()
	if d == "" {
		d = filepath.Join(os.Getenv("ProgramFiles(x86)"), "Steam", "steamapps", "common", "Slay the Spire 2")
	}
	if _, err := os.Stat(filepath.Join(d, "SlayTheSpire2.pck")); err != nil {
		return "", errors.New("couldn't find the game's folder. Start Slay the Spire 2 once, then try again")
	}
	return filepath.Join(d, "mods", linkFolder), nil
}

// GET /api/gamelink/mod: is our mod installed, current, and talking?
func handleLinkStatus(w http.ResponseWriter, r *http.Request) {
	dir, err := linkDir()
	out := map[string]any{}
	if err != nil {
		out["error"] = err.Error()
		writeJSON(w, 200, out)
		return
	}
	out["path"] = dir
	if _, err := os.Stat(filepath.Join(dir, "SpireAdvisorLink.dll")); err == nil {
		out["installed"] = true
	}
	if _, err := os.Stat(filepath.Join(filepath.Dir(dir), "STS2_MCP.dll")); err == nil {
		out["sts2mcp"] = true
	}
	gl.Lock()
	out["connected"], out["hello"] = gl.ok, gl.hello
	gl.Unlock()
	writeJSON(w, 200, out)
}

// POST /api/gamelink/remove: deletes only our two files (and the folder if it's then empty).
func handleLinkRemove(w http.ResponseWriter, r *http.Request) {
	dir, err := linkDir()
	if err != nil {
		fail(w, 404, "not_found", err.Error())
		return
	}
	for _, name := range []string{"SpireAdvisorLink.dll", "SpireAdvisorLink.json"} {
		if err := os.Remove(filepath.Join(dir, name)); err != nil && !os.IsNotExist(err) {
			fail(w, 409, "busy", "Couldn't remove the mod (close Slay the Spire 2 first): "+err.Error())
			return
		}
	}
	_ = os.Remove(dir)               // only succeeds if empty
	_ = os.Remove(filepath.Dir(dir)) // the mods folder too, if nothing else is in it
	writeJSON(w, 200, map[string]any{"ok": true})
}
