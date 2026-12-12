package main

import (
	"fmt"
	"os"
	"time"
)

// Closes the advisor a little after the game closes (unless you turned that off). It only counts once
// the game has been seen running, so opening the advisor before the game doesn't close it.
func watchGameExit() {
	seen, gone := false, 0
	for range time.Tick(5 * time.Second) {
		running, ok := gameRunning()
		if !ok { // can't tell on this system
			return
		}
		if running {
			seen, gone = true, 0
			continue
		}
		if !seen {
			continue
		}
		gone++
		cfgMu.Lock()
		stay := cfg.StayOpen
		cfgMu.Unlock()
		if gone >= 2 && !stay { // ~10 seconds without the game: it's closed, not restarting
			fmt.Println("Slay the Spire 2 closed, so the advisor is closing too.")
			closeStaleOverlay()
			os.Exit(0)
		}
	}
}
