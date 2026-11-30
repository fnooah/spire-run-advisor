//go:build !windows

package main

import (
	"errors"
	"image"
)

func captureScreen() (image.Image, error) {
	return nil, errors.New("reading the screen directly works on Windows only; paste a screenshot instead")
}
