package main

import (
	"bytes"
	"context"
	"crypto/rand"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"sync"
	"time"
)

//go:embed advisor.html
var page []byte

// Set at build time from APP_VERSION in app.js (see release.sh).
var version = "dev"

// A fixed port keeps the browser's saved runs between launches.
const addr = "127.0.0.1:47823"
const origin = "http://" + addr

var (
	token   string
	apiBase = "https://api.anthropic.com"
	cfgMu   sync.Mutex
	cfg     config
	client  = &http.Client{Timeout: 150 * time.Second}
)

// Saved only on this computer: %AppData%\SpireRunAdvisor\config.json
type config struct {
	APIKey string `json:"api_key"`
	Model  string `json:"model"`
	Engine string `json:"engine,omitempty"` // "", "api" or "claude-code"
	// overlay window: where it was last, and how see-through
	OvlX, OvlY, OvlW, OvlH int32  `json:",omitempty"`
	OvlAlpha               int    `json:",omitempty"`
	OvlKeepInFights        bool   `json:",omitempty"` // false: the overlay hides during fights
	NoAutoRead             bool   `json:",omitempty"` // false: card rewards are read from the screen by themselves
	CombatTips             bool   `json:",omitempty"` // read the fight each turn and suggest a play
	RelayCode              string `json:",omitempty"` // co-op link: the code your group shares
	RelayURL               string `json:",omitempty"` // a different ntfy server, if you host your own
	StayOpen               bool   `json:",omitempty"` // false: the advisor closes itself when the game closes
}

func cfgPath() string {
	dir, err := os.UserConfigDir()
	if err != nil {
		dir = "."
	}
	return filepath.Join(dir, "SpireRunAdvisor", "config.json")
}

func loadCfg() {
	b, err := os.ReadFile(cfgPath())
	if err == nil {
		_ = json.Unmarshal(b, &cfg)
	}
}

func saveCfg() error {
	p := cfgPath()
	if err := os.MkdirAll(filepath.Dir(p), 0o700); err != nil {
		return err
	}
	b, _ := json.MarshalIndent(cfg, "", "  ")
	return os.WriteFile(p, b, 0o600)
}

func openBrowser(url string) {
	if os.Getenv("ADVISOR_NO_BROWSER") != "" {
		return
	}
	switch runtime.GOOS {
	case "windows":
		openURLWindows(url) // ShellExecute, the normal way apps open a link
	case "darwin":
		_ = exec.Command("open", url).Start()
	default:
		_ = exec.Command("xdg-open", url).Start()
	}
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, status int, code, msg string) {
	writeJSON(w, status, map[string]any{"error": map[string]string{"code": code, "message": msg}})
}

// Only this page, served by this program, may use the API routes.
func allowed(r *http.Request) bool {
	if r.Host != addr && r.Host != "localhost:47823" {
		return false
	}
	if o := r.Header.Get("Origin"); o != "" && o != origin && o != "http://localhost:47823" {
		return false
	}
	return r.Header.Get("X-Advisor-Token") == token
}

// A page left open from an older copy of the app still sends that copy's token.
// Telling it so lets the page reload itself onto this version.
func stalePage(r *http.Request) bool {
	if r.Host != addr && r.Host != "localhost:47823" {
		return false
	}
	if o := r.Header.Get("Origin"); o != "" && o != origin && o != "http://localhost:47823" {
		return false
	}
	t := r.Header.Get("X-Advisor-Token")
	return t != "" && t != token
}

var tokenTag = regexp.MustCompile(`<script>window\.__ADVISOR_EXE=\{token:"[0-9a-f]*"\}</script>`)

// Is another copy of this app on our port, and is it this same version?
func runningCopy() (ours, same bool) {
	c := http.Client{Timeout: 3 * time.Second}
	resp, err := c.Get(origin + "/")
	if err != nil {
		return false, false
	}
	defer resp.Body.Close()
	b, _ := io.ReadAll(io.LimitReader(resp.Body, 16<<20))
	if !bytes.Contains(b, []byte("window.__ADVISOR_EXE")) {
		return false, false
	}
	return true, bytes.Equal(tokenTag.ReplaceAll(b, nil), page)
}

