//go:build windows

package main

// Free, offline screen reading with the text recognizer built into Windows 10 and 11
// (Windows.Media.Ocr). It's called straight through WinRT: no PowerShell, no extra programs.

import (
	"errors"
	"image"
	"runtime"
	"sync"
	"syscall"
	"time"
	"unsafe"
)

type winGUID struct {
	Data1        uint32
	Data2, Data3 uint16
	Data4        [8]byte
}

func guid(d1 uint32, d2, d3 uint16, d4 uint64) winGUID {
	g := winGUID{Data1: d1, Data2: d2, Data3: d3}
	for i := 0; i < 8; i++ {
		g.Data4[i] = byte(d4 >> (56 - 8*i))
	}
	return g
}

var (
	iidOcrEngineStatics      = guid(0x5bffa85a, 0x3384, 0x3540, 0x9940699120d428a8)
	iidSoftwareBitmapFactory = guid(0xc99feb69, 0x2d62, 0x4d47, 0xa6b34fdb6a07fdf8)
	iidCryptoBufferStatics   = guid(0x320b7e22, 0x3cb0, 0x4cdf, 0x86631d28910065eb)
	iidAsyncInfo             = guid(0x00000036, 0x0000, 0x0000, 0xc000000000000046)

	combase                  = syscall.NewLazyDLL("combase.dll")
	procRoInitialize         = combase.NewProc("RoInitialize")
	procRoGetActivationFact  = combase.NewProc("RoGetActivationFactory")
	procWindowsCreateString  = combase.NewProc("WindowsCreateString")
	procWindowsDeleteString  = combase.NewProc("WindowsDeleteString")
	procWindowsGetStringBuff = combase.NewProc("WindowsGetStringRawBuffer")
)

// calls method number idx of a COM/WinRT object (0-2 IUnknown, 3-5 IInspectable, then the interface's own)
func vcall(obj unsafe.Pointer, idx int, args ...uintptr) uintptr {
	vtbl := *(*unsafe.Pointer)(obj)
	fn := *(*uintptr)(unsafe.Add(vtbl, idx*int(unsafe.Sizeof(uintptr(0)))))
	r, _, _ := syscall.SyscallN(fn, append([]uintptr{uintptr(obj)}, args...)...)
	return r
}
func release(obj unsafe.Pointer) {
	if obj != nil {
		vcall(obj, 2)
	}
}

func hstring(s string) (uintptr, error) {
	u, err := syscall.UTF16FromString(s)
	if err != nil {
		return 0, err
	}
	var h uintptr
	if r, _, _ := procWindowsCreateString.Call(uintptr(unsafe.Pointer(&u[0])), uintptr(len(u)-1), uintptr(unsafe.Pointer(&h))); r != 0 {
		return 0, errors.New("WindowsCreateString failed")
	}
	return h, nil
}
func fromHstring(h uintptr) string {
	if h == 0 {
		return ""
	}
	var n uint32
	p, _, _ := procWindowsGetStringBuff.Call(h, uintptr(unsafe.Pointer(&n)))
	if p == 0 || n == 0 {
		return ""
	}
	ptr := *(*unsafe.Pointer)(unsafe.Pointer(&p)) // the buffer Windows owns; read it straight away
	return syscall.UTF16ToString(unsafe.Slice((*uint16)(ptr), n))
}

func factory(class string, iid *winGUID) (unsafe.Pointer, error) {
	h, err := hstring(class)
	if err != nil {
		return nil, err
	}
	defer procWindowsDeleteString.Call(h)
	var f unsafe.Pointer
	if r, _, _ := procRoGetActivationFact.Call(h, uintptr(unsafe.Pointer(iid)), uintptr(unsafe.Pointer(&f))); r != 0 || f == nil {
		return nil, errors.New("Windows text recognition isn't available on this PC")
	}
	return f, nil
}

// waits for a WinRT async operation and returns its result
func await(op unsafe.Pointer, timeout time.Duration) (unsafe.Pointer, error) {
	var info unsafe.Pointer
	if vcall(op, 0, uintptr(unsafe.Pointer(&iidAsyncInfo)), uintptr(unsafe.Pointer(&info))) != 0 || info == nil {
		return nil, errors.New("no async info")
	}
	defer release(info)
	end := time.Now().Add(timeout)
	for {
		var st int32
		vcall(info, 7, uintptr(unsafe.Pointer(&st))) // Status
		if st == 1 {                                 // Completed
			break
		}
		if st >= 2 {
			return nil, errors.New("text recognition failed")
		}
		if time.Now().After(end) {
			vcall(info, 9) // Cancel
			return nil, errors.New("text recognition took too long")
		}
		time.Sleep(15 * time.Millisecond)
	}
	var res unsafe.Pointer
	if vcall(op, 8, uintptr(unsafe.Pointer(&res))) != 0 || res == nil { // GetResults
		return nil, errors.New("no result")
	}
	return res, nil
}

var ocrMu sync.Mutex
var ocrState = struct {
	checked, ok bool
	err         string
}{}

