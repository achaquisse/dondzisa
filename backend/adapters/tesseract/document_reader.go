package tesseract

import (
	"bufio"
	"bytes"
	"context"
	"fmt"
	"image"
	"image/draw"
	"image/png"
	"os"
	"os/exec"
	"regexp"
	"strconv"
	"strings"
	"time"

	"golang.org/x/text/cases"
	"golang.org/x/text/language"

	"omniscience/domain"
)

type DocumentReader struct {
	Path      string
	Languages string
}

func NewDocumentReader() (*DocumentReader, error) {
	path := os.Getenv("TESSERACT_PATH")
	if path == "" {
		path = "tesseract"
	}
	path, err := exec.LookPath(path)
	if err != nil {
		return nil, fmt.Errorf("find Tesseract executable: %w", err)
	}
	languages := os.Getenv("TESSERACT_LANGUAGES")
	if languages == "" {
		languages = "por+eng"
	}
	available, err := exec.Command(path, "--list-langs").CombinedOutput()
	if err != nil {
		return nil, fmt.Errorf("list Tesseract languages: %w: %s", err, strings.TrimSpace(string(available)))
	}
	for _, language := range strings.Split(languages, "+") {
		if language == "" || !strings.Contains("\n"+string(available)+"\n", "\n"+language+"\n") {
			return nil, fmt.Errorf("Tesseract language %q is not installed", language)
		}
	}
	return &DocumentReader{Path: path, Languages: languages}, nil
}

func (reader *DocumentReader) Read(ctx context.Context, documentType string, images []domain.DocumentImage) (*domain.DocumentReading, error) {
	reading := &domain.DocumentReading{}
	var confidence float64
	var words int
	for i, photo := range images {
		data := photo.Data
		if photo.ContentType == "image/webp" {
			decoded, _, err := image.Decode(bytes.NewReader(data))
			if err != nil {
				return nil, domain.Errorf(domain.EUNREADABLE, "pages[%d] is not a readable %s image.", i, photo.ContentType)
			}
			var converted bytes.Buffer
			if err := png.Encode(&converted, decoded); err != nil {
				return nil, fmt.Errorf("convert document image: %w", err)
			}
			data = converted.Bytes()
		}
		pageContext, cancel := context.WithTimeout(ctx, 30*time.Second)
		psm := "6"
		if documentType == domain.DocumentBI {
			psm = "11"
		}
		command := exec.CommandContext(pageContext, reader.Path, "stdin", "stdout", "-l", reader.Languages, "--psm", psm, "tsv")
		command.Stdin = bytes.NewReader(data)
		var output, stderr bytes.Buffer
		command.Stdout = &output
		command.Stderr = &stderr
		err := command.Run()
		cancel()
		if err != nil {
			return nil, fmt.Errorf("Tesseract OCR pages[%d]: %w: %s", i, err, strings.TrimSpace(stderr.String()))
		}
		text, lines, score, count, err := readTSV(output.Bytes())
		if err != nil {
			return nil, fmt.Errorf("parse Tesseract OCR pages[%d]: %w", i, err)
		}
		if documentType == domain.DocumentBI {
			extractBIFields(&reading.Fields, text, photo.Side)
			if photo.Side == domain.SideFront {
				if reading.Fields.Birthplace == nil {
					if value := reader.readBIBirthplace(ctx, data, lines); value != "" {
						reading.Fields.Birthplace = &value
					}
				}
				if reading.Fields.Address != nil {
					if value := reader.readBIAddress(ctx, data, lines); value != "" {
						reading.Fields.Address = &value
					}
				}
			}
			if photo.Side == domain.SideBack {
				if value := reader.readBIMaritalStatus(ctx, data, lines); value != "" && (reading.Fields.MaritalStatus == nil || len(value) > len(*reading.Fields.MaritalStatus) && strings.HasPrefix(value, *reading.Fields.MaritalStatus)) {
					reading.Fields.MaritalStatus = &value
				}
			}
			if photo.Side == domain.SideBack && reading.Fields.IssuedOn == nil {
				if value := reader.readBIIssueDate(ctx, data, lines); value != "" {
					reading.Fields.IssuedOn = &value
				}
			}
		} else {
			extractFields(&reading.Fields, text, false)
		}
		confidence += score
		words += count
	}
	if documentType == domain.DocumentBI && reading.Fields.DocumentNumber != nil {
		value := normalizeBINumber(*reading.Fields.DocumentNumber)
		reading.Fields.DocumentNumber = &value
	}
	title := cases.Title(language.Portuguese)
	for _, field := range []*string{
		reading.Fields.FirstName, reading.Fields.LastName, reading.Fields.Birthplace,
		reading.Fields.Address, reading.Fields.IssuedIn, reading.Fields.MaritalStatus,
		reading.Fields.FatherName, reading.Fields.MotherName,
	} {
		if field != nil {
			*field = title.String(strings.ToLower(*field))
		}
	}
	if words > 0 {
		reading.Confidence = confidence / float64(words)
	}
	return reading, nil
}