var tokenVal = regexp.MustCompile(`__ADVISOR_EXE=\{token:"([0-9a-f]+)"`)

// Asks the copy that's already running to open its overlay.
// Asks the copy that's running to close so this one can take over (the polite way; v1.16+).
func askRunningToQuit() error {
	c := http.Client{Timeout: 5 * time.Second}
	resp, err := c.Get(origin + "/")
	if err != nil {
		return err
	}
	b, _ := io.ReadAll(io.LimitReader(resp.Body, 16<<20))
	resp.Body.Close()
	m := tokenVal.FindSubmatch(b)
	if m == nil {
		return fmt.Errorf("no token")
	}
	req, _ := http.NewRequest("POST", origin+"/api/handoff", strings.NewReader("{}"))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Advisor-Token", string(m[1]))
	r2, err := c.Do(req)
	if err != nil {
		return err
	}
	r2.Body.Close()
	if r2.StatusCode != 200 {
		return fmt.Errorf("the running copy answered %d", r2.StatusCode)
	}
	return nil
}

func askRunningForOverlay() error {
	c := http.Client{Timeout: 5 * time.Second}
	resp, err := c.Get(origin + "/")
	if err != nil {
		return err
	}
	b, _ := io.ReadAll(io.LimitReader(resp.Body, 16<<20))
	resp.Body.Close()
	m := tokenVal.FindSubmatch(b)
	if m == nil {
		return fmt.Errorf("no token")
	}
	req, _ := http.NewRequest("POST", origin+"/api/overlay", strings.NewReader("{}"))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Advisor-Token", string(m[1]))
	r2, err := c.Do(req)
	if err != nil {
		return err
	}
	r2.Body.Close()
	if r2.StatusCode != 200 {
		return fmt.Errorf("status %d", r2.StatusCode)
	}
	return nil
}

func pause(msg string) {
	fmt.Println(msg)
	time.Sleep(20 * time.Second)
}

func keyHint(k string) string {
	if len(k) < 12 {
		return ""
	}
	return k[:7] + "…" + k[len(k)-4:]
}

