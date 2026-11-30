//go:build windows

package main

// The overlay is an Edge (or Chrome) app window with no browser chrome, pinned
// on top of the game and slightly see-through. Ctrl+Shift+O hides or shows it.

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

var (
	user32                     = syscall.NewLazyDLL("user32.dll")
	procEnumWindows            = user32.NewProc("EnumWindows")
	procGetWindowTextW         = user32.NewProc("GetWindowTextW")
	procIsWindow               = user32.NewProc("IsWindow")
	procIsWindowVisible        = user32.NewProc("IsWindowVisible")
	procSetWindowPos           = user32.NewProc("SetWindowPos")
	procGetWindowLongW         = user32.NewProc("GetWindowLongW")
	procSetWindowLongW         = user32.NewProc("SetWindowLongW")
	procSetLayeredWindowAttrib = user32.NewProc("SetLayeredWindowAttributes")
	procShowWindow             = user32.NewProc("ShowWindow")
	procRegisterHotKey         = user32.NewProc("RegisterHotKey")
	procGetMessageW            = user32.NewProc("GetMessageW")
	procPostMessageW           = user32.NewProc("PostMessageW")
	procGetWindowRect          = user32.NewProc("GetWindowRect")
)

const (
	overlayTitle   = "Spire Overlay"
	hwndTopmost    = ^uintptr(0) // (HWND)-1
	swpNoSize      = 0x0001
	swpNoMove      = 0x0002
	swpNoActivate  = 0x0010
	swpShowWindow  = 0x0040
	gwlExStyle     = ^uintptr(19) // -20
	wsExLayered    = 0x00080000
	wsExToolWindow = 0x00000080
	lwaAlpha       = 0x2
	swHide         = 0
	swShowNoActive = 4
	modControl     = 0x2
	modShift       = 0x4
	modNoRepeat    = 0x4000
	wmHotkey       = 0x0312
)

var (
	ovMu     sync.Mutex
	ovHwnd   uintptr
	hotkeyOn sync.Once
)

func browserForOverlay() string {
	cands := []string{}
	for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles", "LocalAppData"} {
		base := os.Getenv(env)
		if base == "" {
			continue
		}
		cands = append(cands,
			filepath.Join(base, "Microsoft", "Edge", "Application", "msedge.exe"),
			filepath.Join(base, "Google", "Chrome", "Application", "chrome.exe"))
	}
	for _, c := range cands {
		if st, err := os.Stat(c); err == nil && !st.IsDir() {
			return c
		}
	}
	return ""
}

func overlayBrowser() string { return browserForOverlay() }

// Keeps helper programs (Claude Code) from flashing a console window.
func hideWindow(cmd *exec.Cmd) {
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000} // CREATE_NO_WINDOW
}

func windowTitle(h uintptr) string {
	buf := make([]uint16, 256)
	n, _, _ := procGetWindowTextW.Call(h, uintptr(unsafe.Pointer(&buf[0])), 256)
	return syscall.UTF16ToString(buf[:n])
}

func findOverlayWindow() uintptr {
	var found uintptr
	cb := syscall.NewCallback(func(h, _ uintptr) uintptr {
		if v, _, _ := procIsWindowVisible.Call(h); v != 0 && strings.HasPrefix(windowTitle(h), overlayTitle) {
			found = h
			return 0
		}
		return 1
	})
	procEnumWindows.Call(cb, 0)
	return found
}

// Closes an overlay window left over from an older copy of the app (shown or
// hidden). Only an app window titled exactly "Spire Overlay" is touched, never a
// normal browser window that happens to have the overlay open in a tab.
func closeStaleOverlay() bool {
	var hs []uintptr
	cb := syscall.NewCallback(func(h, _ uintptr) uintptr {
		if windowTitle(h) == overlayTitle {
			hs = append(hs, h)
		}
		return 1
	})
	procEnumWindows.Call(cb, 0)
	for _, h := range hs {
		procPostMessageW.Call(h, 0x0010, 0, 0) // WM_CLOSE
	}
	return len(hs) > 0
}

