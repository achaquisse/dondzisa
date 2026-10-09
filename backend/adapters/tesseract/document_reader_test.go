package tesseract

import (
	"bytes"
	"context"
	"fmt"
	"image"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"

	"omniscience/domain"
)

func TestDocumentReader(t *testing.T) {
	folder := t.TempDir()
	binary := filepath.Join(folder, "tesseract")
	script := `#!/bin/sh
if [ "$1" = "--list-langs" ]; then
  printf 'List of available languages (2):\npor\neng\n'
  exit 0
fi
[ "$1" = "stdin" ] && [ "$2" = "stdout" ] && [ "$3" = "-l" ] && [ "$4" = "por+eng" ] && [ "$5" = "--psm" ] && [ "$6" = "11" ] && [ "$7" = "tsv" ] || exit 2
cat >/dev/null
cat "$TSV_FIXTURE"
`
	if err := os.WriteFile(binary, []byte(script), 0700); err != nil {
		t.Fatal(err)
	}
	t.Setenv("TESSERACT_PATH", binary)
	t.Setenv("TESSERACT_LANGUAGES", "por+eng")
	var lines []string
	for _, row := range []struct {
		line, word int
		text       string
	}{
		{1, 1, "Nome"}, {1, 2, "/"}, {1, 3, "Name:"}, {2, 1, "ANA"}, {2, 2, "SILVA"},
		{3, 1, "Naturalidade"}, {3, 2, "/"}, {3, 3, "Place"}, {3, 4, "of"}, {3, 5, "Birth:"}, {4, 1, "MAPUTO"},
	} {
		lines = append(lines, fmt.Sprintf("5\t1\t1\t1\t%d\t%d\t0\t0\t10\t10\t85\t%s", row.line, row.word, row.text))
	}
	fixture := filepath.Join(folder, "result.tsv")
	if err := os.WriteFile(fixture, []byte(strings.Join(lines, "\n")+"\n"), 0600); err != nil {
		t.Fatal(err)
	}
	t.Setenv("TSV_FIXTURE", fixture)
	reader, err := NewDocumentReader()
	if err != nil {
		t.Fatal(err)
	}
	reading, err := reader.Read(context.Background(), domain.DocumentBI, []domain.DocumentImage{
		{Side: domain.SideFront, ContentType: "image/png", Data: []byte("front")},
		{Side: domain.SideBack, ContentType: "image/png", Data: []byte("back")},
	})
	if err != nil || reading.Fields.Count() != 3 || *reading.Fields.FirstName != "Ana" || *reading.Fields.LastName != "Silva" || *reading.Fields.Birthplace != "Maputo" || reading.Confidence < 0.849 || reading.Confidence > 0.851 {
		t.Fatalf("reading: %+v, error: %v", reading, err)
	}
	t.Setenv("TESSERACT_LANGUAGES", "missing")
	if _, err := NewDocumentReader(); err == nil || !strings.Contains(err.Error(), "not installed") {
		t.Fatalf("missing language: %v", err)
	}
}

func TestBIImages(t *testing.T) {
	path, err := exec.LookPath("tesseract")
	if err != nil {
		t.Skip("Tesseract is not installed")
	}
	available, err := exec.Command(path, "--list-langs").Output()
	if err != nil || !strings.Contains(string(available), "\npor\n") || !strings.Contains(string(available), "\neng\n") {
		t.Skip("Portuguese and English Tesseract models are required")
	}
	images := make([]domain.DocumentImage, 0, 2)
	for _, side := range []string{domain.SideFront, domain.SideBack} {
		data, err := os.ReadFile(filepath.Join("..", "..", ".testdata", "ac-bi-"+side+".png"))
		if os.IsNotExist(err) {
			t.Skip("local BI image samples are not available")
		}
		if err != nil {
			t.Fatal(err)
		}
		images = append(images, domain.DocumentImage{Side: side, ContentType: "image/png", Data: data})
	}
	reading, err := (&DocumentReader{Path: path, Languages: "por+eng"}).Read(context.Background(), domain.DocumentBI, images)
	if err != nil {
		t.Fatal(err)
	}
	fields := reading.Fields
	for _, item := range []struct {
		name string
		got  *string
		want string
	}{
		{"first_name", fields.FirstName, "Américo Tinga"},
		{"last_name", fields.LastName, "Chaquisse"},
		{"gender", fields.Gender, "M"},
		{"birth_date", fields.BirthDate, "1995-06-22"},
		{"birthplace", fields.Birthplace, "Maputo"},
		{"document_number", fields.DocumentNumber, "110100771840I"},
		{"valid_until", fields.ValidUntil, "2030-02-13"},
		{"height", fields.Height, "1,68 m"},
		{"address", fields.Address, "Av Lucas Luali 480 3°, Andar Alto Maé-B Kampfumo"},
		{"issued_on", fields.IssuedOn, "2025-02-14"},
		{"issued_in", fields.IssuedIn, "Cidade De Maputo"},
		{"marital_status", fields.MaritalStatus, "Solteiro"},
		{"father_name", fields.FatherName, "Incognito"},
		{"mother_name", fields.MotherName, "Clementina Raul Chaquisse"},
		{"card_serial", fields.CardSerial, "AA7621455"},
	} {
		if item.got == nil {
			t.Errorf("%s: missing, want %q", item.name, item.want)
		} else if *item.got != item.want {
			t.Errorf("%s: got %q, want %q", item.name, *item.got, item.want)
		}
	}
	if fields.Count() != 15 {
		t.Errorf("extracted %d fields, want 15: %+v", fields.Count(), fields)
	}
	english, err := (&DocumentReader{Path: path, Languages: "eng"}).Read(context.Background(), domain.DocumentBI, images)
	if err != nil {
		t.Fatal(err)
	}
	for _, item := range []struct {
		name string
		got  *string
		want string
	}{
		{"birthplace", english.Fields.Birthplace, "Maputo"},
		{"issued_on", english.Fields.IssuedOn, "2025-02-14"},
		{"issued_in", english.Fields.IssuedIn, "Cidade De Maputo"},
		{"marital_status", english.Fields.MaritalStatus, "Solteiro"},
		{"father_name", english.Fields.FatherName, "Incognito"},
	} {
		if item.got == nil {
			t.Errorf("English OCR %s: missing", item.name)
		} else if *item.got != item.want {
			t.Errorf("English OCR %s: got %q, want %q", item.name, *item.got, item.want)
		}
	}
}

