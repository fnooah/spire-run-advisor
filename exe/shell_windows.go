//go:build windows

package main

import (
	"syscall"
	"unsafe"
)

var procShellExecute = syscall.NewLazyDLL("shell32.dll").NewProc("ShellExecuteW")

func openURLWindows(url string) {
	verb, _ := syscall.UTF16PtrFromString("open")
	u, _ := syscall.UTF16PtrFromString(url)
	procShellExecute.Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(u)), 0, 0, 1) // SW_SHOWNORMAL
}

func openFolder(path string) {
	verb, _ := syscall.UTF16PtrFromString("open")
	u, _ := syscall.UTF16PtrFromString(path)
	procShellExecute.Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(u)), 0, 0, 1)
}