// Stops the older copy of the app that's holding our port.
func stopOldCopy() error {
	out, err := exec.Command("netstat", "-ano", "-p", "TCP").Output()
	if err != nil {
		return err
	}
	for _, line := range strings.Split(string(out), "\n") {
		f := strings.Fields(line)
		// listening sockets show a foreign address of 0.0.0.0:0 (the state name is translated on some systems)
		if len(f) >= 5 && f[1] == addr && f[2] == "0.0.0.0:0" {
			pid, e := strconv.Atoi(f[4])
			if e != nil || pid == os.Getpid() || pid == 0 {
				continue
			}
			return exec.Command("taskkill", "/PID", f[4], "/F").Run()
		}
	}
	return errors.New("couldn't find it")
}

func overlayAlpha() int {
	cfgMu.Lock()
	defer cfgMu.Unlock()
	if cfg.OvlAlpha >= 90 && cfg.OvlAlpha <= 255 {
		return cfg.OvlAlpha
	}
	return 238 // about 93% opaque
}

func setOverlayAlpha(a int) {
	ovMu.Lock()
	h := ovHwnd
	ovMu.Unlock()
	if alive(h) {
		procSetLayeredWindowAttrib.Call(h, 0, uintptr(a), lwaAlpha)
	}
}

// Puts the overlay back where it was last time.
func restoreOverlayRect(h uintptr) {
	cfgMu.Lock()
	x, y, w, ht := cfg.OvlX, cfg.OvlY, cfg.OvlW, cfg.OvlH
	cfgMu.Unlock()
	if w >= 200 && ht >= 150 {
		procSetWindowPos.Call(h, hwndTopmost, uintptr(x), uintptr(y), uintptr(w), uintptr(ht), swpNoActivate|swpShowWindow)
	}
}

var (
	trackOn       sync.Once
	hiddenByFight bool // the overlay was tucked away for a fight, not by you
)

func overlayOpen() bool {
	ovMu.Lock()
	h := ovHwnd
	ovMu.Unlock()
	return alive(h) || findOverlayWindow() != 0
}

var procUnregisterHotKey = user32.NewProc("UnregisterHotKey")

// hotkeysFree tries to take Ctrl+Shift+O and Ctrl+Shift+X for a moment, then lets them go.
func hotkeysFree() (o, x, checked bool) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	if r, _, _ := procRegisterHotKey.Call(0, 91, modControl|modShift|modNoRepeat, 'O'); r != 0 {
		o = true
		procUnregisterHotKey.Call(0, 91)
	}
	if r, _, _ := procRegisterHotKey.Call(0, 92, modControl|modShift|modNoRepeat, 'X'); r != 0 {
		x = true
		procUnregisterHotKey.Call(0, 92)
	}
	return o, x, true
}

// Hides the overlay when a fight starts and brings it back when it ends (unless you turned that off).
func overlayCombat(inFight bool) {
	cfgMu.Lock()
	keep := cfg.OvlKeepInFights || (cfg.CombatTips && inFight) // combat tips need it in fights
	cfgMu.Unlock()
	if keep {
		return
	}
	ovMu.Lock()
	h := ovHwnd
	ovMu.Unlock()
	if !alive(h) {
		return
	}
	vis, _, _ := procIsWindowVisible.Call(h)
	if inFight && vis != 0 {
		procShowWindow.Call(h, swHide)
		ovMu.Lock()
		hiddenByFight = true
		ovMu.Unlock()
	} else if !inFight {
		ovMu.Lock()
		was := hiddenByFight
		hiddenByFight = false
		ovMu.Unlock()
		if was {
			procShowWindow.Call(h, swShowNoActive)
			pinOverlay(h)
		}
	}
}

// Remembers where the overlay sits and how big it is.
func trackOverlay() {
	for {
		time.Sleep(1500 * time.Millisecond)
		ovMu.Lock()
		h := ovHwnd
		ovMu.Unlock()
		if !alive(h) {
			continue
		}
		if v, _, _ := procIsWindowVisible.Call(h); v == 0 {
			continue
		}
		if ic, _, _ := procIsIconic.Call(h); ic != 0 {
			continue
		}
		var rc rect
		if r, _, _ := procGetWindowRect.Call(h, uintptr(unsafe.Pointer(&rc))); r == 0 {
			continue
		}
		w, ht := rc.R-rc.L, rc.B-rc.T
		if w < 200 || ht < 150 || rc.L < -20000 {
			continue
		}
		cfgMu.Lock()
		if cfg.OvlX != rc.L || cfg.OvlY != rc.T || cfg.OvlW != w || cfg.OvlH != ht {
			cfg.OvlX, cfg.OvlY, cfg.OvlW, cfg.OvlH = rc.L, rc.T, w, ht
			_ = saveCfg()
		}
		cfgMu.Unlock()
	}
}