func TestBIMissingAndTruncatedValues(t *testing.T) {
	path, err := exec.LookPath("tesseract")
	if err != nil {
		t.Skip("Tesseract is not installed")
	}
	available, err := exec.Command(path, "--list-langs").Output()
	if err != nil || !strings.Contains(string(available), "\npor\n") || !strings.Contains(string(available), "\neng\n") {
		t.Skip("Portuguese and English Tesseract models are required")
	}
	reader := &DocumentReader{Path: path, Languages: "por+eng"}
	for _, side := range []string{domain.SideFront, domain.SideBack} {
		data, err := os.ReadFile(filepath.Join("..", "..", ".testdata", "ac-bi-"+side+".png"))
		if os.IsNotExist(err) {
			t.Skip("local BI image samples are not available")
		}
		if err != nil {
			t.Fatal(err)
		}
		command := exec.Command(path, "stdin", "stdout", "-l", "por+eng", "--psm", "11", "tsv")
		command.Stdin = bytes.NewReader(data)
		output, err := command.Output()
		if err != nil {
			t.Fatal(err)
		}
		text, lines, _, _, err := readTSV(output)
		if err != nil {
			t.Fatal(err)
		}
		var fields domain.DocumentScanFields
		if side == domain.SideFront {
			text = strings.Replace(text, "MAPUTO\n", "\n", 1)
			extractBIFields(&fields, text, side)
			if fields.Birthplace != nil {
				t.Fatalf("birthplace unexpectedly found in incomplete OCR: %q", *fields.Birthplace)
			}
			if got := reader.readBIBirthplace(context.Background(), data, lines); got != "MAPUTO" {
				t.Errorf("birthplace crop: got %q, want MAPUTO", got)
			}
		} else {
			text = strings.Replace(text, "SOLTEIRO", "SOLTE", 1)
			extractBIFields(&fields, text, side)
			if fields.MaritalStatus == nil || *fields.MaritalStatus != "SOLTE" {
				t.Fatalf("truncated marital status: %v", fields.MaritalStatus)
			}
			if got := reader.readBIMaritalStatus(context.Background(), data, lines); got != "SOLTEIRO" {
				t.Errorf("marital status crop: got %q, want SOLTEIRO", got)
			}
		}
	}
}

func TestBIBirthplaceWithUnreadableLabel(t *testing.T) {
	path, err := exec.LookPath("tesseract")
	if err != nil {
		t.Skip("Tesseract is not installed")
	}
	data, err := os.ReadFile(filepath.Join("..", "..", ".testdata", "ac-bi-front.png"))
	if os.IsNotExist(err) {
		t.Skip("local BI image samples are not available")
	}
	if err != nil {
		t.Fatal(err)
	}
	lines := []ocrLine{
		{text: "MAPUTO. ! to, Birth:", bounds: image.Rect(480, 491, 830, 551)},
		{text: "Local de Besidenciat Address:", bounds: image.Rect(475, 548, 858, 599)},
	}
	var fields domain.DocumentScanFields
	extractBIFields(&fields, lines[0].text+"\n"+lines[1].text, domain.SideFront)
	if fields.Birthplace != nil {
		t.Fatalf("unexpected birthplace without a readable label: %q", *fields.Birthplace)
	}
	reader := &DocumentReader{Path: path, Languages: "por+eng"}
	if got := reader.readBIBirthplace(context.Background(), data, lines); got != "MAPUTO" {
		t.Errorf("birthplace with unreadable label: got %q, want MAPUTO", got)
	}
}

