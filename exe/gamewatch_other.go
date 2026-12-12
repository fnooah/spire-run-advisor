//go:build !windows

package main

func gameRunning() (bool, bool) { return false, false }
