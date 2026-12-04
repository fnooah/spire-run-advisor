package main

import (
	"image"
	"image/color"
	"testing"
)

func TestEnlargeAndMerge(t *testing.T) {
	src := image.NewRGBA(image.Rect(0, 0, 100, 50))
	for y := 0; y < 50; y++ {
		for x := 0; x < 100; x++ {
			v := uint8(80 + x)
			src.Set(x, y, color.RGBA{v, v, v, 255})
		}
	}
	e := enlarge(src, image.Rect(10, 10, 60, 40), 2)
	if e.Bounds().Dx() != 100 || e.Bounds().Dy() != 60 {
		t.Fatal(e.Bounds())
	}
	if e.Pix[0] > 10 || e.Pix[e.PixOffset(99, 0)] < 240 {
		t.Fatal("contrast not stretched", e.Pix[0], e.Pix[e.PixOffset(99, 0)])
	}
	full := []ocrLine{{Text: "Acrobatlcs", Box: [4]int{100, 100, 120, 20}}, {Text: "Skip", Box: [4]int{500, 500, 40, 20}}}
	zoom := []ocrLine{{Text: "Acrobatics", Box: [4]int{101, 99, 118, 21}}, {Text: "Acrobat", Box: [4]int{101, 99, 80, 21}}}
	m := mergeOCRLines(zoom, full)
	if len(m) != 2 || m[0].Text != "Acrobatics" || m[1].Text != "Skip" {
		t.Fatalf("%+v", m)
	}
}
