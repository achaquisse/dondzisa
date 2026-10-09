package domain

import (
	"bytes"
	"context"
	"encoding/base64"
	"image"
	"image/color"
	"image/png"
	"testing"
)

type documentReaderStub struct {
	calls int
}

func (s *documentReaderStub) Read(_ context.Context, _ string, images []DocumentImage) (*DocumentReading, error) {
	s.calls++
	value := "Ana"
	return &DocumentReading{Fields: DocumentScanFields{FirstName: &value}, Confidence: 0.85}, nil
}

func TestScanDocument(t *testing.T) {
	var buf bytes.Buffer
	img := image.NewRGBA(image.Rect(0, 0, 1, 1))
	img.Set(0, 0, color.White)
	if err := png.Encode(&buf, img); err != nil {
		t.Fatal(err)
	}
	data := base64.StdEncoding.EncodeToString(buf.Bytes())
	reader := new(documentReaderStub)
	service := ScanService{Reader: reader}
	front := DocumentScanPageInput{Side: SideFront, ContentType: "image/png", Data: data}
	back := DocumentScanPageInput{Side: SideBack, ContentType: "image/png", Data: data}
	result, err := service.ScanDocument(context.Background(), &DocumentScanRequest{DocumentType: DocumentBI, Pages: []DocumentScanPageInput{back, front}})
	if err != nil || result.ExtractedFields != 1 || result.Confidence != 0.85 || result.Pages[0].Side != SideBack || result.Pages[1].SizeBytes != buf.Len() || reader.calls != 1 {
		t.Fatalf("scan: %+v %v", result, err)
	}
	for _, tc := range []struct {
		name string
		req  DocumentScanRequest
		code string
	}{
		{"invalid type", DocumentScanRequest{DocumentType: "passport", Pages: []DocumentScanPageInput{front}}, EINVALID},
		{"missing front", DocumentScanRequest{DocumentType: DocumentBI, Pages: []DocumentScanPageInput{back}}, EINVALID},
		{"back disallowed", DocumentScanRequest{DocumentType: DocumentOutro, Pages: []DocumentScanPageInput{front, back}}, EINVALID},
		{"duplicate", DocumentScanRequest{DocumentType: DocumentBI, Pages: []DocumentScanPageInput{front, front}}, EINVALID},
		{"empty", DocumentScanRequest{DocumentType: DocumentBI}, EINVALID},
		{"invalid base64", DocumentScanRequest{DocumentType: DocumentBI, Pages: []DocumentScanPageInput{{Side: SideFront, ContentType: "image/png", Data: "????"}}}, EINVALID},
		{"wrong media type", DocumentScanRequest{DocumentType: DocumentBI, Pages: []DocumentScanPageInput{{Side: SideFront, ContentType: "image/jpeg", Data: data}}}, EUNREADABLE},
		{"unreadable", DocumentScanRequest{DocumentType: DocumentBI, Pages: []DocumentScanPageInput{{Side: SideFront, ContentType: "image/png", Data: base64.StdEncoding.EncodeToString([]byte("garbage"))}}}, EUNREADABLE},
	} {
		t.Run(tc.name, func(t *testing.T) {
			_, err := service.ScanDocument(context.Background(), &tc.req)
			if ErrorCode(err) != tc.code || reader.calls != 1 {
				t.Fatalf("error %v, calls %d", err, reader.calls)
			}
		})
	}
}
