package domain

import (
	"bytes"
	"context"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
)

const StudentMediaMaxBytes = 5 << 20
const StudentMediaMaxPixels = 20_000_000

type StudentMedia struct {
	Data        []byte `json:"data"`
	ContentType string `json:"content_type"`
}

func (m *StudentMedia) Validate() error {
	if m == nil || len(m.Data) == 0 || len(m.Data) > StudentMediaMaxBytes {
		return Errorf(EINVALID, "Student media must contain between 1 byte and 5 MiB.")
	}
	config, format, err := image.DecodeConfig(bytes.NewReader(m.Data))
	if err != nil {
		return Errorf(EINVALID, "Student media must be a valid PNG, JPEG, or GIF image.")
	}
	types := map[string]string{"png": "image/png", "jpeg": "image/jpeg", "gif": "image/gif"}
	actualType, supported := types[format]
	if !supported || m.ContentType != actualType {
		return Errorf(EINVALID, "Image content_type must match the PNG, JPEG, or GIF image data.")
	}
	if config.Width <= 0 || config.Height <= 0 || config.Width > StudentMediaMaxPixels/config.Height {
		return Errorf(EINVALID, "Student media exceeds the 20 million pixel limit.")
	}
	decoded, decodedFormat, err := image.Decode(bytes.NewReader(m.Data))
	if err != nil || decodedFormat != format || decoded.Bounds().Dx() != config.Width || decoded.Bounds().Dy() != config.Height {
		return Errorf(EINVALID, "Student media image data is corrupt.")
	}
	return nil
}

type StudentMediaService interface {
	Find(ctx context.Context, centreID, studentID, documentID string) (*StudentMedia, error)
	Put(ctx context.Context, centreID, studentID, documentID string, media *StudentMedia) error
	Delete(ctx context.Context, centreID, studentID, documentID string) error
}