type ocrLine struct {
	text   string
	bounds image.Rectangle
}

func readTSV(data []byte) (string, []ocrLine, float64, int, error) {
	var lines []ocrLine
	var lineWords []string
	var lineBounds image.Rectangle
	var currentLine string
	var confidence float64
	var words int
	flush := func() {
		if len(lineWords) > 0 {
			lines = append(lines, ocrLine{text: strings.Join(lineWords, " "), bounds: lineBounds})
			lineWords = nil
			lineBounds = image.Rectangle{}
		}
	}
	scanner := bufio.NewScanner(bytes.NewReader(data))
	scanner.Buffer(make([]byte, 4096), 1<<20)
	for scanner.Scan() {
		columns := strings.SplitN(scanner.Text(), "\t", 12)
		if len(columns) != 12 || columns[0] != "5" || strings.TrimSpace(columns[11]) == "" {
			continue
		}
		line := strings.Join(columns[1:5], ":")
		if currentLine != "" && line != currentLine {
			flush()
		}
		currentLine = line
		lineWords = append(lineWords, strings.TrimSpace(columns[11]))
		x, ex := strconv.Atoi(columns[6])
		y, ey := strconv.Atoi(columns[7])
		w, ew := strconv.Atoi(columns[8])
		h, eh := strconv.Atoi(columns[9])
		if ex == nil && ey == nil && ew == nil && eh == nil && w > 0 && h > 0 {
			box := image.Rect(x, y, x+w, y+h)
			if lineBounds.Empty() {
				lineBounds = box
			} else {
				lineBounds = lineBounds.Union(box)
			}
		}
		if score, err := strconv.ParseFloat(columns[10], 64); err == nil && score >= 0 {
			confidence += min(score, 100) / 100
			words++
		}
	}
	flush()
	if err := scanner.Err(); err != nil {
		return "", nil, 0, 0, err
	}
	texts := make([]string, len(lines))
	for i, line := range lines {
		texts[i] = line.text
	}
	return strings.Join(texts, "\n"), lines, confidence, words, nil
}

var fieldPatterns = []struct {
	label *regexp.Regexp
	field func(*domain.DocumentScanFields) **string
}{
	{regexp.MustCompile(`(?i)^(?:nome|primeiro nome|given names?)\s*[:\-]?\s*(.*)$`), func(f *domain.DocumentScanFields) **string { return &f.FirstName }},
	{regexp.MustCompile(`(?i)^(?:apelido|sobrenome|surname|last name)\s*[:\-]?\s*(.*)$`), func(f *domain.DocumentScanFields) **string { return &f.LastName }},
	{regexp.MustCompile(`(?i)^(?:sexo|sex|gender)\s*[:\-]?\s*(.*)$`), func(f *domain.DocumentScanFields) **string { return &f.Gender }},
	{regexp.MustCompile(`(?i)^(?:data de nascimento|nascimento|date of birth)\s*[:\-]?\s*(.*)$`), func(f *domain.DocumentScanFields) **string { return &f.BirthDate }},
	{regexp.MustCompile(`(?i)^(?:naturalidade|local de nascimento|birthplace)\s*[:\-]?\s*(.*)$`), func(f *domain.DocumentScanFields) **string { return &f.Birthplace }},
	{regexp.MustCompile(`(?i)^(?:n[úu]mero do documento|n[úu]mero de identifica[çc][ãa]o|n[ºo.]|document number)\s*[:\-]?\s*(.*)$`), func(f *domain.DocumentScanFields) **string { return &f.DocumentNumber }},
	{regexp.MustCompile(`(?i)^(?:v[áa]lido at[ée]|validade|expiry date|valid until)\s*[:\-]?\s*(.*)$`), func(f *domain.DocumentScanFields) **string { return &f.ValidUntil }},
}

