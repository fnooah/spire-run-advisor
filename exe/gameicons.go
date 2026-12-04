package main

// Icons straight from the game's own files: the advisor reads the relic and potion sprite
// sheets out of SlayTheSpire2.pck on this PC, cuts out each icon, and keeps them in the
// cache folder. They're exactly what the game draws, so recognition compares like with like.
// Nothing is uploaded or shipped; it's redone when the game updates.

import (
	"bufio"
	"bytes"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	"image/draw"
	"image/png"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"spireadvisor/third_party/ximage/webp"
)

type pckEntry struct{ off, size int64 }

type pckFile struct {
	f     *os.File
	base  int64
	files map[string]pckEntry
}

func openPck(path string) (*pckFile, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	h := make([]byte, 40)
	if _, err := io.ReadFull(f, h); err != nil || string(h[:4]) != "GDPC" {
		f.Close()
		return nil, errors.New("not a Godot pack")
	}
	le := binary.LittleEndian
	format, flags := le.Uint32(h[4:]), le.Uint32(h[20:])
	if flags&1 != 0 {
		f.Close()
		return nil, errors.New("the game's files are encrypted")
	}
	base := int64(le.Uint64(h[24:]))
	dir := int64(32 + 16*4)
	if format >= 3 {
		dir = int64(le.Uint64(h[32:]))
	}
	if _, err := f.Seek(dir, io.SeekStart); err != nil {
		f.Close()
		return nil, err
	}
	r := bufio.NewReaderSize(f, 1<<16)
	var n uint32
	binary.Read(r, le, &n)
	p := &pckFile{f: f, base: base, files: make(map[string]pckEntry, n)}
	for i := uint32(0); i < n && i < 200000; i++ {
		var l uint32
		if binary.Read(r, le, &l) != nil || l > 4096 {
			break
		}
		name := make([]byte, l)
		io.ReadFull(r, name)
		var off, size uint64
		binary.Read(r, le, &off)
		binary.Read(r, le, &size)
		io.CopyN(io.Discard, r, 16) // md5
		if format >= 2 {
			var fl uint32
			binary.Read(r, le, &fl)
		}
		p.files[strings.TrimRight(string(name), "\x00")] = pckEntry{int64(off), int64(size)}
	}
	return p, nil
}

func (p *pckFile) read(name string) ([]byte, error) {
	e, ok := p.files[name]
	if !ok {
		return nil, os.ErrNotExist
	}
	b := make([]byte, e.size)
	_, err := p.f.ReadAt(b, p.base+e.off)
	return b, err
}

// a Godot .ctex texture: lossless WebP/PNG, or BC7 (graphics-card) blocks
func decodeCtex(b []byte) (image.Image, error) {
	if len(b) < 56 || string(b[:4]) != "GST2" {
		return nil, errors.New("not a texture")
	}
	le := binary.LittleEndian
	dataFormat := le.Uint32(b[36:])
	w, h := int(le.Uint16(b[40:])), int(le.Uint16(b[42:]))
	format := le.Uint32(b[48:])
	switch dataFormat {
	case 1, 2: // PNG or WebP: size, then the file
		n := int(le.Uint32(b[52:]))
		if 56+n > len(b) {
			return nil, errors.New("short texture")
		}
		if dataFormat == 2 {
			return webp.Decode(bytes.NewReader(b[56 : 56+n]))
		}
		return png.Decode(bytes.NewReader(b[56 : 56+n]))
	case 0:
		if format != 22 { // BPTC_RGBA
			return nil, fmt.Errorf("texture format %d isn't supported", format)
		}
		bw, bh := (w+3)/4, (h+3)/4
		if 52+bw*bh*16 > len(b) {
			return nil, errors.New("short texture")
		}
		img := image.NewNRGBA(image.Rect(0, 0, w, h))
		var px [64]byte
		data := b[52:]
		for by := 0; by < bh; by++ {
			for bx := 0; bx < bw; bx++ {
				bc7Block(data[(by*bw+bx)*16:], &px)
				for y := 0; y < 4; y++ {
					yy := by*4 + y
					if yy >= h {
						break
					}
					for x := 0; x < 4; x++ {
						xx := bx*4 + x
						if xx >= w {
							break
						}
						o := img.PixOffset(xx, yy)
						copy(img.Pix[o:o+4], px[(y*4+x)*4:(y*4+x)*4+4])
					}
				}
			}
		}
		return img, nil
	}
	return nil, fmt.Errorf("texture data format %d isn't supported", dataFormat)
}

