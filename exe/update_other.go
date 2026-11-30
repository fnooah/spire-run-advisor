//go:build !windows

package main

import (
	"os/exec"
	"path/filepath"
)

func startDetached(exe string) error {
	cmd := exec.Command(exe, "--updated")
	cmd.Dir = filepath.Dir(exe)
	return cmd.Start()
}

func retargetShortcuts(oldExe, newExe string) {}
