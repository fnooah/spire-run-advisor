package main

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"net/http"
)

type ocrWord struct {
	Text       string  `json:"text"`
	X, Y, W, H float32 `json:"-"`
	Box        [4]int  `json:"box"` // x, y, w, h in pixels
}
type ocrLine struct {
	Text  string    `json:"text"`
	Words []ocrWord `json:"words"`
	Box   [4]int    `json:"box"`
}
type ocrOut struct {
	Width  int       `json:"width"`
	Height int       `json:"height"`
	Lines  []ocrLine `json:"lines"`
}

func (l *ocrLine) box() {
	if len(l.Words) == 0 {
		return
	}
	x0, y0, x1, y1 := l.Words[0].X, l.Words[0].Y, l.Words[0].X+l.Words[0].W, l.Words[0].Y+l.Words[0].H
	for i := range l.Words {
		w := &l.Words[i]
		w.Box = [4]int{int(w.X), int(w.Y), int(w.W), int(w.H)}
		x0, y0 = min(x0, w.X), min(y0, w.Y)
		x1, y1 = max(x1, w.X+w.W), max(y1, w.Y+w.H)
	}
	l.Box = [4]int{int(x0), int(y0), int(x1 - x0), int(y1 - y0)}
}

// Pixels as Windows wants them (blue, green, red, alpha), shrunk to fit its size limit.
func toBGRA(img image.Image, maxDim int) ([]byte, int, int, float32) {
	b := img.Bounds()
	w, h := b.Dx(), b.Dy()
	scale := float32(1)
	if maxDim > 0 && (w > maxDim || h > maxDim) {
		scale = float32(maxDim) / float32(max(w, h))
	}
	nw, nh := max(1, int(float32(w)*scale)), max(1, int(float32(h)*scale))
	out := make([]byte, nw*nh*4)
	for y := 0; y < nh; y++ {
		sy := b.Min.Y + int(float32(y)/scale)
		for x := 0; x < nw; x++ {
			r, g, bl, _ := img.At(b.Min.X+int(float32(x)/scale), sy).RGBA()
			i := (y*nw + x) * 4
			out[i], out[i+1], out[i+2], out[i+3] = byte(bl>>8), byte(g>>8), byte(r>>8), 255
		}
	}
	return out, nw, nh, scale
}

// POST /api/ocr {"image": base64 PNG or JPEG}: the text Windows finds, with positions.
func handleOCR(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Image string `json:"image"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 40<<20)).Decode(&in); err != nil {
		fail(w, 400, "invalid_request", "Bad request")
		return
	}
	raw, err := base64.StdEncoding.DecodeString(in.Image)
	if err != nil {
		fail(w, 400, "invalid_request", "That picture didn't come through.")
		return
	}
	img, _, err := image.Decode(bytes.NewReader(raw))
	if err != nil {
		fail(w, 400, "invalid_request", "Couldn't open that picture.")
		return
	}
	out, err := runOCR(img)
	if err != nil {
		fail(w, 500, "upstream_error", err.Error())
		return
	}
	writeJSON(w, 200, out)
}
