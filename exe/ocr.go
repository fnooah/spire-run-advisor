package main

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"net/http"
	"sort"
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
	Zoomed bool      `json:"zoomed,omitempty"`
	Angle  float64   `json:"angle,omitempty"`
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
		Zoom  bool   `json:"zoom"` // also read it again enlarged, in tiles (slower, more accurate)
		// "red": read the red channel only. Windows turns colour into grey by brightness, and the shop's
		// red prices (ones you can't afford) are about as bright as its teal background, so they vanish;
		// in the red channel they're bright on dark, like white text.
		Channel string `json:"channel"`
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
	if in.Channel == "red" {
		img = redChannel(img)
	}
	out, err := runOCR(img)
	if err != nil {
		fail(w, 500, "upstream_error", err.Error())
		return
	}
	if in.Zoom {
		zoomOCR(img, out)
	}
	writeJSON(w, 200, out)
}

// The zoom pass: the game's title font is easy to misread at screen size, and a full screen is
// already at Windows' size limit. So the screen is read again in overlapping tiles, each enlarged
// 2x with the contrast stretched, and those lines replace the full-size reading where they overlap.
func zoomOCR(img image.Image, out *ocrOut) {
	b := img.Bounds()
	W, H := b.Dx(), b.Dy()
	if W < 400 || H < 300 {
		return
	}
	cols, rows := 4, 3
	tw, th := W/cols, H/rows
	ox, oy := tw/3, th/4 // overlap, so a title cut by one tile is whole in the next
	var zoomed []ocrLine
	for r := 0; r < rows; r++ {
		for c := 0; c < cols; c++ {
			x0, y0 := b.Min.X+max(0, c*tw-ox), b.Min.Y+max(0, r*th-oy)
			x1, y1 := min(b.Max.X, b.Min.X+(c+1)*tw+ox), min(b.Max.Y, b.Min.Y+(r+1)*th+oy)
			tile := enlarge(img, image.Rect(x0, y0, x1, y1), 2)
			res, err := runOCR(tile)
			if err != nil {
				return
			}
			if res.Angle > 0.2 || res.Angle < -0.2 { // tilted reading: its boxes don't line up, so leave this tile out
				continue
			}
			for _, l := range res.Lines {
				for i := range l.Words {
					wd := &l.Words[i]
					wd.Box = [4]int{wd.Box[0]/2 + x0 - b.Min.X, wd.Box[1]/2 + y0 - b.Min.Y, wd.Box[2] / 2, wd.Box[3] / 2}
				}
				l.Box = [4]int{l.Box[0]/2 + x0 - b.Min.X, l.Box[1]/2 + y0 - b.Min.Y, l.Box[2] / 2, l.Box[3] / 2}
				zoomed = append(zoomed, l)
			}
		}
	}
	out.Lines = mergeOCRLines(zoomed, out.Lines)
	out.Zoomed = true
}

// Zoomed lines first (longest wins where two overlap, e.g. in the tile overlaps), then any
// full-size line that no zoomed line covers.
func mergeOCRLines(zoomed, full []ocrLine) []ocrLine {
	overlap := func(a, b [4]int) float64 {
		ix := min(a[0]+a[2], b[0]+b[2]) - max(a[0], b[0])
		iy := min(a[1]+a[3], b[1]+b[3]) - max(a[1], b[1])
		if ix <= 0 || iy <= 0 {
			return 0
		}
		small := min(a[2]*a[3], b[2]*b[3])
		if small <= 0 {
			return 0
		}
		return float64(ix*iy) / float64(small)
	}
	sort.SliceStable(zoomed, func(i, j int) bool { return len(zoomed[i].Text) > len(zoomed[j].Text) })
	var keep []ocrLine
	for _, l := range zoomed {
		dup := false
		for _, k := range keep {
			if overlap(l.Box, k.Box) > 0.6 {
				dup = true
				break
			}
		}
		if !dup {
			keep = append(keep, l)
		}
	}
	for _, l := range full {
		covered := false
		for _, k := range keep {
			if overlap(l.Box, k.Box) > 0.5 {
				covered = true
				break
			}
		}
		if !covered {
			keep = append(keep, l)
		}
	}
	sort.SliceStable(keep, func(i, j int) bool {
		if abs(keep[i].Box[1]-keep[j].Box[1]) > 8 {
			return keep[i].Box[1] < keep[j].Box[1]
		}
		return keep[i].Box[0] < keep[j].Box[0]
	})
	return keep
}

func abs(a int) int {
	if a < 0 {
		return -a
	}
	return a
}

// A piece of the picture, scaled up (bilinear) with its brightness range stretched to full.
func enlarge(img image.Image, r image.Rectangle, k int) *image.RGBA {
	w, h := r.Dx(), r.Dy()
	src := image.NewRGBA(image.Rect(0, 0, w, h))
	lo, hi := 255, 0
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			cr, cg, cb, _ := img.At(r.Min.X+x, r.Min.Y+y).RGBA()
			i := src.PixOffset(x, y)
			src.Pix[i], src.Pix[i+1], src.Pix[i+2], src.Pix[i+3] = byte(cr>>8), byte(cg>>8), byte(cb>>8), 255
			if (x+y)%7 == 0 {
				l := int((cr>>8)*3+(cg>>8)*6+(cb>>8)) / 10
				lo, hi = min(lo, l), max(hi, l)
			}
		}
	}
	scale := 1.0
	if hi-lo > 30 && hi-lo < 230 {
		scale = 255.0 / float64(hi-lo)
	} else {
		lo = 0
	}
	stretch := func(v float64) byte {
		v = (v - float64(lo)) * scale
		if v < 0 {
			return 0
		}
		if v > 255 {
			return 255
		}
		return byte(v)
	}
	out := image.NewRGBA(image.Rect(0, 0, w*k, h*k))
	for y := 0; y < h*k; y++ {
		fy := (float64(y)+0.5)/float64(k) - 0.5
		y0 := max(0, min(h-1, int(fy)))
		y1 := min(h-1, y0+1)
		dy := fy - float64(y0)
		if dy < 0 {
			dy = 0
		}
		for x := 0; x < w*k; x++ {
			fx := (float64(x)+0.5)/float64(k) - 0.5
			x0 := max(0, min(w-1, int(fx)))
			x1 := min(w-1, x0+1)
			dx := fx - float64(x0)
			if dx < 0 {
				dx = 0
			}
			o := out.PixOffset(x, y)
			for ch := 0; ch < 3; ch++ {
				a := float64(src.Pix[src.PixOffset(x0, y0)+ch])*(1-dx) + float64(src.Pix[src.PixOffset(x1, y0)+ch])*dx
				bb := float64(src.Pix[src.PixOffset(x0, y1)+ch])*(1-dx) + float64(src.Pix[src.PixOffset(x1, y1)+ch])*dx
				out.Pix[o+ch] = stretch(a*(1-dy) + bb*dy)
			}
			out.Pix[o+3] = 255
		}
	}
	return out
}

// The picture's red channel as a grey picture.
func redChannel(img image.Image) *image.RGBA {
	b := img.Bounds()
	out := image.NewRGBA(image.Rect(0, 0, b.Dx(), b.Dy()))
	for y := 0; y < b.Dy(); y++ {
		for x := 0; x < b.Dx(); x++ {
			r, _, _, _ := img.At(b.Min.X+x, b.Min.Y+y).RGBA()
			v := byte(r >> 8)
			i := out.PixOffset(x, y)
			out.Pix[i], out.Pix[i+1], out.Pix[i+2], out.Pix[i+3] = v, v, v, 255
		}
	}
	return out
}
