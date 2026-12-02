package main

// Spire Advisor Link: our own read-only game mod (built from ../advisor-link, state code from
// STS2MCP, MIT). The advisor carries it and can put it in the game's mods folder, or take it out.
// Nothing else in the game folder is ever touched.

import (
	"bytes"
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"errors"
	"net/http"
	"os"
	"path/filepath"
	"strings"
)

//go:embed linkmod/SpireAdvisorLink.dll
var linkDLL []byte

//go:embed linkmod/SpireAdvisorLink.json
var linkManifest []byte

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

func shortHash(b []byte) string { h := sha256.Sum256(b); return hex.EncodeToString(h[:6]) }

// GET /api/gamelink/mod: is our mod installed, current, and talking?
func handleLinkStatus(w http.ResponseWriter, r *http.Request) {
	dir, err := linkDir()
	out := map[string]any{"bundled": shortHash(linkDLL)}
	if err != nil {
		out["error"] = err.Error()
		writeJSON(w, 200, out)
		return
	}
	out["path"] = dir
	if b, err := os.ReadFile(filepath.Join(dir, "SpireAdvisorLink.dll")); err == nil {
		out["installed"] = true
		out["current"] = bytes.Equal(b, linkDLL)
	}
	if _, err := os.Stat(filepath.Join(filepath.Dir(dir), "STS2_MCP.dll")); err == nil {
		out["sts2mcp"] = true
	}
	gl.Lock()
	out["connected"], out["hello"] = gl.ok, gl.hello
	gl.Unlock()
	writeJSON(w, 200, out)
}

// POST /api/gamelink/install: copies the two mod files into <game>/mods/SpireAdvisorLink/.
func handleLinkInstall(w http.ResponseWriter, r *http.Request) {
	dir, err := linkDir()
	if err != nil {
		fail(w, 404, "not_found", err.Error())
		return
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		fail(w, 500, "upstream_error", "Couldn't make the mods folder: "+err.Error())
		return
	}
	for name, b := range map[string][]byte{"SpireAdvisorLink.dll": linkDLL, "SpireAdvisorLink.json": linkManifest} {
		p := filepath.Join(dir, name)
		if err := os.WriteFile(p+".new", b, 0o644); err != nil {
			fail(w, 500, "upstream_error", "Couldn't write the mod: "+err.Error())
			return
		}
		if err := os.Rename(p+".new", p); err != nil {
			os.Remove(p + ".new")
			msg := err.Error()
			if strings.Contains(strings.ToLower(msg), "used by another process") || strings.Contains(msg, "Access is denied") {
				msg = "the game has the mod open. Close Slay the Spire 2, then try again"
			}
			fail(w, 409, "busy", "Couldn't update the mod: "+msg)
			return
		}
	}
	writeJSON(w, 200, map[string]any{"ok": true, "path": dir})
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
	_ = os.Remove(dir) // only succeeds if empty
	writeJSON(w, 200, map[string]any{"ok": true})
}
