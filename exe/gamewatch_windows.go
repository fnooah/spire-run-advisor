//go:build windows

package main

import (
	"strings"
	"syscall"
	"unsafe"
)

// Is SlayTheSpire2.exe running? (a snapshot of the process list; nothing is opened or touched)
func gameRunning() (bool, bool) {
	snap, err := syscall.CreateToolhelp32Snapshot(syscall.TH32CS_SNAPPROCESS, 0)
	if err != nil {
		return false, false
	}
	defer syscall.CloseHandle(snap)
	var e syscall.ProcessEntry32
	e.Size = uint32(unsafe.Sizeof(e))
	if syscall.Process32First(snap, &e) != nil {
		return false, false
	}
	for {
		if strings.EqualFold(syscall.UTF16ToString(e.ExeFile[:]), "SlayTheSpire2.exe") {
			return true, true
		}
		if syscall.Process32Next(snap, &e) != nil {
			return false, true
		}
	}
}
