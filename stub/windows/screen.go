package main

import (
	"bytes"
	"encoding/base64"
	"errors"
	"image"
	"image/jpeg"
	"runtime"
	"syscall"
	"time"
	"unsafe"
)

var (
	user32   = syscall.NewLazyDLL("user32.dll")
	gdi32    = syscall.NewLazyDLL("gdi32.dll")
	procGetDC                 = user32.NewProc("GetDC")
	procReleaseDC             = user32.NewProc("ReleaseDC")
	procGetSystemMetrics      = user32.NewProc("GetSystemMetrics")
	procCreateCompatibleDC    = gdi32.NewProc("CreateCompatibleDC")
	procCreateDIBSection      = gdi32.NewProc("CreateDIBSection")
	procSelectObject          = gdi32.NewProc("SelectObject")
	procBitBlt                = gdi32.NewProc("BitBlt")
	procDeleteObject          = gdi32.NewProc("DeleteObject")
	procDeleteDC              = gdi32.NewProc("DeleteDC")
)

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

type bitmapInfo struct {
	Header bitmapInfoHeader
	Colors [1]uint32
}

func (a *Agent) startScreen(fps int) {
	a.screenMu.Lock()
	a.fps = fps
	if a.stream {
		a.screenMu.Unlock()
		return
	}
	a.stream = true
	a.screenMu.Unlock()
	go a.screenLoop()
}

func (a *Agent) stopScreen() {
	a.screenMu.Lock()
	a.stream = false
	a.screenMu.Unlock()
	a.event("screen.stopped", map[string]interface{}{})
}

func (a *Agent) screenLoop() {
	for {
		a.screenMu.Lock()
		streaming := a.stream
		fps := a.fps
		a.screenMu.Unlock()
		if !streaming {
			return
		}
		started := time.Now()
		frame, err := captureScreen(58)
		if err != nil {
			a.event("screen.error", map[string]interface{}{"error": err.Error()})
			time.Sleep(time.Second)
			continue
		}
		a.event("screen.frame", map[string]interface{}{
			"mime": "image/jpeg",
			"data": base64.StdEncoding.EncodeToString(frame),
		})
		elapsed := time.Since(started)
		delay := time.Second/time.Duration(fps) - elapsed
		if delay > 0 {
			time.Sleep(delay)
		}
	}
}

func captureScreen(quality int) ([]byte, error) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()

	width := int(getMetric(0))
	height := int(getMetric(1))
	if width <= 0 || height <= 0 {
		return nil, errors.New("no display metrics")
	}

	screenDC, _, _ := procGetDC.Call(0)
	if screenDC == 0 {
		return nil, errors.New("GetDC failed")
	}
	defer procReleaseDC.Call(0, screenDC)

	memDC, _, _ := procCreateCompatibleDC.Call(screenDC)
	if memDC == 0 {
		return nil, errors.New("CreateCompatibleDC failed")
	}
	defer procDeleteDC.Call(memDC)

	bmi := bitmapInfo{
		Header: bitmapInfoHeader{
			Size:        uint32(unsafe.Sizeof(bitmapInfoHeader{})),
			Width:       int32(width),
			Height:      int32(-height),
			Planes:      1,
			BitCount:    32,
			Compression: 0,
			SizeImage:   uint32(width * height * 4),
		},
	}
	var bits unsafe.Pointer
	dib, _, _ := procCreateDIBSection.Call(
		memDC,
		uintptr(unsafe.Pointer(&bmi)),
		0,
		uintptr(unsafe.Pointer(&bits)),
		0,
		0,
	)
	if dib == 0 || bits == nil {
		return nil, errors.New("CreateDIBSection failed")
	}
	defer procDeleteObject.Call(dib)

	old, _, _ := procSelectObject.Call(memDC, dib)
	const srccopy = 0x00CC0020
	ret, _, _ := procBitBlt.Call(
		memDC, 0, 0, uintptr(width), uintptr(height), screenDC, 0, 0, srccopy,
	)
	procSelectObject.Call(memDC, old)
	if ret == 0 {
		return nil, errors.New("BitBlt failed")
	}

	raw := unsafe.Slice((*byte)(bits), width*height*4)
	img := image.NewRGBA(image.Rect(0, 0, width, height))
	for i := 0; i < len(raw); i += 4 {
		img.Pix[i] = raw[i+2]
		img.Pix[i+1] = raw[i+1]
		img.Pix[i+2] = raw[i]
		img.Pix[i+3] = 255
	}

	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: quality}); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func getMetric(index int) int32 {
	r, _, _ := procGetSystemMetrics.Call(uintptr(index))
	return int32(r)
}