var datePattern = regexp.MustCompile(`\b(\d{2})[/.\-](\d{2})[/.\-](\d{4})\b|\b(\d{4})-(\d{2})-(\d{2})\b`)

var biNumber = regexp.MustCompile(`(?i)\b[0-9]{12}[0-9a-z]\b`)
var biSerial = regexp.MustCompile(`\b[A-Z]{2}[0-9]{7}\b`)
var biHeight = regexp.MustCompile(`(?i)\b[12][,.][0-9]{2}\s*m\b`)
var biName = regexp.MustCompile(`^[\p{Lu}][\p{Lu} ]{4,79}$`)
var biMRZ = regexp.MustCompile(`(?i)^IDMOZ([A-Z0-9<]{9})[A-Z0-9<]([A-Z0-9<]{13})`)
var biMRZDates = regexp.MustCompile(`(?i)^([0-9]{6})[0-9]([MF])([0-9]{6})[0-9]MOZ`)
var biMRZNames = regexp.MustCompile(`(?i)^([A-Z]+)<<([A-Z<]+)`)
var biBirthplaceLabel = regexp.MustCompile(`(?i)natur\w*|place.*birth`)
var biMaritalLabel = regexp.MustCompile(`(?i)estado civil|marital status`)
var biAddressLabel = regexp.MustCompile(`(?i)local de resi|address`)
var biSignatureLabel = regexp.MustCompile(`(?i)assinatura|signature`)
var biFloor = regexp.MustCompile(`(?i)(\d+)°\s*,?\s*(ANDAR)`)
var biExpiryLabel = regexp.MustCompile(`(?i)v[áa]lido at[ée]|expiry date`)

const biIssueLabel = `emiss[aã]o|emins[aã]o|issuance date|[lt]nsuance date|tesuance date`

var biIssueLabelPattern = regexp.MustCompile(`(?i)` + biIssueLabel)

func clearBINumberLetter(value string) bool {
	if len(value) != 13 {
		return false
	}
	letter := value[12]
	return letter >= 'A' && letter <= 'Z' && letter != 'L'
}

func normalizeBINumber(value string) string {
	if len(value) != 13 || !biNumber.MatchString(value) {
		return value
	}
	switch value[12] {
	case '1', 'L':
		return value[:12] + "I"
	case '0':
		return value[:12] + "O"
	case '5':
		return value[:12] + "S"
	case '8':
		return value[:12] + "B"
	}
	return value
}

func normalizeBIAddress(value string) string {
	return biFloor.ReplaceAllString(strings.Join(strings.Fields(value), " "), "$1°, $2")
}

func (reader *DocumentReader) readBICrop(ctx context.Context, data []byte, bounds image.Rectangle, psm string) string {
	decoded, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return ""
	}
	bounds = bounds.Intersect(decoded.Bounds())
	if bounds.Empty() {
		return ""
	}
	cropped := image.NewRGBA(image.Rect(0, 0, bounds.Dx(), bounds.Dy()))
	draw.Draw(cropped, cropped.Bounds(), decoded, bounds.Min, draw.Src)
	var input bytes.Buffer
	if err := png.Encode(&input, cropped); err != nil {
		return ""
	}
	pageContext, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	command := exec.CommandContext(pageContext, reader.Path, "stdin", "stdout", "-l", reader.Languages, "--psm", psm, "tsv")
	command.Stdin = &input
	output, err := command.Output()
	if err != nil {
		return ""
	}
	text, _, _, _, err := readTSV(output)
	if err != nil {
		return ""
	}
	return text
}

