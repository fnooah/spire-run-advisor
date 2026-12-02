//go:build windows

package main

// Screen capture for "Read screen": grabs the game's window area (or the main
// screen) with GDI. The overlay is a layered window, and a plain BitBlt leaves
// layered windows out, so the overlay never covers what Claude reads.

import (
	"errors"
	"image"
	"syscall"
	"unsafe"
)

var (
	gdi32                      = syscall.NewLazyDLL("gdi32.dll")
	procGetDC                  = user32.NewProc("GetDC")
	procReleaseDC              = user32.NewProc("ReleaseDC")
	procFindWindowW            = user32.NewProc("FindWindowW")
	procGetClientRect          = user32.NewProc("GetClientRect")
	procClientToScreen         = user32.NewProc("ClientToScreen")
	procIsIconic               = user32.NewProc("IsIconic")
	procGetSystemMetrics       = user32.NewProc("GetSystemMetrics")
	procSetProcessDPIAware     = user32.NewProc("SetProcessDPIAware")
	procCreateCompatibleDC     = gdi32.NewProc("CreateCompatibleDC")
	procCreateCompatibleBitmap = gdi32.NewProc("CreateCompatibleBitmap")
	procSelectObject           = gdi32.NewProc("SelectObject")
	procBitBlt                 = gdi32.NewProc("BitBlt")
	procGetDIBits              = gdi32.NewProc("GetDIBits")
	procDeleteObject           = gdi32.NewProc("DeleteObject")
	procDeleteDC               = gdi32.NewProc("DeleteDC")
)

// Real pixels everywhere (screen capture and overlay placement), even with display scaling.
func init() { procSetProcessDPIAware.Call() }

type rect struct{ L, T, R, B int32 }
type point struct{ X, Y int32 }

type bitmapInfoHeader struct {
	Size          uint32
	Width         int32
	Height        int32
	Planes        uint16
	BitCount      uint16
	Compression   uint32
	SizeImage     uint32
	XPelsPerMeter int32
	YPelsPerMeter int32
	ClrUsed       uint32
	ClrImportant  uint32
}

func gameRect() (x, y, w, h int32) {
	title, _ := syscall.UTF16PtrFromString("Slay the Spire 2")
	if hw, _, _ := procFindWindowW.Call(0, uintptr(unsafe.Pointer(title))); hw != 0 {
		if ic, _, _ := procIsIconic.Call(hw); ic == 0 {
			var rc rect
			procGetClientRect.Call(hw, uintptr(unsafe.Pointer(&rc)))
			pt := point{0, 0}
			procClientToScreen.Call(hw, uintptr(unsafe.Pointer(&pt)))
			if rc.R-rc.L > 200 && rc.B-rc.T > 200 {
				return pt.X, pt.Y, rc.R - rc.L, rc.B - rc.T
			}
		}
	}
	cw, _, _ := procGetSystemMetrics.Call(0) // SM_CXSCREEN
	ch, _, _ := procGetSystemMetrics.Call(1) // SM_CYSCREEN
	return 0, 0, int32(cw), int32(ch)
}

func captureScreen() (image.Image, error) {
	x, y, w, h := gameRect()
	if w <= 0 || h <= 0 {
		return nil, errors.New("no screen to capture")
	}
	screen, _, _ := procGetDC.Call(0)
	if screen == 0 {
		return nil, errors.New("couldn't open the screen")
	}
	defer procReleaseDC.Call(0, screen)
	mem, _, _ := procCreateCompatibleDC.Call(screen)
	if mem == 0 {
		return nil, errors.New("couldn't make a drawing surface")
	}
	defer procDeleteDC.Call(mem)
	bmp, _, _ := procCreateCompatibleBitmap.Call(screen, uintptr(w), uintptr(h))
	if bmp == 0 {
		return nil, errors.New("couldn't make a bitmap")
	}
	defer procDeleteObject.Call(bmp)
	old, _, _ := procSelectObject.Call(mem, bmp)
	r, _, _ := procBitBlt.Call(mem, 0, 0, uintptr(w), uintptr(h), screen, uintptr(x), uintptr(y), 0x00CC0020) // SRCCOPY
	procSelectObject.Call(mem, old)                                                                           // GetDIBits wants the bitmap out of the DC
	if r == 0 {
		return nil, errors.New("couldn't copy the screen")
	}
	bi := bitmapInfoHeader{Size: uint32(unsafe.Sizeof(bitmapInfoHeader{})), Width: w, Height: -h, Planes: 1, BitCount: 32}
	buf := make([]byte, int(w)*int(h)*4)
	if r, _, _ := procGetDIBits.Call(screen, bmp, 0, uintptr(h), uintptr(unsafe.Pointer(&buf[0])), uintptr(unsafe.Pointer(&bi)), 0); r == 0 {
		return nil, errors.New("couldn't read the pixels")
	}
	img := image.NewRGBA(image.Rect(0, 0, int(w), int(h)))
	for i := 0; i < len(buf); i += 4 { // BGRA -> RGBA
		img.Pix[i], img.Pix[i+1], img.Pix[i+2], img.Pix[i+3] = buf[i+2], buf[i+1], buf[i], 255
	}
	maskOverlay(img, x, y)
	return img, nil
}

// The overlay sits on top of the game, so it's in every capture: its own text ("518 Gold",
// "32/102 HP", card names in its advice) would be read as if it were the game. Paint it out.
func maskOverlay(img *image.RGBA, ox, oy int32) {
	ovMu.Lock()
	h := ovHwnd
	ovMu.Unlock()
	if !alive(h) {
		h = findOverlayWindow()
	}
	if h == 0 {
		return
	}
	if ic, _, _ := procIsIconic.Call(h); ic != 0 {
		return
	}
	var rc rect
	if r, _, _ := procGetWindowRect.Call(h, uintptr(unsafe.Pointer(&rc))); r == 0 {
		return
	}
	area := image.Rect(int(rc.L-ox), int(rc.T-oy), int(rc.R-ox), int(rc.B-oy)).Intersect(img.Bounds())
	for y := area.Min.Y; y < area.Max.Y; y++ {
		row := img.Pix[img.PixOffset(area.Min.X, y):img.PixOffset(area.Max.X, y)]
		for i := 0; i < len(row); i += 4 {
			row[i], row[i+1], row[i+2] = 12, 12, 14
		}
	}
}