// Ask the API which models this key can use and pick the newest Sonnet.
func pickModel(key string) (string, int, string) {
	req, _ := http.NewRequest("GET", apiBase+"/v1/models?limit=100", nil)
	req.Header.Set("x-api-key", key)
	req.Header.Set("anthropic-version", "2023-06-01")
	resp, err := client.Do(req)
	if err != nil {
		return "", 0, "Couldn't reach Anthropic: " + err.Error()
	}
	defer resp.Body.Close()
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode != 200 {
		return "", resp.StatusCode, apiMessage(body)
	}
	var list struct {
		Data []struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	_ = json.Unmarshal(body, &list)
	for _, m := range list.Data {
		if strings.Contains(m.ID, "sonnet") {
			return m.ID, 200, ""
		}
	}
	if len(list.Data) > 0 {
		return list.Data[0].ID, 200, ""
	}
	return "", 200, "This key can't use any models."
}

func apiMessage(body []byte) string {
	var e struct {
		Error struct {
			Message string `json:"message"`
		} `json:"error"`
	}
	_ = json.Unmarshal(body, &e)
	if e.Error.Message != "" {
		return e.Error.Message
	}
	return strings.TrimSpace(string(body))
}

func handleStatus(w http.ResponseWriter, r *http.Request) {
	engine, cc := currentEngine()
	cfgMu.Lock()
	defer cfgMu.Unlock()
	writeJSON(w, 200, map[string]any{"hasKey": cfg.APIKey != "", "model": cfg.Model, "keyHint": keyHint(cfg.APIKey),
		"engine": engine, "ccPath": cc, "pref": cfg.Engine, "version": version, "ovlAlpha": cfg.OvlAlpha, "ovlKeepFights": cfg.OvlKeepInFights, "autoRead": !cfg.NoAutoRead, "combatTips": cfg.CombatTips, "quitWithGame": !cfg.StayOpen, "os": runtime.GOOS})
}

func handleKey(w http.ResponseWriter, r *http.Request) {
	var in struct {
		APIKey string `json:"apiKey"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 4096)).Decode(&in); err != nil {
		fail(w, 400, "invalid_request", "Bad request")
		return
	}
	key := strings.TrimSpace(in.APIKey)
	if key == "" { // remove the saved key
		cfgMu.Lock()
		cfg = config{}
		err := saveCfg()
		cfgMu.Unlock()
		if err != nil {
			fail(w, 500, "save_failed", "Couldn't update the settings file: "+err.Error())
			return
		}
		writeJSON(w, 200, map[string]any{"ok": true, "hasKey": false})
		return
	}
	model, status, msg := pickModel(key)
	if model == "" {
		code := "upstream_error"
		if status == 401 || status == 403 {
			code, msg = "bad_key", "Anthropic rejected that key. Copy it again from console.anthropic.com (it starts with sk-ant-)."
		}
		fail(w, 400, code, msg)
		return
	}
	cfgMu.Lock()
	cfg = config{APIKey: key, Model: model}
	err := saveCfg()
	cfgMu.Unlock()
	if err != nil {
		fail(w, 500, "save_failed", "Couldn't save the key: "+err.Error())
		return
	}
	writeJSON(w, 200, map[string]any{"ok": true, "hasKey": true, "model": model, "keyHint": keyHint(key)})
}

type imageIn struct {
	MediaType string `json:"media_type"`
	Data      string `json:"data"`
}

func callMessages(key, model, prompt string, images []imageIn) (int, []byte, error) {
	content := []any{}
	for _, im := range images {
		content = append(content, map[string]any{"type": "image", "source": map[string]string{"type": "base64", "media_type": im.MediaType, "data": im.Data}})
	}
	content = append(content, map[string]any{"type": "text", "text": prompt})
	body, _ := json.Marshal(map[string]any{"model": model, "max_tokens": 2048, "messages": []any{map[string]any{"role": "user", "content": content}}})
	req, _ := http.NewRequest("POST", apiBase+"/v1/messages", bytes.NewReader(body))
	req.Header.Set("x-api-key", key)
	req.Header.Set("anthropic-version", "2023-06-01")
	req.Header.Set("content-type", "application/json")
	resp, err := client.Do(req)
	if err != nil {
		return 0, nil, err
	}
	defer resp.Body.Close()
	out, _ := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	return resp.StatusCode, out, nil
}

func handleClaude(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Prompt string    `json:"prompt"`
		Images []imageIn `json:"images"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 25<<20)).Decode(&in); err != nil || in.Prompt == "" {
		fail(w, 400, "invalid_request", "Bad request")
		return
	}
	if len(in.Images) > 6 {
		in.Images = in.Images[:6]
	}
	if engine, cc := currentEngine(); engine == "claude-code" {
		ctx, cancel := context.WithTimeout(r.Context(), 170*time.Second)
		defer cancel()
		text, code, msg := runClaudeCode(ctx, cc, in.Prompt, in.Images)
		if code != "" {
			st := 400
			if code == "rate_limited" {
				st = 429
			} else if code == "upstream_error" || code == "empty_completion" {
				st = 502
			}
			fail(w, st, code, msg)
			return
		}
		writeJSON(w, 200, map[string]any{"text": text, "truncated": false})
		return
	}
	cfgMu.Lock()
	key, model := cfg.APIKey, cfg.Model
	cfgMu.Unlock()
	if key == "" {
		fail(w, 400, "no_key", "Screenshot reading is off. Install Claude Code and sign in, or add an API key in Screenshot setup.")
		return
	}
	if model == "" {
		model = "claude-sonnet-4-5"
	}
	status, body, err := callMessages(key, model, in.Prompt, in.Images)
	if err == nil && status == 404 { // model retired: pick again and retry once
		if m, _, _ := pickModel(key); m != "" && m != model {
			cfgMu.Lock()
			cfg.Model = m
			_ = saveCfg()
			cfgMu.Unlock()
			status, body, err = callMessages(key, m, in.Prompt, in.Images)
		}
	}
	if err != nil {
		fail(w, 502, "upstream_error", "Couldn't reach Anthropic: "+err.Error())
		return
	}
	switch {
	case status == 401 || status == 403:
		fail(w, 400, "not_granted", "Anthropic rejected your API key. Check it in Screenshot setup.")
		return
	case status == 429:
		fail(w, 429, "rate_limited", "Anthropic says slow down: "+apiMessage(body))
		return
	case status == 400:
		msg := apiMessage(body)
		code := "invalid_request"
		if strings.Contains(strings.ToLower(msg), "image") {
			code = "image_rejected"
		}
		if strings.Contains(strings.ToLower(msg), "credit") {
			code = "no_credit"
		}
		fail(w, 400, code, msg)
		return
	case status != 200:
		fail(w, 502, "upstream_error", fmt.Sprintf("Anthropic error %d: %s", status, apiMessage(body)))
		return
	}
	var res struct {
		Content []struct {
			Type string `json:"type"`
			Text string `json:"text"`
		} `json:"content"`
		StopReason string `json:"stop_reason"`
	}
	_ = json.Unmarshal(body, &res)
	var sb strings.Builder
	for _, c := range res.Content {
		if c.Type == "text" {
			sb.WriteString(c.Text)
		}
	}
	if sb.Len() == 0 {
		fail(w, 502, "empty_completion", "Claude sent back no text.")
		return
	}
	writeJSON(w, 200, map[string]any{"text": sb.String(), "truncated": res.StopReason == "max_tokens"})
}