var (
	reImportPath = regexp.MustCompile(`(?m)^path(?:\.bptc|\.s3tc)?="res://([^"]+)"`)
	reRegion     = regexp.MustCompile(`region = Rect2\(([^)]*)\)`)
	reSprite     = regexp.MustCompile(`^images/atlases/(relic|potion)_atlas\.sprites/([a-z0-9_]+)\.tres$`)
)

// the picture behind res://images/atlases/<name>.png
func (p *pckFile) atlas(name string) (image.Image, error) {
	imp, err := p.read("images/atlases/" + name + ".png.import")
	if err != nil {
		return nil, err
	}
	m := reImportPath.FindSubmatch(imp)
	if m == nil {
		return nil, errors.New("no texture path for " + name)
	}
	b, err := p.read(string(m[1]))
	if err != nil {
		return nil, err
	}
	return decodeCtex(b)
}

// names the advisor uses that the game files spell differently
var gameIconAlias = map[string]string{"yummy_cookie": "yummy_cookie_ironclad"}

// true once the game's icons are on disk; starts the one-time extraction if needed
func gameIconsReady() bool {
	gameIcons.Lock()
	st := gameIcons.state
	gameIcons.Unlock()
	switch st {
	case "ok":
		return true
	case "":
		go extractGameIcons()
	case "error":
		// try again later (e.g. the game folder wasn't known yet)
		gameIcons.Lock()
		if time.Since(gameIcons.at) > 5*time.Minute {
			gameIcons.state = ""
		}
		gameIcons.Unlock()
	}
	return false
}

func gameIconDir() string { return filepath.Join(iconDir(), "game") }

var gameIcons = struct {
	sync.Mutex
	state string // "", "working", "ok", "error"
	err   string
	count int
	at    time.Time
}{}

// Pulls every relic and potion icon out of the game once per game version.
func extractGameIcons() {
	gameIcons.Lock()
	if gameIcons.state == "working" {
		gameIcons.Unlock()
		return
	}
	gameIcons.state = "working"
	gameIcons.Unlock()
	n, err := doExtractGameIcons()
	gameIcons.Lock()
	defer gameIcons.Unlock()
	if err != nil {
		gameIcons.state, gameIcons.err, gameIcons.at = "error", err.Error(), time.Now()
		return
	}
	gameIcons.state, gameIcons.count = "ok", n
}

