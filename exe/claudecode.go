package main

// Screenshot reading through Claude Code: if the person has the `claude` command
// installed and signed in, the advisor uses it instead of an API key. Each read
// runs `claude -p` in a fresh temp folder holding only the screenshots, with the
// Read tool allowed so Claude can look at them, and nothing else.

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

// Finds the claude command: ADVISOR_CLAUDE_PATH, then PATH, then the usual install spots.
func findClaudeCode() string {
	if p := os.Getenv("ADVISOR_CLAUDE_PATH"); p != "" {
		if st, err := os.Stat(p); err == nil && !st.IsDir() {
			return p
		}
	}
	if p, err := exec.LookPath("claude"); err == nil {
		if abs, e := filepath.Abs(p); e == nil {
			return abs
		}
		return p
	}
	home, _ := os.UserHomeDir()
	var cands []string
	if runtime.GOOS == "windows" {
		cands = []string{
			filepath.Join(home, ".local", "bin", "claude.exe"),
			filepath.Join(os.Getenv("APPDATA"), "npm", "claude.cmd"),
			filepath.Join(home, ".claude", "local", "claude.exe"),
			filepath.Join(home, ".claude", "local", "claude.cmd"),
			filepath.Join(os.Getenv("LOCALAPPDATA"), "Programs", "claude", "claude.exe"),
		}
	} else {
		cands = []string{
			filepath.Join(home, ".local", "bin", "claude"),
			filepath.Join(home, ".claude", "local", "claude"),
			"/usr/local/bin/claude",
			"/opt/homebrew/bin/claude",
		}
	}
	for _, c := range cands {
		if st, err := os.Stat(c); err == nil && !st.IsDir() {
			return c
		}
	}
	return ""
}

// Which way screenshots get read right now: "api", "claude-code" or "" (off).
func currentEngine() (engine, ccPath string) {
	cfgMu.Lock()
	key, pref := cfg.APIKey, cfg.Engine
	cfgMu.Unlock()
	ccPath = findClaudeCode()
	switch {
	case pref == "api" && key != "":
		return "api", ccPath
	case pref == "claude-code" && ccPath != "":
		return "claude-code", ccPath
	case pref == "ocr" && ocrAvailable():
		return "ocr", ccPath
	case ccPath != "": // Claude Code wins by default: it's covered by the person's Claude plan
		return "claude-code", ccPath
	case key != "":
		return "api", ccPath
	case pref != "off" && ocrAvailable(): // free: the text recognition built into Windows
		return "ocr", ccPath
	}
	return "", ccPath
}

type ccResult struct {
	Type    string  `json:"type"`
	Subtype string  `json:"subtype"`
	IsError bool    `json:"is_error"`
	Result  string  `json:"result"`
	Cost    float64 `json:"total_cost_usd"`
}

var extMedia = map[string]string{"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/gif": ".gif"}

