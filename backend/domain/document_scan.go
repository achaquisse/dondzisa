package domain

import (
	"bytes"
	"context"
	"encoding/base64"
	"image"
	_ "image/jpeg"
	_ "image/png"

	_ "golang.org/x/image/webp"
)

const (
	DocumentBI      = "bi"
	DocumentCarta   = "carta"
	DocumentEleitor = "eleitor"
	DocumentOutro   = "outro"

	SideFront = "front"
	SideBack  = "back"
)

type DocumentScanRequest struct {
	DocumentType string                  `json:"document_type"`
	Pages        []DocumentScanPageInput `json:"pages"`
}

type DocumentScanPageInput struct {
	Side        string `json:"side"`
	ContentType string `json:"content_type"`
	Data        string `json:"data"`
}

type DocumentImage struct {
	Side        string
	ContentType string
	Data        []byte
}

type DocumentScan struct {
	DocumentType    string             `json:"document_type"`
	Pages           []DocumentScanPage `json:"pages"`
	Fields          DocumentScanFields `json:"fields"`
	ExtractedFields int                `json:"extracted_fields"`
	Confidence      float64            `json:"confidence"`
}

type DocumentScanPage struct {
	Side        string `json:"side"`
	ContentType string `json:"content_type"`
	SizeBytes   int    `json:"size_bytes"`
}

type DocumentScanFields struct {
	FirstName      *string `json:"first_name"`
	LastName       *string `json:"last_name"`
	Gender         *string `json:"gender"`
	BirthDate      *string `json:"birth_date"`
	Birthplace     *string `json:"birthplace"`
	DocumentNumber *string `json:"document_number"`
	ValidUntil     *string `json:"valid_until"`
	Height         *string `json:"height"`
	Address        *string `json:"address"`
	IssuedOn       *string `json:"issued_on"`
	IssuedIn       *string `json:"issued_in"`
	MaritalStatus  *string `json:"marital_status"`
	FatherName     *string `json:"father_name"`
	MotherName     *string `json:"mother_name"`
	CardSerial     *string `json:"card_serial"`
}

func (f DocumentScanFields) Count() int {
	count := 0
	for _, value := range []*string{f.FirstName, f.LastName, f.Gender, f.BirthDate, f.Birthplace, f.DocumentNumber, f.ValidUntil, f.Height, f.Address, f.IssuedOn, f.IssuedIn, f.MaritalStatus, f.FatherName, f.MotherName, f.CardSerial} {
		if value != nil {
			count++
		}
	}
	return count
}

type DocumentReading struct {
	Fields     DocumentScanFields
	Confidence float64
}

type DocumentReader interface {
	Read(ctx context.Context, documentType string, images []DocumentImage) (*DocumentReading, error)
}

type DocumentScanService interface {
	ScanDocument(ctx context.Context, req *DocumentScanRequest) (*DocumentScan, error)
}

type ScanService struct {
	Reader DocumentReader
}

func (s ScanService) ScanDocument(ctx context.Context, req *DocumentScanRequest) (*DocumentScan, error) {
	if req == nil || (req.DocumentType != DocumentBI && req.DocumentType != DocumentCarta && req.DocumentType != DocumentEleitor && req.DocumentType != DocumentOutro) {
		return nil, Errorf(EINVALID, "Invalid document_type.")
	}
	if len(req.Pages) < 1 || len(req.Pages) > 2 {
		return nil, Errorf(EINVALID, "pages must contain one or two images.")
	}
	images := make([]DocumentImage, 0, len(req.Pages))
	pages := make([]DocumentScanPage, 0, len(req.Pages))
	seen := make(map[string]bool)
	for i, page := range req.Pages {
		if (page.Side != SideFront && page.Side != SideBack) || seen[page.Side] || (page.Side == SideBack && req.DocumentType != DocumentBI && req.DocumentType != DocumentCarta) {
			return nil, Errorf(EINVALID, "Invalid or duplicate pages[%d].side.", i)
		}
		seen[page.Side] = true
		if page.ContentType != "image/jpeg" && page.ContentType != "image/png" && page.ContentType != "image/webp" {
			return nil, Errorf(EINVALID, "Invalid pages[%d].content_type.", i)
		}
		if len(page.Data) < 4 || len(page.Data) > base64.StdEncoding.EncodedLen(10<<20) {
			return nil, Errorf(EINVALID, "Invalid pages[%d].data size.", i)
		}
		data, err := base64.StdEncoding.Strict().DecodeString(page.Data)
		if err != nil || len(data) == 0 || len(data) > 10<<20 {
			return nil, Errorf(EINVALID, "Invalid pages[%d].data encoding or size.", i)
		}
		_, format, err := image.Decode(bytes.NewReader(data))
		if err != nil || "image/"+format != page.ContentType {
			return nil, Errorf(EUNREADABLE, "pages[%d] is not a readable %s image.", i, page.ContentType)
		}
		images = append(images, DocumentImage{Side: page.Side, ContentType: page.ContentType, Data: data})
		pages = append(pages, DocumentScanPage{Side: page.Side, ContentType: page.ContentType, SizeBytes: len(data)})
	}
	if !seen[SideFront] {
		return nil, Errorf(EINVALID, "pages must include front.")
	}
	if s.Reader == nil {
		return nil, Errorf(EINTERNAL, "Document reader is not configured.")
	}
	reading, err := s.Reader.Read(ctx, req.DocumentType, images)
	if err != nil {
		return nil, err
	}
	if reading == nil {
		return nil, Errorf(EINTERNAL, "Document reader returned no result.")
	}
	confidence := max(0, min(1, reading.Confidence))
	return &DocumentScan{DocumentType: req.DocumentType, Pages: pages, Fields: reading.Fields, ExtractedFields: reading.Fields.Count(), Confidence: confidence}, nil
}