func doExtractGameIcons() (int, error) {
	dir := gameDir()
	if dir == "" {
		dir = filepath.Join(os.Getenv("ProgramFiles(x86)"), "Steam", "steamapps", "common", "Slay the Spire 2")
	}
	pckPath := filepath.Join(dir, "SlayTheSpire2.pck")
	st, err := os.Stat(pckPath)
	if err != nil {
		return 0, errors.New("game folder not found yet (start the game once)")
	}
	stamp := strconv.FormatInt(st.Size(), 10) + "-" + strconv.FormatInt(st.ModTime().Unix(), 10)
	out := gameIconDir()
	_, textErr := os.Stat(filepath.Join(out, "text.json"))
	stamp += "-t2" // text.json now includes events
	if b, err := os.ReadFile(filepath.Join(out, "stamp")); err == nil && string(b) == stamp && textErr == nil {
		es, _ := os.ReadDir(filepath.Join(out, "relics"))
		ps, _ := os.ReadDir(filepath.Join(out, "potions"))
		return len(es) + len(ps), nil // already done for this game version
	}
	p, err := openPck(pckPath)
	if err != nil {
		return 0, err
	}
	defer p.f.Close()
	// names and text of every relic, potion and card, in English
	if err := writeGameText(p, filepath.Join(out, "text.json")); err != nil {
		return 0, fmt.Errorf("couldn't read the game's text: %v", err)
	}
	sheets := map[string]image.Image{}
	n := 0
	for name := range p.files {
		m := reSprite.FindStringSubmatch(name)
		if m == nil {
			continue
		}
		kind, slug := m[1], m[2]
		sheet, ok := sheets[kind]
		if !ok {
			if sheet, err = p.atlas(kind + "_atlas"); err != nil {
				return n, fmt.Errorf("couldn't read the %s icons: %v", kind, err)
			}
			sheets[kind] = sheet
		}
		t, err := p.read(name)
		if err != nil {
			continue
		}
		r := reRegion.FindSubmatch(t)
		if r == nil {
			continue
		}
		var v [4]float64
		for i, s := range strings.Split(string(r[1]), ",") {
			if i < 4 {
				v[i], _ = strconv.ParseFloat(strings.TrimSpace(s), 64)
			}
		}
		rect := image.Rect(int(v[0]), int(v[1]), int(v[0]+v[2]), int(v[1]+v[3])).Intersect(sheet.Bounds())
		if rect.Empty() {
			continue
		}
		icon := image.NewNRGBA(image.Rect(0, 0, rect.Dx(), rect.Dy()))
		draw.Draw(icon, icon.Bounds(), sheet, rect.Min, draw.Src)
		var buf bytes.Buffer
		if png.Encode(&buf, icon) != nil {
			continue
		}
		path := filepath.Join(out, kind+"s", slug+".png")
		_ = os.MkdirAll(filepath.Dir(path), 0o755)
		if os.WriteFile(path, buf.Bytes(), 0o644) == nil {
			n++
		}
	}
	if n == 0 {
		return 0, errors.New("no icons found in the game's files")
	}
	_ = os.WriteFile(filepath.Join(out, "stamp"), []byte(stamp), 0o644)
	return n, nil
}

// localization/eng/<kind>.json holds "ID.title" and "ID.description" pairs.
func writeGameText(p *pckFile, path string) error {
	out := map[string]map[string]map[string]string{}
	for _, kind := range []string{"relics", "potions", "cards"} {
		b, err := p.read("localization/eng/" + kind + ".json")
		if err != nil {
			return err
		}
		var kv map[string]string
		if err := json.Unmarshal(b, &kv); err != nil {
			return err
		}
		m := map[string]map[string]string{}
		for k, v := range kv {
			if id, ok := strings.CutSuffix(k, ".title"); ok {
				m[id] = map[string]string{"t": v, "d": kv[id+".description"]}
			}
		}
		out[kind] = m
	}
	// events: the title and the first page's options ("ID.pages.INITIAL.options.X.title/description")
	if b, err := p.read("localization/eng/events.json"); err == nil {
		var kv map[string]string
		if json.Unmarshal(b, &kv) == nil {
			ev := map[string]map[string]string{}
			for k, v := range kv {
				parts := strings.Split(k, ".")
				if len(parts) == 2 && parts[1] == "title" {
					if ev[parts[0]] == nil {
						ev[parts[0]] = map[string]string{}
					}
					ev[parts[0]]["t"] = v
				} else if len(parts) == 6 && parts[1] == "pages" && parts[2] == "INITIAL" && parts[3] == "options" {
					if ev[parts[0]] == nil {
						ev[parts[0]] = map[string]string{}
					}
					ev[parts[0]]["o."+parts[4]+"."+parts[5]] = v
				}
			}
			out["events"] = ev
		}
	}
	b, _ := json.Marshal(out)
	_ = os.MkdirAll(filepath.Dir(path), 0o755)
	return os.WriteFile(path, b, 0o644)
}

// GET /api/gametext: the game's own names and descriptions (once read from its files)
func handleGameText(w http.ResponseWriter, r *http.Request) {
	gameIconsReady()
	b, err := os.ReadFile(filepath.Join(gameIconDir(), "text.json"))
	if err != nil {
		fail(w, 404, "not_ready", "The game's files haven't been read yet")
		return
	}
	w.Header().Set("Content-Type", "application/json")
	_, _ = w.Write(b)
}