func ocrAvailable() bool {
	ocrMu.Lock()
	done := ocrState.checked
	ocrMu.Unlock()
	if !done {
		_, err := runOCR(image.NewRGBA(image.Rect(0, 0, 64, 32)))
		ocrMu.Lock()
		ocrState.checked, ocrState.ok = true, err == nil
		if err != nil {
			ocrState.err = err.Error()
		}
		ocrMu.Unlock()
	}
	ocrMu.Lock()
	defer ocrMu.Unlock()
	return ocrState.ok
}

func runOCR(img image.Image) (*ocrOut, error) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	procRoInitialize.Call(1) // multithreaded; "already initialized" is fine

	eng, err := factory("Windows.Media.Ocr.OcrEngine", &iidOcrEngineStatics)
	if err != nil {
		return nil, err
	}
	defer release(eng)
	var maxDim uint32
	vcall(eng, 6, uintptr(unsafe.Pointer(&maxDim)))
	var engine unsafe.Pointer
	vcall(eng, 10, uintptr(unsafe.Pointer(&engine))) // TryCreateFromUserProfileLanguages
	if engine == nil {
		return nil, errors.New("Windows has no text recognition for your language. Add English under Settings, Time & language, Language")
	}
	defer release(engine)

	pix, w, h, scale := toBGRA(img, int(maxDim))
	cb, err := factory("Windows.Security.Cryptography.CryptographicBuffer", &iidCryptoBufferStatics)
	if err != nil {
		return nil, err
	}
	defer release(cb)
	var buf unsafe.Pointer
	vcall(cb, 9, uintptr(len(pix)), uintptr(unsafe.Pointer(&pix[0])), uintptr(unsafe.Pointer(&buf))) // CreateFromByteArray
	runtime.KeepAlive(pix)
	if buf == nil {
		return nil, errors.New("couldn't hand the picture to Windows")
	}
	defer release(buf)
	sbf, err := factory("Windows.Graphics.Imaging.SoftwareBitmap", &iidSoftwareBitmapFactory)
	if err != nil {
		return nil, err
	}
	defer release(sbf)
	var bmp unsafe.Pointer
	vcall(sbf, 6, 87, uintptr(w), uintptr(h), uintptr(unsafe.Pointer(&bmp))) // Create(Bgra8, w, h)
	if bmp == nil {
		return nil, errors.New("couldn't make the picture for Windows")
	}
	defer release(bmp)
	if vcall(bmp, 17, uintptr(buf)) != 0 { // CopyFromBuffer
		return nil, errors.New("couldn't copy the picture for Windows")
	}
	var op unsafe.Pointer
	if vcall(engine, 6, uintptr(bmp), uintptr(unsafe.Pointer(&op))) != 0 || op == nil { // RecognizeAsync
		return nil, errors.New("Windows couldn't start reading the picture")
	}
	defer release(op)
	res, err := await(op, 15*time.Second)
	if err != nil {
		return nil, err
	}
	defer release(res)

	out := &ocrOut{Width: img.Bounds().Dx(), Height: img.Bounds().Dy()}
	// The angle Windows thinks the text is tilted by. When it isn't 0 the word boxes come back in
	// the tilted frame, off by tens of pixels at the far side of the picture (seen on zoomed tiles
	// with the shop's diagonal stripes).
	var ang unsafe.Pointer
	vcall(res, 7, uintptr(unsafe.Pointer(&ang))) // TextAngle (IReference<double>, may be null)
	if ang != nil {
		var v float64
		vcall(ang, 6, uintptr(unsafe.Pointer(&v))) // Value
		release(ang)
		out.Angle = v
	}
	var lines unsafe.Pointer
	vcall(res, 6, uintptr(unsafe.Pointer(&lines))) // Lines
	if lines == nil {
		return out, nil
	}
	defer release(lines)
	var n uint32
	vcall(lines, 7, uintptr(unsafe.Pointer(&n))) // Size
	for i := uint32(0); i < n && i < 400; i++ {
		var line unsafe.Pointer
		vcall(lines, 6, uintptr(i), uintptr(unsafe.Pointer(&line))) // GetAt
		if line == nil {
			continue
		}
		var lt uintptr
		vcall(line, 7, uintptr(unsafe.Pointer(&lt))) // Text
		ol := ocrLine{Text: fromHstring(lt)}
		procWindowsDeleteString.Call(lt)
		var words unsafe.Pointer
		vcall(line, 6, uintptr(unsafe.Pointer(&words))) // Words
		if words != nil {
			var wn uint32
			vcall(words, 7, uintptr(unsafe.Pointer(&wn)))
			for j := uint32(0); j < wn && j < 200; j++ {
				var word unsafe.Pointer
				vcall(words, 6, uintptr(j), uintptr(unsafe.Pointer(&word)))
				if word == nil {
					continue
				}
				var r [4]float32
				vcall(word, 6, uintptr(unsafe.Pointer(&r))) // BoundingRect (x, y, width, height)
				var wt uintptr
				vcall(word, 7, uintptr(unsafe.Pointer(&wt)))
				ow := ocrWord{Text: fromHstring(wt), X: r[0] / scale, Y: r[1] / scale, W: r[2] / scale, H: r[3] / scale}
				procWindowsDeleteString.Call(wt)
				release(word)
				ol.Words = append(ol.Words, ow)
			}
			release(words)
		}
		release(line)
		ol.box()
		out.Lines = append(out.Lines, ol)
	}
	return out, nil
}