func (reader *DocumentReader) readBIBirthplace(ctx context.Context, data []byte, lines []ocrLine) string {
	for _, line := range lines {
		if !biBirthplaceLabel.MatchString(line.text) || line.bounds.Empty() {
			continue
		}
		bounds := line.bounds
		width := max(220, bounds.Dx()*2/3)
		region := image.Rect(bounds.Min.X-8, bounds.Min.Y+bounds.Dy()/2, bounds.Min.X+width, bounds.Min.Y+bounds.Dy()/2+47)
		for _, candidate := range strings.Split(reader.readBICrop(ctx, data, region, "6"), "\n") {
			if value := biText(strings.TrimSpace(candidate)); value != "" {
				return value
			}
		}
		break
	}
	for _, line := range lines {
		if !biAddressLabel.MatchString(line.text) || line.bounds.Empty() {
			continue
		}
		bounds := line.bounds
		region := image.Rect(bounds.Min.X, bounds.Min.Y-bounds.Dy()*7/10-1, bounds.Min.X+bounds.Dy()*23/5, bounds.Min.Y+bounds.Dy()/6)
		for _, candidate := range strings.Split(reader.readBICrop(ctx, data, region, "6"), "\n") {
			if value := biText(strings.TrimSpace(candidate)); value != "" {
				return value
			}
		}
		break
	}
	return ""
}

func (reader *DocumentReader) readBIMaritalStatus(ctx context.Context, data []byte, lines []ocrLine) string {
	for _, line := range lines {
		if !biMaritalLabel.MatchString(line.text) || line.bounds.Empty() {
			continue
		}
		bounds := line.bounds
		region := image.Rect(bounds.Min.X-12, bounds.Max.Y+1, bounds.Max.X+12, bounds.Max.Y+2*bounds.Dy()+10)
		return biText(strings.TrimSpace(reader.readBICrop(ctx, data, region, "7")))
	}
	return ""
}

func (reader *DocumentReader) readBIAddress(ctx context.Context, data []byte, lines []ocrLine) string {
	var bounds image.Rectangle
	found := false
	count := 0
	for _, line := range lines {
		if !found {
			found = biAddressLabel.MatchString(line.text)
			continue
		}
		if biSignatureLabel.MatchString(line.text) || count == 3 {
			break
		}
		if len(line.text) > 3 && len(line.text) <= 80 && strings.ToUpper(line.text) == line.text && !strings.Contains(line.text, "<") && !line.bounds.Empty() {
			if bounds.Empty() {
				bounds = line.bounds
			} else {
				bounds = bounds.Union(line.bounds)
			}
			count++
		}
	}
	if count < 2 {
		return ""
	}
	decoded, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return ""
	}
	bounds = image.Rect(bounds.Min.X-4, bounds.Min.Y-8, bounds.Max.X+12, bounds.Max.Y+12).Intersect(decoded.Bounds())
	if bounds.Empty() {
		return ""
	}
	cropped := image.NewRGBA(image.Rect(0, 0, bounds.Dx(), bounds.Dy()))
	draw.Draw(cropped, cropped.Bounds(), decoded, bounds.Min, draw.Src)
	var input bytes.Buffer
	if err := png.Encode(&input, cropped); err != nil {
		return ""
	}
	pageContext, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	command := exec.CommandContext(pageContext, reader.Path, "stdin", "stdout", "-l", reader.Languages, "--psm", "11", "tsv")
	command.Stdin = &input
	output, err := command.Output()
	if err != nil {
		return ""
	}
	text, _, _, _, err := readTSV(output)
	if err != nil {
		return ""
	}
	var address []string
	for _, line := range strings.Split(text, "\n") {
		line = strings.TrimSpace(line)
		if len(line) > 3 && len(line) <= 80 && strings.ToUpper(line) == line && !strings.Contains(line, "<") {
			address = append(address, line)
		}
	}
	if len(address) != count {
		return ""
	}
	return normalizeBIAddress(strings.Join(address, " "))
}

