package domain

import (
	"bytes"
	"encoding/binary"
	"hash/crc32"
	"image"
	"image/gif"
	"image/jpeg"
	"image/png"
	"testing"
)

func TestStudentMediaValidation(t *testing.T) {
	var pngData, jpegData, gifData bytes.Buffer
	img := image.NewRGBA(image.Rect(0, 0, 2, 2))
	for _, err := range []error{png.Encode(&pngData, img), jpeg.Encode(&jpegData, img, nil), gif.Encode(&gifData, img, nil)} {
		if err != nil {
			t.Fatal(err)
		}
	}
	oversizedPixels := bytes.Clone(pngData.Bytes())
	binary.BigEndian.PutUint32(oversizedPixels[16:20], StudentMediaMaxPixels+1)
	binary.BigEndian.PutUint32(oversizedPixels[20:24], 1)
	binary.BigEndian.PutUint32(oversizedPixels[29:33], crc32.ChecksumIEEE(oversizedPixels[12:29]))
	maxBytes := make([]byte, StudentMediaMaxBytes)
	copy(maxBytes, pngData.Bytes())
	for _, tc := range []struct {
		name  string
		media *StudentMedia
		valid bool
	}{
		{"png", &StudentMedia{Data: pngData.Bytes(), ContentType: "image/png"}, true},
		{"jpeg", &StudentMedia{Data: jpegData.Bytes(), ContentType: "image/jpeg"}, true},
		{"gif", &StudentMedia{Data: gifData.Bytes(), ContentType: "image/gif"}, true},
		{"byte limit inclusive", &StudentMedia{Data: maxBytes, ContentType: "image/png"}, true},
		{"nil", nil, false},
		{"empty", &StudentMedia{ContentType: "image/png"}, false},
		{"too many bytes", &StudentMedia{Data: make([]byte, StudentMediaMaxBytes+1), ContentType: "image/png"}, false},
		{"svg", &StudentMedia{Data: []byte("<svg></svg>"), ContentType: "image/svg+xml"}, false},
		{"mime mismatch", &StudentMedia{Data: pngData.Bytes(), ContentType: "image/jpeg"}, false},
		{"mime parameters", &StudentMedia{Data: pngData.Bytes(), ContentType: "image/png; charset=utf-8"}, false},
		{"garbage", &StudentMedia{Data: []byte("not an image"), ContentType: "image/png"}, false},
		{"truncated png", &StudentMedia{Data: pngData.Bytes()[:33], ContentType: "image/png"}, false},
		{"truncated jpeg", &StudentMedia{Data: jpegData.Bytes()[:len(jpegData.Bytes())/2], ContentType: "image/jpeg"}, false},
		{"truncated gif", &StudentMedia{Data: gifData.Bytes()[:len(gifData.Bytes())/2], ContentType: "image/gif"}, false},
		{"too many pixels", &StudentMedia{Data: oversizedPixels, ContentType: "image/png"}, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			err := tc.media.Validate()
			if tc.valid && err != nil || !tc.valid && ErrorCode(err) != EINVALID {
				t.Fatalf("validation error=%v, valid=%v", err, tc.valid)
			}
		})
	}
}