func TestBIIssueDateWithoutReadableLabel(t *testing.T) {
	reader := &DocumentReader{}
	lines := []ocrLine{
		{text: "tasuance Date", bounds: image.Rect(404, 169, 576, 188)},
		{text: "14/02/2025", bounds: image.Rect(177, 199, 363, 226)},
		{text: "Válido Até / Expiry Date", bounds: image.Rect(670, 170, 956, 194)},
		{text: "13/02/2030", bounds: image.Rect(671, 200, 856, 226)},
	}
	if got := reader.readBIIssueDate(context.Background(), nil, lines); got != "2025-02-14" {
		t.Errorf("issued_on: got %q, want 2025-02-14", got)
	}
	if got := reader.readBIIssueDate(context.Background(), nil, lines[2:]); got != "" {
		t.Errorf("expiry date used as issue date: %q", got)
	}
}

func TestBIFieldsWithoutLabelColons(t *testing.T) {
	var fields domain.DocumentScanFields
	extractBIFields(&fields, "Naturalidade / Place of Birth\nMAPUTO", domain.SideFront)
	extractBIFields(&fields, strings.Join([]string{
		"Date de Emissão / Issuance Date",
		"14/02/2025",
		"Válido Até / Expiry Date",
		"13/02/2030",
		"Emitido Em / Issued in",
		"Estado Civil / Marital Status",
		"CIDADE DE MAPUTO",
		"SOLTEIRO",
		"Nome do Pai / Father Name",
		"INCOGNITO",
	}, "\n"), domain.SideBack)
	for _, item := range []struct {
		name string
		got  *string
		want string
	}{
		{"birthplace", fields.Birthplace, "MAPUTO"},
		{"issued_on", fields.IssuedOn, "2025-02-14"},
		{"issued_in", fields.IssuedIn, "CIDADE DE MAPUTO"},
		{"marital_status", fields.MaritalStatus, "SOLTEIRO"},
		{"father_name", fields.FatherName, "INCOGNITO"},
	} {
		if item.got == nil || *item.got != item.want {
			t.Errorf("%s: got %v, want %q", item.name, item.got, item.want)
		}
	}
}

func TestBIMissingBirthplaceDoesNotBecomeAddress(t *testing.T) {
	var fields domain.DocumentScanFields
	extractBIFields(&fields, "Naturalidade / Place vá Birth:\nLocal de Residência / Address:\nAV LUCAS LUALI", domain.SideFront)
	if fields.Birthplace != nil {
		t.Errorf("birthplace should be missing, got %q", *fields.Birthplace)
	}
}

func TestBIInvalidIssueDateDoesNotBecomeExpiry(t *testing.T) {
	var fields domain.DocumentScanFields
	extractBIFields(&fields, "Date de Eminsao / tesuance Date:\n94/02/2025\nValido Até / Expiry Date:\n13/02/2030", domain.SideBack)
	if fields.IssuedOn != nil || fields.ValidUntil == nil || *fields.ValidUntil != "2030-02-13" {
		t.Fatalf("issued_on %v, valid_until %v", fields.IssuedOn, fields.ValidUntil)
	}
}

func TestBINumberReconciliation(t *testing.T) {
	for _, tc := range []struct {
		name, front, back, want string
	}{
		{"MRZ letter wins over digit", "1101007718401", "IDMOZAA76214554110100771840I<<", "110100771840I"},
		{"numeric OCR suffix on both sides", "1101007718401", "IDMOZAA762145541101007718401<<", "110100771840I"},
		{"front letter wins over MRZ digit", "110100771840B", "IDMOZAA762145541101007718408<<", "110100771840B"},
		{"preserve unambiguous suffix", "110100771840Z", "IDMOZAA762145541101007718402<<", "110100771840Z"},
	} {
		for _, order := range []string{"front first", "back first"} {
			t.Run(tc.name+"/"+order, func(t *testing.T) {
				var fields domain.DocumentScanFields
				front := "N°: " + tc.front
				if order == "front first" {
					extractBIFields(&fields, front, domain.SideFront)
					extractBIFields(&fields, tc.back, domain.SideBack)
				} else {
					extractBIFields(&fields, tc.back, domain.SideBack)
					extractBIFields(&fields, front, domain.SideFront)
				}
				if fields.DocumentNumber == nil || normalizeBINumber(*fields.DocumentNumber) != tc.want {
					t.Errorf("document number: %v, want %s", fields.DocumentNumber, tc.want)
				}
			})
		}
	}
}

func TestReadTSVRejectsOversizedLine(t *testing.T) {
	if _, _, _, _, err := readTSV([]byte(strings.Repeat("a", 1<<20+1))); err == nil {
		t.Fatal("expected TSV scanner error")
	}
}
