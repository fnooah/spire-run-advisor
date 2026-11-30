//go:build windows

package main

import (
	"os/exec"
	"path/filepath"
	"syscall"
)

// Starts the new version in its own console, so closing this one doesn't take it along.
func startDetached(exe string) error {
	cmd := exec.Command(exe, "--updated")
	cmd.Dir = filepath.Dir(exe)
	cmd.SysProcAttr = &syscall.SysProcAttr{CreationFlags: 0x00000010} // CREATE_NEW_CONSOLE
	return cmd.Start()
}