func pinOverlay(h uintptr) {
	trackOn.Do(func() { go trackOverlay() })
	ex, _, _ := procGetWindowLongW.Call(h, gwlExStyle)
	procSetWindowLongW.Call(h, gwlExStyle, ex|wsExLayered|wsExToolWindow)
	procSetLayeredWindowAttrib.Call(h, 0, uintptr(overlayAlpha()), lwaAlpha)
	procSetWindowPos.Call(h, hwndTopmost, 0, 0, 0, 0, swpNoMove|swpNoSize|swpNoActivate|swpShowWindow)
}

func alive(h uintptr) bool {
	if h == 0 {
		return false
	}
	r, _, _ := procIsWindow.Call(h)
	return r != 0
}

// Opens the overlay, or brings it back if it's already open.
func showOverlay() (string, bool) {
	hotkeyOn.Do(func() { go hotkeyLoop() })
	ovMu.Lock()
	h := ovHwnd
	ovMu.Unlock()
	if alive(h) {
		procShowWindow.Call(h, swShowNoActive)
		pinOverlay(h)
		return "The overlay is open. Ctrl+Shift+O hides or shows it.", true
	}
	if h := findOverlayWindow(); h != 0 {
		ovMu.Lock()
		ovHwnd = h
		ovMu.Unlock()
		pinOverlay(h)
		return "The overlay is open. Ctrl+Shift+O hides or shows it.", true
	}
	br := browserForOverlay()
	url := origin + "/overlay"
	if br == "" {
		openBrowser(url)
		return "Couldn't find Edge or Chrome, so the overlay opened as a normal browser tab (it can't stay on top).", false
	}
	prof := filepath.Join(os.Getenv("LocalAppData"), "SpireRunAdvisor", "overlay-profile")
	cmd := exec.Command(br, "--app="+url, "--window-size=400,680", "--window-position=24,90",
		"--user-data-dir="+prof, "--no-first-run", "--no-default-browser-check", "--disable-features=Translate")
	if err := cmd.Start(); err != nil {
		openBrowser(url)
		return "Couldn't start the overlay window: " + err.Error(), false
	}
	go func() {
		for i := 0; i < 60; i++ { // wait up to ~15s for the window to appear
			time.Sleep(250 * time.Millisecond)
			if h := findOverlayWindow(); h != 0 {
				ovMu.Lock()
				ovHwnd = h
				ovMu.Unlock()
				restoreOverlayRect(h)
				pinOverlay(h)
				return
			}
		}
	}()
	return "Opening the overlay. Set the game to Windowed or Borderless so it can sit on top. Ctrl+Shift+O hides or shows it.", true
}

type winMsg struct {
	hwnd    uintptr
	message uint32
	wParam  uintptr
	lParam  uintptr
	time    uint32
	ptX     int32
	ptY     int32
}

func hotkeyLoop() {
	runtime.LockOSThread()
	okO, _, _ := procRegisterHotKey.Call(0, 1, modControl|modShift|modNoRepeat, 'O')
	okX, _, _ := procRegisterHotKey.Call(0, 2, modControl|modShift|modNoRepeat, 'X')
	if okO == 0 {
		fmt.Println("Ctrl+Shift+O is taken by another program, so use the Open overlay button instead.")
	}
	if okX == 0 {
		fmt.Println("Ctrl+Shift+X is taken by another program, so use the Read screen button instead.")
	}
	if okO == 0 && okX == 0 {
		return
	}
	var m winMsg
	for {
		r, _, _ := procGetMessageW.Call(uintptr(unsafe.Pointer(&m)), 0, 0, 0)
		if int32(r) <= 0 {
			return
		}
		if m.message != wmHotkey {
			continue
		}
		if m.wParam == 2 {
			go func() { _, _ = takeShot() }()
			continue
		}
		ovMu.Lock()
		h := ovHwnd
		ovMu.Unlock()
		if !alive(h) {
			go showOverlay()
			continue
		}
		ovMu.Lock()
		hiddenByFight = false // you took over
		ovMu.Unlock()
		if v, _, _ := procIsWindowVisible.Call(h); v != 0 {
			procShowWindow.Call(h, swHide)
		} else {
			procShowWindow.Call(h, swShowNoActive)
			pinOverlay(h)
		}
	}
}

func startHotkey() { hotkeyOn.Do(func() { go hotkeyLoop() }) }