func main() {
	if b := os.Getenv("ADVISOR_ICON_BASE"); b != "" { // tests
		iconsBase = b
	}
	if b := os.Getenv("ADVISOR_API_BASE"); b != "" {
		apiBase = strings.TrimRight(b, "/")
	}
	overlayOnly := false // --overlay: open just the overlay (for an overlay shortcut)
	for _, a := range os.Args[1:] {
		switch strings.TrimLeft(strings.ToLower(a), "-/") {
		case "overlay":
			overlayOnly = true
		case "check":
			loadCfg()
			os.Exit(runCheck())
		case "updated": // started by the old copy's Update button
			go cleanOldExes()
		case "version":
			fmt.Println("Spire Run Advisor v" + version)
			return
		}
	}
	url := origin + "/"
	ln, err := net.Listen("tcp", addr)
	tookOver := false
	if err != nil {
		ours, same := runningCopy()
		if ours && same {
			// This version is already running: just open another browser tab (or its overlay).
			if overlayOnly {
				if err := askRunningForOverlay(); err != nil {
					openBrowser(origin + "/overlay")
				}
				return
			}
			openBrowser(url)
			return
		}
		if !ours {
			pause("Something else is using port 47823, so the advisor can't start. Close it and try again.")
			return
		}
		fmt.Println("An older copy of Spire Run Advisor is running. Swapping it for v" + version + "...")
		if herr := askRunningToQuit(); herr != nil { // older versions don't know how to hand over
			if kerr := stopOldCopy(); kerr != nil {
				fmt.Println("Couldn't close it by itself: " + kerr.Error())
			}
		}
		for i := 0; i < 24 && err != nil; i++ {
			time.Sleep(250 * time.Millisecond)
			ln, err = net.Listen("tcp", addr)
		}
		if err != nil {
			pause("Close the other Spire Run Advisor window (the black console), then start this one again.")
			return
		}
		tookOver = true
	}
	buf := make([]byte, 16)
	_, _ = rand.Read(buf)
	token = hex.EncodeToString(buf)
	loadCfg()
	html := bytes.Replace(page, []byte("</head>"), []byte(`<script>window.__ADVISOR_EXE={token:"`+token+`"}</script></head>`), 1)

	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if (r.URL.Path != "/" && r.URL.Path != "/overlay") || (r.Host != addr && r.Host != "localhost:47823") {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		_, _ = w.Write(html)
	})
	api := func(method string, h http.HandlerFunc) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			if stalePage(r) {
				fail(w, 403, "stale_page", "This page is from an older copy of the app.")
				return
			}
			if r.Method != method || !allowed(r) {
				fail(w, 403, "forbidden", "Not allowed")
				return
			}
			h(w, r)
		}
	}
	mux.HandleFunc("/api/status", api("GET", handleStatus))
	mux.HandleFunc("/api/key", api("POST", handleKey))
	mux.HandleFunc("/api/claude", api("POST", handleClaude))
	mux.HandleFunc("/api/save", api("GET", handleSave))
	mux.HandleFunc("/api/open", api("POST", handleOpen))
	mux.HandleFunc("/api/overlay", api("POST", handleOverlay))
	mux.HandleFunc("/api/engine", api("POST", handleEngine))
	mux.HandleFunc("/api/live", api("GET", handleLive))
	mux.HandleFunc("/api/capture", api("POST", handleCapture))
	mux.HandleFunc("/api/peek", api("GET", handlePeek))
	mux.HandleFunc("/api/savecapture", api("POST", handleSaveCapture))
	mux.HandleFunc("/api/capturetest", api("POST", handleCaptureTest))
	mux.HandleFunc("/api/diag", api("GET", handleDiag))
	mux.HandleFunc("/api/icon", api("GET", handleIcon))
	mux.HandleFunc("/api/gametext", api("GET", handleGameText))
	mux.HandleFunc("/api/ovl", api("POST", handleOvlSettings))
	mux.HandleFunc("/api/shot", func(w http.ResponseWriter, r *http.Request) {
		if stalePage(r) {
			fail(w, 403, "stale_page", "This page is from an older copy of the app.")
			return
		}
		if (r.Method != "GET" && r.Method != "POST") || !allowed(r) {
			fail(w, 403, "forbidden", "Not allowed")
			return
		}
		handleShot(w, r)
	})
	mux.HandleFunc("/api/cctest", api("POST", handleCCTest))
	mux.HandleFunc("/api/relay", api("POST", handleRelay))
	mux.HandleFunc("/api/ocr", api("POST", handleOCR))
	mux.HandleFunc("/api/gamelink/folder", api("POST", handleModsFolder))
	mux.HandleFunc("/api/history", api("GET", handleHistory))
	mux.HandleFunc("/api/icons/learned", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == "POST" {
			api("POST", handleIconsLearned)(w, r)
			return
		}
		api("GET", handleIconsLearned)(w, r)
	})
	mux.HandleFunc("/api/gamelink/mod", api("GET", handleLinkStatus))
	mux.HandleFunc("/api/gamelink/remove", api("POST", handleLinkRemove))
	mux.HandleFunc("/api/handoff", api("POST", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{"ok": true})
		go func() { // a newer copy is taking over
			time.Sleep(300 * time.Millisecond)
			fmt.Println("A newer version took over. This window can close.")
			os.Exit(0)
		}()
	}))
	mux.HandleFunc("/api/update", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == "POST" {
			api("POST", handleUpdateRun)(w, r)
		} else {
			api("GET", handleUpdateStatus)(w, r)
		}
	})
	mux.HandleFunc("/api/state", func(w http.ResponseWriter, r *http.Request) {
		if stalePage(r) {
			fail(w, 403, "stale_page", "This page is from an older copy of the app.")
			return
		}
		if (r.Method != "GET" && r.Method != "POST") || !allowed(r) {
			fail(w, 403, "forbidden", "Not allowed")
			return
		}
		handleState(w, r)
	})
	startWatcher()
	startRelay()
	startGameLink()
	startHotkey()
	go watchGameExit()
	reopenOverlay := tookOver && closeStaleOverlay()
	go func() {
		time.Sleep(300 * time.Millisecond)
		if overlayOnly {
			showOverlay()
			return
		}
		openBrowser(url)
		if reopenOverlay {
			time.Sleep(1500 * time.Millisecond)
			showOverlay()
		}
	}()
	fmt.Println("Spire Run Advisor v" + version + " is running at " + url)
	fmt.Println("It opened in your browser. Keep this window open while you use it.")
	fmt.Println("It reads your Slay the Spire 2 save by itself, so the advisor follows your run live.")
	fmt.Println("Press Ctrl+Shift+O (or Open overlay in the advisor) for an always-on-top overlay.")
	fmt.Println("Press Ctrl+Shift+X in the game to have Claude read the screen (shops, events, card picks).")
	fmt.Println("Close this window to quit.")
	go gameIconsReady() // cut the game's relic/potion icons once per game version
	_ = http.Serve(ln, mux)
}
