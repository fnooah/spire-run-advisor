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
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"time"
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

// How much the lower part of the screen (where your hand is) changed between two captures:
// the share of sample points that changed a lot. Cards being drawn or flying around change many.
func handMotion(a, b image.Image) float64 {
	ab, bb := a.Bounds(), b.Bounds()
	if ab != bb {
		return 1
	}
	moved, n := 0, 0
	for gy := 0; gy < 24; gy++ {
		y := ab.Min.Y + ab.Dy()*55/100 + gy*(ab.Dy()*44/100)/24
		for gx := 0; gx < 64; gx++ {
			x := ab.Min.X + ab.Dx()/40 + gx*(ab.Dx()*38/40)/64
			r1, g1, b1, _ := a.At(x, y).RGBA()
			r2, g2, b2, _ := b.At(x, y).RGBA()
			d := absDiff(r1, r2) + absDiff(g1, g2) + absDiff(b1, b2)
			if d > 3*40*257 {
				moved++
			}
			n++
		}
	}
	return float64(moved) / float64(n)
}

func absDiff(a, b uint32) uint32 {
	if a > b {
		return a - b
	}
	return b - a
}

// Waits for the screen to settle (cards drawn, rewards slid in) before capturing: grabs a frame
// every 300 ms until two in a row match, at most a few seconds.
func grabSettled(maxWait time.Duration) (image.Image, error) {
	prev, err := grab()
	if err != nil {
		return nil, err
	}
	deadline, calm := time.Now().Add(maxWait), 0
	for time.Now().Before(deadline) {
		time.Sleep(300 * time.Millisecond)
		cur, err := grab()
		if err != nil {
			return prev, nil
		}
		if handMotion(prev, cur) < 0.015 {
			calm++
			if calm >= 2 { // still for 0.6 s, not just a pause before the cards slide in
				return cur, nil
			}
		} else {
			calm = 0
		}
		prev = cur
	}
	return prev, nil
}

// Captures the screen and announces it to the advisor windows.
func takeShot() (int64, error) { return shoot(grab) }

// The same, once the screen has stopped moving (automatic reads: turns, rewards, chests, Neow).
// why: "reward", "treasure", "shop", "neow" or "turn", so the page can look again if it came too early.
func takeSettledShot(why string) (int64, error) {
	return shootWhy(func() (image.Image, error) { return grabSettled(5 * time.Second) }, why)
}

// GET /api/peek: a quick look at the screen for the page's own checks (is a new relic in the top
// bar?). Not announced, never read by Claude or the text reader.
func handlePeek(w http.ResponseWriter, r *http.Request) {
	img, err := grab()
	if err != nil {
		fail(w, 400, "capture_failed", err.Error())
		return
	}
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: 85}); err != nil {
		fail(w, 500, "capture_failed", err.Error())
		return
	}
	w.Header().Set("Content-Type", "image/jpeg")
	w.Header().Set("Cache-Control", "no-store")
	_, _ = w.Write(buf.Bytes())
}

func shoot(get func() (image.Image, error)) (int64, error) { return shootWhy(get, "") }

// The reason is set together with the new capture, so the page never sees one without the other.
func shootWhy(get func() (image.Image, error), why string) (int64, error) {
	img, err := get()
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
	lv.shotWhy = why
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

// Saved reads go to Documents\Spire Run Advisor\captures (easy to find, and kept when the app
// moves); ones saved next to the app by older versions are copied over the first time.
func capturesDir() string {
	exe, _ := os.Executable()
	old := filepath.Join(filepath.Dir(exe), "captures")
	home, err := os.UserHomeDir()
	if err != nil {
		return old
	}
	dir := filepath.Join(home, "Documents", "Spire Run Advisor", "captures")
	if es, err := os.ReadDir(old); err == nil && old != dir {
		_ = os.MkdirAll(dir, 0o755)
		for _, e := range es {
			if e.IsDir() {
				continue
			}
			if _, err := os.Stat(filepath.Join(dir, e.Name())); err == nil {
				continue
			}
			if b, err := os.ReadFile(filepath.Join(old, e.Name())); err == nil {
				_ = os.WriteFile(filepath.Join(dir, e.Name()), b, 0o644)
			}
		}
	}
	return dir
}

// POST /api/savecapture {"result": ...}: keeps the last capture and what the advisor made of it in
// a "captures" folder next to the app, so a read that went wrong can be looked at later.
func handleSaveCapture(w http.ResponseWriter, r *http.Request) {
	body, _ := io.ReadAll(io.LimitReader(r.Body, 8<<20))
	lv.Lock()
	shot, id := lv.shot, lv.shotID
	lv.Unlock()
	if shot == nil {
		fail(w, 404, "gone", "No capture to save yet")
		return
	}
	dir := capturesDir()
	if err := os.MkdirAll(dir, 0o755); err != nil {
		fail(w, 500, "upstream_error", "Couldn't make the captures folder: "+err.Error())
		return
	}
	name := time.Now().Format("2006-01-02_15-04-05") + "_" + strconv.FormatInt(id, 10)
	if err := os.WriteFile(filepath.Join(dir, name+".jpg"), shot, 0o644); err != nil {
		fail(w, 500, "upstream_error", err.Error())
		return
	}
	_ = os.WriteFile(filepath.Join(dir, name+".json"), body, 0o644)
	writeJSON(w, 200, map[string]any{"path": filepath.Join(dir, name+".jpg")})
}