func (reader *DocumentReader) readBIIssueDate(ctx context.Context, data []byte, lines []ocrLine) string {
	found := false
	for _, line := range lines {
		if !found {
			found = biIssueLabelPattern.MatchString(line.text)
			continue
		}
		if biExpiryLabel.MatchString(line.text) {
			break
		}
		if !datePattern.MatchString(line.text) || line.bounds.Empty() {
			continue
		}
		bounds := image.Rect(line.bounds.Min.X-6, line.bounds.Min.Y-4, line.bounds.Max.X+7, line.bounds.Max.Y+6)
		if value := parsedDate(reader.readBICrop(ctx, data, bounds, "7")); value != "" {
			return value
		}
		break
	}
	for _, expiry := range lines {
		if !biExpiryLabel.MatchString(expiry.text) || expiry.bounds.Empty() {
			continue
		}
		for _, line := range lines {
			if line.bounds.Empty() || line.bounds.Max.X >= expiry.bounds.Min.X || line.bounds.Min.Y < expiry.bounds.Min.Y-expiry.bounds.Dy() || line.bounds.Max.Y > expiry.bounds.Max.Y+2*expiry.bounds.Dy() || !datePattern.MatchString(line.text) {
				continue
			}
			if value := parsedDate(line.text); value != "" {
				return value
			}
			bounds := image.Rect(line.bounds.Min.X-6, line.bounds.Min.Y-4, line.bounds.Max.X+7, line.bounds.Max.Y+6)
			if value := parsedDate(reader.readBICrop(ctx, data, bounds, "7")); value != "" {
				return value
			}
		}
		break
	}
	return ""
}

func parsedDate(value string) string {
	match := datePattern.FindStringSubmatch(value)
	if match == nil {
		return ""
	}
	date := match[0]
	if match[1] != "" {
		date = match[3] + "-" + match[2] + "-" + match[1]
	}
	if _, err := time.Parse("2006-01-02", date); err != nil {
		return ""
	}
	return date
}

func biMRZDate(value string, expiry bool) string {
	year, _ := strconv.Atoi(value[:2])
	century := 2000
	if !expiry && year > time.Now().Year()%100 {
		century = 1900
	}
	return parsedDate(fmt.Sprintf("%04d-%s-%s", century+year, value[2:4], value[4:6]))
}

func biText(value string) string {
	value = strings.Trim(value, " |:.-")
	if !biName.MatchString(value) {
		return ""
	}
	return value
}

func biValue(lines []string, expression string, validate func(string) string) string {
	return biValueUntil(lines, expression, validate, nil)
}

func biValueUntil(lines []string, expression string, validate func(string) string, stop *regexp.Regexp) string {
	label := regexp.MustCompile(`(?i)(?:` + expression + `)`)
	for i, line := range lines {
		match := label.FindStringIndex(line)
		if match == nil {
			continue
		}
		rest := strings.TrimSpace(line[match[1]:])
		if colon := strings.LastIndex(rest, ":"); colon >= 0 {
			rest = strings.TrimSpace(rest[colon+1:])
		}
		if value := validate(rest); value != "" {
			return value
		}
		for j := i + 1; j < len(lines) && j <= i+5; j++ {
			if stop != nil && stop.MatchString(lines[j]) {
				break
			}
			if value := validate(strings.TrimSpace(lines[j])); value != "" {
				return value
			}
		}
	}
	return ""
}

