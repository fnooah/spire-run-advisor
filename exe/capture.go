package main

// "Read screen": the exe grabs the game screen (hotkey Ctrl+Shift+X or the
// Read screen button) and hands it to an advisor window, which reads it the
// same way as a pasted screenshot.

import (
	"bytes"
	"errors"
	"image"
	"image/jpeg"
	_ "image/png"
	"net/http"
	"os"
	"strconv"
)

func grab() (image.Image, error) {
	if p := os.Getenv("ADVISOR_FAKE_SHOT"); p != "" { // tests
		f, err := os.Open(p)
		if err != nil {
			return nil, err
		}
		defer f.Close()
		img, _, err := image.Decode(f)
		return img, err
	}
	return captureScreen()
}

// A capture that came out (almost) all black means the game hid itself from capture.
func looksBlank(img image.Image) bool {
	b := img.Bounds()
	lit, n := 0, 0
	for y := b.Min.Y; y < b.Max.Y; y += b.Dy()/40 + 1 {
		for x := b.Min.X; x < b.Max.X; x += b.Dx()/40 + 1 {
			r, g, bb, _ := img.At(x, y).RGBA()
			if r+g+bb > 3*0x0800 {
				lit++
			}
			n++
		}
	}
	return n > 0 && lit*50 < n
}

// Captures the screen and announces it to the advisor windows.
func takeShot() (int64, error) {
	img, err := grab()
	if err == nil && looksBlank(img) {
		err = errors.New("the capture came out black (the game may be in exclusive fullscreen). Switch the game to Borderless or Windowed, or use Win+Shift+S and paste")
	}
	var buf bytes.Buffer
	if err == nil {
		err = jpeg.Encode(&buf, img, &jpeg.Options{Quality: 92})
	}
	lv.Lock()
	defer lv.Unlock()
	if err != nil {
		lv.shotErr = "Couldn't read the screen: " + err.Error()
		lvBump()
		return 0, err
	}
	lv.shotID++
	lv.shot = buf.Bytes()
	lv.shotErr = ""
	lvBump()
	return lv.shotID, nil
}

func handleCapture(w http.ResponseWriter, r *http.Request) {
	id, err := takeShot()
	if err != nil {
		fail(w, 400, "capture_failed", "Couldn't read the screen: "+err.Error())
		return
	}
	writeJSON(w, 200, map[string]any{"id": id})
}

// GET /api/shot?id=N returns the capture; POST /api/shot?id=N claims it (only the first window to ask reads it).
func handleShot(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(r.URL.Query().Get("id"), 10, 64)
	lv.Lock()
	defer lv.Unlock()
	if id != lv.shotID || lv.shot == nil {
		fail(w, 404, "gone", "That capture is gone")
		return
	}
	if r.Method == "POST" {
		ok := lv.shotClaimed < id
		if ok {
			lv.shotClaimed = id
		}
		writeJSON(w, 200, map[string]any{"ok": ok})
		return
	}
	w.Header().Set("Content-Type", "image/jpeg")
	w.Header().Set("Cache-Control", "no-store")
	_, _ = w.Write(lv.shot)
}
