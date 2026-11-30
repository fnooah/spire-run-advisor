//go:build !windows

package main

import (
	"encoding/json"
	"errors"
	"image"
	"os"
)

func ocrAvailable() bool { return os.Getenv("ADVISOR_FAKE_OCR") != "" }

// Tests: ADVISOR_FAKE_OCR points at a JSON file of lines to return.
func runOCR(img image.Image) (*ocrOut, error) {
	p := os.Getenv("ADVISOR_FAKE_OCR")
	if p == "" {
		return nil, errors.New("Windows text recognition only works on Windows")
	}
	b, err := os.ReadFile(p)
	if err != nil {
		return nil, err
	}
	var o ocrOut
	if err := json.Unmarshal(b, &o); err != nil {
		return nil, err
	}
	o.Width, o.Height = img.Bounds().Dx(), img.Bounds().Dy()
	return &o, nil
}
