package main

// Reference icons for recognizing relics and potions in screenshots. The first
// time one is needed it's downloaded from Untapped.gg's art server and kept in
// the user's cache folder, so later reads work offline.

import (
	"encoding/json"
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

// Icons you've named (relics and potions in shops), kept by the app so every window shares them:
// the overlay and the advisor page each have their own browser storage.
var learnedMu sync.Mutex

func learnedPath() string { return filepath.Join(filepath.Dir(cfgPath()), "icons_learned.json") }

func handleIconsLearned(w http.ResponseWriter, r *http.Request) {
	learnedMu.Lock()
	defer learnedMu.Unlock()
	all := map[string][]string{}
	if b, err := os.ReadFile(learnedPath()); err == nil {
		_ = json.Unmarshal(b, &all)
	}
	if r.Method == "POST" {
		var in struct {
			ID     string              `json:"id"`
			Desc   string              `json:"desc"`
			All    map[string][]string `json:"all"`
			Forget bool                `json:"forget"`
		}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4<<20)).Decode(&in); err != nil {
			fail(w, 400, "invalid_request", "Bad request")
			return
		}
		add := func(id, d string) {
			if id == "" || d == "" || len(d) > 8000 {
				return
			}
			l := all[id]
			for _, x := range l {
				if x == d {
					return
				}
			}
			l = append([]string{d}, l...)
			if len(l) > 4 {
				l = l[:4]
			}
			all[id] = l
		}
		if in.Forget {
			all = map[string][]string{}
		}
		add(in.ID, in.Desc)
		for id, l := range in.All {
			for i := len(l) - 1; i >= 0; i-- {
				add(id, l[i])
			}
		}
		_ = os.MkdirAll(filepath.Dir(learnedPath()), 0o700)
		b, _ := json.Marshal(all)
		if err := os.WriteFile(learnedPath(), b, 0o600); err != nil {
			fail(w, 500, "upstream_error", "Couldn't save: "+err.Error())
			return
		}
	}
	writeJSON(w, 200, all)
}