func extractBIFields(fields *domain.DocumentScanFields, text, side string) {
	lines := strings.Split(text, "\n")
	for i := range lines {
		lines[i] = strings.TrimSpace(lines[i])
	}
	if side == domain.SideFront {
		if value := biValue(lines, `n[º°o].?`, func(s string) string { return biNumber.FindString(s) }); value != "" {
			value = strings.ToUpper(value)
			if fields.DocumentNumber == nil || !strings.HasPrefix(*fields.DocumentNumber, value[:12]) || clearBINumberLetter(value) || !clearBINumberLetter(*fields.DocumentNumber) {
				fields.DocumentNumber = &value
			}
		}
		if value := biValue(lines, `data de nascimento|date of birth`, parsedDate); value != "" {
			fields.BirthDate = &value
		}
		if value := biValue(lines, `sexo|sex`, func(s string) string {
			if s == "M" || s == "F" {
				return s
			}
			return ""
		}); value != "" {
			fields.Gender = &value
		}
		if value := biValue(lines, `altura|height`, func(s string) string { return biHeight.FindString(s) }); value != "" {
			fields.Height = &value
		}
		if value := biValueUntil(lines, `natur\w*|place\s+(?:of|\w+)\s+birth`, biText, biAddressLabel); value != "" {
			fields.Birthplace = &value
		}
		if value := biValue(lines, `nome|name`, biText); value != "" {
			parts := strings.Fields(value)
			if len(parts) > 1 {
				first, last := strings.Join(parts[:len(parts)-1], " "), parts[len(parts)-1]
				fields.FirstName, fields.LastName = &first, &last
			}
		}
		for i, line := range lines {
			if !biAddressLabel.MatchString(line) {
				continue
			}
			var address []string
			for _, next := range lines[i+1:] {
				if biSignatureLabel.MatchString(next) || len(address) == 3 {
					break
				}
				if len(next) > 3 && len(next) <= 80 && strings.ToUpper(next) == next && !strings.Contains(next, "<") {
					address = append(address, next)
				}
			}
			if len(address) > 0 {
				value := normalizeBIAddress(strings.Join(address, " "))
				fields.Address = &value
			}
			break
		}
		return
	}
	for _, field := range []struct {
		label string
		valid func(string) string
		dest  **string
		stop  *regexp.Regexp
	}{
		{biIssueLabel, parsedDate, &fields.IssuedOn, biExpiryLabel},
		{`v[áa]lido at[ée]|expiry date`, parsedDate, &fields.ValidUntil, nil},
		{`emitid[oe] em|issued in|tesued in`, biText, &fields.IssuedIn, nil},
		{`estado civil|marital status`, func(s string) string {
			value := biText(s)
			if fields.IssuedIn != nil && value == *fields.IssuedIn {
				return ""
			}
			return value
		}, &fields.MaritalStatus, nil},
		{`nome do pai|father name`, biText, &fields.FatherName, nil},
		{`nome da m[ãa]e|mother name`, biText, &fields.MotherName, nil},
	} {
		if value := biValueUntil(lines, field.label, field.valid, field.stop); value != "" {
			*field.dest = &value
		}
	}
	for _, line := range lines {
		if value := biSerial.FindString(line); value != "" && fields.CardSerial == nil {
			fields.CardSerial = &value
		}
		compact := strings.ToUpper(strings.ReplaceAll(line, " ", ""))
		if match := biMRZ.FindStringSubmatch(compact); match != nil {
			if fields.CardSerial == nil {
				value := match[1]
				fields.CardSerial = &value
			}
			value := strings.Trim(match[2], "<")
			if biNumber.MatchString(value) && (fields.DocumentNumber == nil || strings.HasPrefix(*fields.DocumentNumber, value[:12]) && !clearBINumberLetter(*fields.DocumentNumber) && clearBINumberLetter(value)) {
				fields.DocumentNumber = &value
			}
		}
		if match := biMRZDates.FindStringSubmatch(compact); match != nil {
			if fields.BirthDate == nil {
				if value := biMRZDate(match[1], false); value != "" {
					fields.BirthDate = &value
				}
			}
			if fields.Gender == nil {
				value := match[2]
				fields.Gender = &value
			}
			if fields.ValidUntil == nil {
				if value := biMRZDate(match[3], true); value != "" {
					fields.ValidUntil = &value
				}
			}
		}
		if match := biMRZNames.FindStringSubmatch(compact); match != nil {
			if fields.LastName == nil {
				value := match[1]
				fields.LastName = &value
			}
			if fields.FirstName == nil {
				value := strings.ReplaceAll(strings.Trim(match[2], "<"), "<", " ")
				fields.FirstName = &value
			}
		}
	}
}

func extractFields(fields *domain.DocumentScanFields, text string, backOfBI bool) {
	lines := strings.Split(text, "\n")
	for i, line := range lines {
		line = strings.TrimSpace(line)
		for j, pattern := range fieldPatterns {
			match := pattern.label.FindStringSubmatch(line)
			if match == nil || (j == 4 && !backOfBI) {
				continue
			}
			value := strings.TrimSpace(match[1])
			if value == "" && i+1 < len(lines) {
				value = strings.TrimSpace(lines[i+1])
			}
			if j == 3 || j == 6 {
				date := datePattern.FindStringSubmatch(value)
				if date == nil {
					continue
				}
				if date[1] != "" {
					value = date[3] + "-" + date[2] + "-" + date[1]
				} else {
					value = date[0]
				}
				if _, err := time.Parse("2006-01-02", value); err != nil {
					continue
				}
			}
			if j == 2 {
				value = strings.ToUpper(value)
				if value != "M" && value != "F" {
					continue
				}
			}
			limits := []int{60, 60, 1, 10, 80, 20, 10}
			if value != "" && len([]rune(value)) <= limits[j] {
				*pattern.field(fields) = &value
			}
			break
		}
	}
}
