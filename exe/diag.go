package main

// Status: what the advisor can see right now, for the Status panel and --check.

import (
	"bytes"
	"encoding/base64"
	"fmt"
	"image"
	"image/jpeg"
	"net/http"
	"os"
	"runtime"
	"time"
)

type diagInfo struct {
	Version    string `json:"version"`
	OS         string `json:"os"`
	SaveRoot   string `json:"saveRoot"`
	SaveFound  bool   `json:"saveFound"`
	SavePath   string `json:"savePath"`
	SaveAgo    int64  `json:"saveAgoSec"`
	LogPath    string `json:"logPath"`
	LogFound   bool   `json:"logFound"`
	LogAgo     int64  `json:"logAgoSec"`
	Pending    int    `json:"pendingEvents"`
	Room       string `json:"room"`
	Fight      string `json:"fight"`
	Engine     string `json:"engine"`
	ClaudePath string `json:"claudePath"`
	Overlay    bool   `json:"overlayOpen"`
	Browser    string `json:"overlayBrowser"`
	Icons      int    `json:"iconsCached"`
	GameIcons  string `json:"gameIcons"`
}

func gatherDiag() diagInfo {
	d := diagInfo{Version: version, OS: runtime.GOOS, SaveRoot: saveRoot(), LogPath: logPath(), Browser: overlayBrowser(), Overlay: overlayOpen()}
	if p, mod, _ := findSave(); p != "" {
		d.SaveFound, d.SavePath, d.SaveAgo = true, p, int64(time.Since(mod).Seconds())
	}
	if st, err := os.Stat(d.LogPath); err == nil {
		d.LogFound, d.LogAgo = true, int64(time.Since(st.ModTime()).Seconds())
	}
	lv.Lock()
	d.Pending, d.Room, d.Fight = len(lv.pending), lv.room, lv.enc
	lv.Unlock()
	d.Engine, d.ClaudePath = currentEngine()
	d.Icons = iconCacheCount()
	gameIcons.Lock()
	switch gameIcons.state {
	case "ok":
		d.GameIcons = fmt.Sprintf("%d from the game's files", gameIcons.count)
	case "error":
		d.GameIcons = "not read: " + gameIcons.err
	default:
		d.GameIcons = gameIcons.state
	}
	gameIcons.Unlock()
	return d
}

func handleDiag(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, gatherDiag()) }

// POST /api/capturetest: grabs the screen and returns a small preview, without asking Claude to read it.
func handleCaptureTest(w http.ResponseWriter, r *http.Request) {
	img, err := grab()
	if err != nil {
		writeJSON(w, 200, map[string]any{"ok": false, "message": err.Error()})
		return
	}
	b := img.Bounds()
	blank := looksBlank(img)
	tw := 480
	th := b.Dy() * tw / max(1, b.Dx())
	small := image.NewRGBA(image.Rect(0, 0, tw, th))
	for y := 0; y < th; y++ { // nearest-neighbour is plenty for a preview
		for x := 0; x < tw; x++ {
			small.Set(x, y, img.At(b.Min.X+x*b.Dx()/tw, b.Min.Y+y*b.Dy()/th))
		}
	}
	var buf bytes.Buffer
	_ = jpeg.Encode(&buf, small, &jpeg.Options{Quality: 80})
	writeJSON(w, 200, map[string]any{"ok": !blank, "blank": blank, "w": b.Dx(), "h": b.Dy(),
		"preview": "data:image/jpeg;base64," + base64.StdEncoding.EncodeToString(buf.Bytes())})
}
