package main

// Reference icons for recognizing relics and potions in screenshots. The first
// time one is needed it's downloaded from Untapped.gg's art server and kept in
// the user's cache folder, so later reads work offline.

import (
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sync"
	"time"
)

var (
	iconSlug  = regexp.MustCompile(`^[a-z0-9_]{1,64}$`)
	iconSem   = make(chan struct{}, 6)
	iconMu    sync.Mutex
	iconMiss  = map[string]time.Time{}
	iconHTTP  = &http.Client{Timeout: 20 * time.Second}
	iconsBase = "https://sts2json.untapped.gg/art/"
)

func iconDir() string {
	dir, err := os.UserCacheDir()
	if err != nil {
		dir = os.TempDir()
	}
	return filepath.Join(dir, "SpireRunAdvisor", "icons")
}

// GET /api/icon?kind=relic|potion&slug=sturdy_clamp
func handleIcon(w http.ResponseWriter, r *http.Request) {
	kind, slug := r.URL.Query().Get("kind"), r.URL.Query().Get("slug")
	if (kind != "relic" && kind != "potion") || !iconSlug.MatchString(slug) {
		fail(w, 400, "invalid_request", "Bad icon name")
		return
	}
	// the game's own art first (cut from its files on this PC), then the downloaded copy
	if gameIconsReady() {
		g := slug
		if a, ok := gameIconAlias[slug]; ok {
			g = a
		}
		if b, err := os.ReadFile(filepath.Join(gameIconDir(), kind+"s", g+".png")); err == nil {
			serveIcon(w, b)
			return
		}
	}
	path := filepath.Join(iconDir(), kind+"s", slug+".png")
	if b, err := os.ReadFile(path); err == nil {
		serveIcon(w, b)
		return
	}
	key := kind + "/" + slug
	iconMu.Lock()
	if t, ok := iconMiss[key]; ok && time.Since(t) < 10*time.Minute {
		iconMu.Unlock()
		fail(w, 404, "gone", "No icon")
		return
	}
	iconMu.Unlock()
	iconSem <- struct{}{}
	b, err := fetchIcon(iconsBase + kind + "s/" + slug + ".png")
	<-iconSem
	if err != nil {
		iconMu.Lock()
		iconMiss[key] = time.Now()
		iconMu.Unlock()
		fail(w, 404, "gone", "Couldn't get that icon")
		return
	}
	_ = os.MkdirAll(filepath.Dir(path), 0o755)
	_ = os.WriteFile(path, b, 0o644)
	serveIcon(w, b)
}

func fetchIcon(url string) ([]byte, error) {
	resp, err := iconHTTP.Get(url)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return nil, os.ErrNotExist
	}
	b, err := io.ReadAll(io.LimitReader(resp.Body, 3<<20))
	if err != nil || len(b) < 8 || string(b[1:4]) != "PNG" {
		return nil, os.ErrNotExist
	}
	return b, nil
}

func serveIcon(w http.ResponseWriter, b []byte) {
	w.Header().Set("Content-Type", "image/png")
	w.Header().Set("Cache-Control", "max-age=86400")
	_, _ = w.Write(b)
}

func iconCacheCount() int {
	n := 0
	for _, k := range []string{"relics", "potions"} {
		if es, err := os.ReadDir(filepath.Join(iconDir(), k)); err == nil {
			n += len(es)
		}
	}
	return n
}