// Runs one request through Claude Code. Returns the reply text, or an error code and message.
func runClaudeCode(ctx context.Context, ccPath, prompt string, images []imageIn) (string, string, string) {
	dir, err := os.MkdirTemp("", "spire-shot-")
	if err != nil {
		return "", "upstream_error", "Couldn't make a temp folder: " + err.Error()
	}
	defer os.RemoveAll(dir)
	var names []string
	for i, im := range images {
		data, err := base64.StdEncoding.DecodeString(im.Data)
		if err != nil {
			return "", "image_rejected", "That image couldn't be decoded."
		}
		ext := extMedia[im.MediaType]
		if ext == "" {
			ext = ".jpg"
		}
		name := fmt.Sprintf("screenshot%d%s", i+1, ext)
		if err := os.WriteFile(filepath.Join(dir, name), data, 0o600); err != nil {
			return "", "upstream_error", "Couldn't save the screenshot: " + err.Error()
		}
		names = append(names, name)
	}
	full := prompt
	if len(names) > 0 {
		full = "Use the Read tool to look at these image files in the current folder, in this order: " + strings.Join(names, ", ") +
			". They are what this request is about (if there are several, they are pieces of one screenshot). Then answer the request below. " +
			"Your final reply must be only the answer the request asks for, with no preamble and no mention of reading files.\n\n" + prompt
	}
	run := func(args []string) (ccResult, string, error) {
		cmd := exec.CommandContext(ctx, ccPath, args...)
		cmd.Dir = dir
		cmd.Stdin = strings.NewReader(full)
		var out, errb bytes.Buffer
		cmd.Stdout, cmd.Stderr = &out, &errb
		hideWindow(cmd)
		err := cmd.Run()
		var res ccResult
		// --output-format json prints one JSON object; take the last line that parses
		lines := strings.Split(strings.TrimSpace(out.String()), "\n")
		for i := len(lines) - 1; i >= 0; i-- {
			if json.Unmarshal([]byte(strings.TrimSpace(lines[i])), &res) == nil && res.Type != "" {
				break
			}
		}
		return res, strings.TrimSpace(errb.String() + "\n" + out.String()), err
	}
	args := []string{"-p", "--output-format", "json", "--model", "sonnet", "--max-turns", "12",
		"--allowedTools", "Read", "--disallowedTools", "Bash,Edit,Write,NotebookEdit,WebFetch,WebSearch,Task",
		"--strict-mcp-config"}
	res, raw, err := run(args)
	if res.Type == "" && strings.Contains(strings.ToLower(raw), "unknown option") { // older Claude Code: plainer flags
		res, raw, err = run([]string{"-p", "--output-format", "json", "--allowedTools", "Read"})
	}
	if ctx.Err() == context.DeadlineExceeded {
		return "", "upstream_error", "Claude Code took too long to answer. Try again."
	}
	if ctx.Err() != nil {
		return "", "cancelled", "Cancelled."
	}
	low := strings.ToLower(res.Result + " " + raw)
	if res.Type == "" || res.IsError {
		switch {
		case strings.Contains(low, "/login") || strings.Contains(low, "not logged in") || strings.Contains(low, "invalid api key") || strings.Contains(low, "authentication") || strings.Contains(low, "oauth"):
			return "", "not_granted", "Claude Code couldn't sign in. Open a terminal, run claude, and sign in (type /login if it asks), then try again."
		case strings.Contains(low, "usage limit") || strings.Contains(low, "rate limit") || strings.Contains(low, "limit reached"):
			return "", "rate_limited", "Claude Code says you've hit your usage limit for now."
		case res.Subtype == "error_max_turns":
			return "", "upstream_error", "Claude Code ran out of steps before answering. Try again."
		}
		msg := strings.TrimSpace(res.Result)
		if msg == "" {
			msg = raw
		}
		if msg == "" && err != nil {
			msg = err.Error()
		}
		if len(msg) > 300 {
			msg = msg[:300] + "…"
		}
		return "", "upstream_error", "Claude Code error: " + msg
	}
	if strings.TrimSpace(res.Result) == "" {
		return "", "empty_completion", "Claude Code sent back no text."
	}
	return res.Result, "", ""
}

// End-to-end test: Claude Code reads a small red square and names the color.
func ccTest(ccPath string) (bool, string, time.Duration) {
	img := image.NewRGBA(image.Rect(0, 0, 96, 96))
	for y := 0; y < 96; y++ {
		for x := 0; x < 96; x++ {
			img.Set(x, y, color.RGBA{220, 30, 30, 255})
		}
	}
	var buf bytes.Buffer
	_ = png.Encode(&buf, img)
	ctx, cancel := context.WithTimeout(context.Background(), 150*time.Second)
	defer cancel()
	t0 := time.Now()
	text, code, msg := runClaudeCode(ctx, ccPath, `What color is this square? Reply with JSON only: {"color":"<one word>"}`,
		[]imageIn{{MediaType: "image/png", Data: base64.StdEncoding.EncodeToString(buf.Bytes())}})
	d := time.Since(t0).Round(100 * time.Millisecond)
	if code != "" {
		return false, msg, d
	}
	if strings.Contains(strings.ToLower(text), "red") {
		return true, "read a test image correctly", d
	}
	return false, "answered, but didn't read the test image right (said: " + strings.TrimSpace(text) + ")", d
}

