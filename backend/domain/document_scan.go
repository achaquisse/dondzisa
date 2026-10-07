package domain

import "context"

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
}

func (f DocumentScanFields) Count() int {
	count := 0
	for _, value := range []*string{f.FirstName, f.LastName, f.Gender, f.BirthDate, f.Birthplace, f.DocumentNumber, f.ValidUntil} {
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
