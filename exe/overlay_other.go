//go:build !windows

package main

import (
	"os"
	"os/exec"
	"strconv"
	"strings"
)

// Outside Windows the overlay is just a second browser window.
func showOverlay() (string, bool) {
	openBrowser(origin + "/overlay")
	return "Opened the overlay in your browser (staying on top only works on Windows).", false
}

func startHotkey() {}

func overlayBrowser() string { return "" }

func setOverlayAlpha(a int) {}

func overlayCombat(inFight bool) {}

func overlayOpen() bool { return false }

// hotkeysFree reports whether Ctrl+Shift+O and Ctrl+Shift+X could be registered (Windows only).
func hotkeysFree() (o, x, checked bool) { return false, false, false }

func hideWindow(cmd *exec.Cmd) {}

// The old copy's overlay is a plain browser tab here; it reloads itself.
func closeStaleOverlay() bool { return false }

func stopOldCopy() error {
	out, err := exec.Command("lsof", "-ti", "tcp:47823", "-sTCP:LISTEN").Output()
	if err != nil {
		return err
	}
	for _, f := range strings.Fields(string(out)) {
		if pid, e := strconv.Atoi(f); e == nil && pid != os.Getpid() {
			if p, e := os.FindProcess(pid); e == nil {
				_ = p.Kill()
			}
		}
	}
	return nil
}