func handleEngine(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Engine string `json:"engine"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&in); err != nil ||
		(in.Engine != "api" && in.Engine != "claude-code" && in.Engine != "ocr" && in.Engine != "") {
		fail(w, 400, "invalid_request", "Bad request")
		return
	}
	cfgMu.Lock()
	cfg.Engine = in.Engine
	err := saveCfg()
	cfgMu.Unlock()
	if err != nil {
		fail(w, 500, "upstream_error", "Couldn't save the setting: "+err.Error())
		return
	}
	lv.Lock()
	lvBump() // other open windows (overlay, advisor) pick up the change right away
	lv.Unlock()
	handleStatus(w, r)
}

func handleCCTest(w http.ResponseWriter, r *http.Request) {
	p := findClaudeCode()
	if p == "" {
		writeJSON(w, 200, map[string]any{"ok": false, "message": "Claude Code isn't installed on this PC (no claude command found)."})
		return
	}
	ok, msg, d := ccTest(p)
	writeJSON(w, 200, map[string]any{"ok": ok, "message": msg, "seconds": d.Seconds()})
}

// --check: a plain-text report a person (or their Claude) can read to confirm the setup.
func runCheck() int {
	bad := 0
	line := func(ok bool, warn bool, s string) {
		tag := "[ok]"
		if !ok && warn {
			tag = "[--]"
		} else if !ok {
			tag = "[!!]"
			bad++
		}
		fmt.Println(tag + " " + s)
	}
	fmt.Println("Spire Run Advisor v" + version + " setup check")
	fmt.Println()
	line(runtime.GOOS == "windows", false, "Running on "+runtime.GOOS)
	root := saveRoot()
	if st, err := os.Stat(root); err == nil && st.IsDir() {
		line(true, false, "Slay the Spire 2 save folder: "+root)
		if p, mod, _ := findSave(); p != "" {
			line(true, false, fmt.Sprintf("Current run save: %s (changed %s ago)", p, time.Since(mod).Round(time.Second)))
		} else {
			line(false, true, "No run in progress right now. That's fine: start a run and the advisor picks it up.")
		}
	} else {
		line(false, false, "Slay the Spire 2 save folder not found at "+root+". Launch the game once (Steam version), then check again.")
	}
	if st, err := os.Stat(logPath()); err == nil {
		line(true, false, fmt.Sprintf("Game log: %s (changed %s ago)", logPath(), time.Since(st.ModTime()).Round(time.Second)))
	} else {
		line(false, true, "Game log not found at "+logPath()+". The advisor still follows the save; rewards just show up a room later.")
	}
	if runtime.GOOS == "windows" {
		if img, err := grab(); err != nil {
			line(false, true, "Screen capture: "+err.Error()+". Pasting screenshots still works.")
		} else if looksBlank(img) {
			line(false, true, fmt.Sprintf("Screen capture works (%dx%d) but came out black right now. If the game is open, set it to Borderless or Windowed.", img.Bounds().Dx(), img.Bounds().Dy()))
		} else {
			line(true, false, fmt.Sprintf("Screen capture: %dx%d", img.Bounds().Dx(), img.Bounds().Dy()))
		}
		if o, x, ok := hotkeysFree(); ok {
			running, _ := runningCopy()
			switch {
			case o && x:
				line(true, false, "Shortcuts Ctrl+Shift+O and Ctrl+Shift+X are free")
			case running:
				fmt.Println("     Shortcuts are held by the advisor that's already running (that's fine).")
			default:
				if !o {
					line(false, true, "Ctrl+Shift+O is taken by another program. Use the Overlay button instead.")
				}
				if !x {
					line(false, true, "Ctrl+Shift+X is taken by another program. Use the Read screen button instead.")
				}
			}
		}
	}
	if b := overlayBrowser(); b != "" {
		line(true, false, "Overlay browser: "+b)
	} else if runtime.GOOS == "windows" {
		line(false, false, "Neither Microsoft Edge nor Google Chrome found. The overlay needs one of them to stay on top.")
	}
	engine, cc := currentEngine()
	if cc != "" {
		fmt.Println("     Claude Code found: " + cc + " (testing it with a small image, about 10-30 seconds)...")
		ok, msg, d := ccTest(cc)
		line(ok, false, fmt.Sprintf("Claude Code screenshot reading: %s (%s)", msg, d))
	} else {
		line(false, true, "Claude Code not found (no claude command on PATH). Screenshot reading then needs an API key instead.")
	}
	cfgMu.Lock()
	hasKey := cfg.APIKey != ""
	cfgMu.Unlock()
	if hasKey {
		line(true, false, "API key saved")
	}
	switch engine {
	case "claude-code":
		fmt.Println("     Screenshots will be read with: Claude Code")
	case "api":
		fmt.Println("     Screenshots will be read with: your Anthropic API key")
	default:
		line(false, true, "Screenshot reading is off (no Claude Code, no API key). Everything else works.")
	}
	if ours, same := runningCopy(); ours {
		if same {
			fmt.Println("     The advisor is already running (this version).")
		} else {
			fmt.Println("     An older version is running; starting this one replaces it.")
		}
	}
	fmt.Println()
	if bad == 0 {
		fmt.Println("RESULT: OK")
		return 0
	}
	fmt.Printf("RESULT: %d problem(s) above marked [!!]\n", bad)
	return 1
}

// POST /api/ovl {"alpha":90..255}: how see-through the overlay is.
func handleOvlSettings(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Alpha *int  `json:"alpha"`
		Keep  *bool `json:"keepInFights"`
		Auto  *bool `json:"autoRead"`
		CT    *bool `json:"combatTips"`
		Quit  *bool `json:"quitWithGame"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&in); err != nil {
		fail(w, 400, "invalid_request", "Bad request")
		return
	}
	cfgMu.Lock()
	if in.Alpha != nil {
		a := *in.Alpha
		if a < 90 {
			a = 90
		}
		if a > 255 {
			a = 255
		}
		cfg.OvlAlpha = a
	}
	if in.Keep != nil {
		cfg.OvlKeepInFights = *in.Keep
	}
	if in.Auto != nil {
		cfg.NoAutoRead = !*in.Auto
	}
	if in.Quit != nil {
		cfg.StayOpen = !*in.Quit
	}
	ctOn := false
	if in.CT != nil {
		cfg.CombatTips = *in.CT
		ctOn = *in.CT
	}
	a, keep := cfg.OvlAlpha, cfg.OvlKeepInFights
	err := saveCfg()
	cfgMu.Unlock()
	if in.Alpha != nil {
		setOverlayAlpha(a)
	}
	if in.CT != nil {
		lv.Lock()
		inFight := lv.enc != ""
		lv.Unlock()
		if inFight {
			go overlayCombat(!ctOn) // show it again mid-fight when tips turn on
		}
	}
	if err != nil {
		fail(w, 500, "upstream_error", "Couldn't save the setting: "+err.Error())
		return
	}
	writeJSON(w, 200, map[string]any{"alpha": a, "keepInFights": keep, "autoRead": !cfg.NoAutoRead, "combatTips": cfg.CombatTips, "quitWithGame": !cfg.StayOpen})
}

// Card rewards get read automatically only when there's a way to read them.
func autoReadOn() bool {
	cfgMu.Lock()
	off := cfg.NoAutoRead
	cfgMu.Unlock()
	if off {
		return false
	}
	engine, _ := currentEngine()
	return engine != ""
}

// Combat tips: off unless the player ticks the box.
func combatTipsOn() bool {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	return cfg.CombatTips
}

// Combat tips need Claude: Windows text reading can't plan a turn.
func canPlanTurns() bool {
	e, _ := currentEngine()
	return e == "claude-code" || e == "api"
}
