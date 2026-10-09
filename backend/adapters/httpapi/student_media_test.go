package httpapi

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"hash/crc32"
	"image"
	"image/color"
	"image/gif"
	"image/jpeg"
	"image/png"
	"net/http"
	"net/http/httptest"
	"os"
	"reflect"
	"strings"
	"testing"
	"time"

	driver "github.com/go-sql-driver/mysql"
	"omniscience/adapters/mysql"
	"omniscience/domain"
)

type mediaStudentStore struct {
	domain.Store[domain.Student]
	items map[[2]string]*domain.Student
}

func (s *mediaStudentStore) Find(_ context.Context, centreID, studentID string) (*domain.Student, error) {
	if student := s.items[[2]string{centreID, studentID}]; student != nil {
		return student, nil
	}
	return nil, domain.Errorf(domain.ENOTFOUND, "Student not found.")
}

type mediaDocumentStore struct {
	domain.Store[domain.StudentDocuments]
	items map[[2]string]*domain.StudentDocuments
}

func (s *mediaDocumentStore) Find(_ context.Context, centreID, studentID string) (*domain.StudentDocuments, error) {
	if documents := s.items[[2]string{centreID, studentID}]; documents != nil {
		return documents, nil
	}
	return nil, domain.Errorf(domain.ENOTFOUND, "Documents not found.")
}

type mediaServiceStub struct {
	items map[[3]string]domain.StudentMedia
}

func (s *mediaServiceStub) Find(_ context.Context, centreID, studentID, documentID string) (*domain.StudentMedia, error) {
	if media, ok := s.items[[3]string{centreID, studentID, documentID}]; ok {
		return &media, nil
	}
	return nil, domain.Errorf(domain.ENOTFOUND, "Media not found.")
}

func (s *mediaServiceStub) Put(_ context.Context, centreID, studentID, documentID string, media *domain.StudentMedia) error {
	s.items[[3]string{centreID, studentID, documentID}] = *media
	return nil
}

func (s *mediaServiceStub) Delete(_ context.Context, centreID, studentID, documentID string) error {
	key := [3]string{centreID, studentID, documentID}
	if _, ok := s.items[key]; !ok {
		return domain.Errorf(domain.ENOTFOUND, "Media not found.")
	}
	delete(s.items, key)
	return nil
}

func studentMediaTestServer() *Server {
	s, _ := testServer()
	s.Stores.Students = &mediaStudentStore{items: map[[2]string]*domain.Student{
		{"alpha", "s1"}: {ID: "s1"}, {"beta", "s1"}: {ID: "s1"},
	}}
	s.Stores.StudentDocuments = &mediaDocumentStore{items: map[[2]string]*domain.StudentDocuments{
		{"alpha", "s1"}: {ID: "s1", Documents: []domain.Document{{ID: "d1", Name: "Identity", Size: "12 KB"}}},
		{"beta", "s1"}:  {ID: "s1", Documents: []domain.Document{{ID: "d1", Name: "Identity", Size: "12 KB"}}},
	}}
	s.Stores.StudentMedia = &mediaServiceStub{items: map[[3]string]domain.StudentMedia{}}
	return s
}

func studentMediaRequest(s *Server, method, centreID, studentID, documentID, body string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(method, "/", strings.NewReader(body))
	r.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	s.serveStudentMedia(w, r, centreID, studentID, documentID)
	return w
}

func studentMediaImage(t *testing.T, contentType string) []byte {
	t.Helper()
	var data bytes.Buffer
	var err error
	img := image.NewRGBA(image.Rect(0, 0, 2, 2))
	switch contentType {
	case "image/png":
		err = png.Encode(&data, img)
	case "image/jpeg":
		err = jpeg.Encode(&data, img, nil)
	case "image/gif":
		err = gif.Encode(&data, image.NewPaletted(img.Bounds(), color.Palette{color.Black, color.White}), nil)
	}
	if err != nil {
		t.Fatal(err)
	}
	return data.Bytes()
}

func studentMediaJSON(t *testing.T, data []byte, contentType string) string {
	t.Helper()
	body, err := json.Marshal(domain.StudentMedia{Data: data, ContentType: contentType})
	if err != nil {
		t.Fatal(err)
	}
	return string(body)
}

func TestStudentMediaLifecycle(t *testing.T) {
	for _, documentID := range []string{"", "d1"} {
		t.Run("document="+documentID, func(t *testing.T) {
			s := studentMediaTestServer()
			metadata, _ := s.Stores.StudentDocuments.Find(context.Background(), "alpha", "s1")
			before, _ := json.Marshal(metadata)
			if w := studentMediaRequest(s, "GET", "alpha", "s1", documentID, ""); w.Code != http.StatusNotFound {
				t.Fatalf("missing: %d %s", w.Code, w.Body.String())
			}
			for _, contentType := range []string{"image/png", "image/jpeg", "image/gif"} {
				data := studentMediaImage(t, contentType)
				body := studentMediaJSON(t, data, contentType)
				for _, method := range []string{"PUT", "GET"} {
					w := studentMediaRequest(s, method, "alpha", "s1", documentID, body)
					var media domain.StudentMedia
					if w.Code != http.StatusOK || json.Unmarshal(w.Body.Bytes(), &media) != nil || media.ContentType != contentType || !bytes.Equal(media.Data, data) || w.Header().Get("Content-Type") != "application/json" {
						t.Fatalf("%s: %d %s", method, w.Code, w.Body.String())
					}
				}
				if w := studentMediaRequest(s, "GET", "beta", "s1", documentID, ""); w.Code != http.StatusNotFound {
					t.Fatalf("centre isolation: %d %s", w.Code, w.Body.String())
				}
			}
			if w := studentMediaRequest(s, "DELETE", "alpha", "s1", documentID, ""); w.Code != http.StatusNoContent || w.Body.Len() != 0 {
				t.Fatalf("delete: %d %s", w.Code, w.Body.String())
			}
			for _, method := range []string{"GET", "DELETE"} {
				if w := studentMediaRequest(s, method, "alpha", "s1", documentID, ""); w.Code != http.StatusNotFound {
					t.Fatalf("deleted %s: %d %s", method, w.Code, w.Body.String())
				}
			}
			after, _ := json.Marshal(metadata)
			if !bytes.Equal(before, after) {
				t.Fatal("media lifecycle changed document metadata")
			}
		})
	}
}

func TestStudentMediaRequiresExistingMetadata(t *testing.T) {
	s := studentMediaTestServer()
	body := studentMediaJSON(t, studentMediaImage(t, "image/png"), "image/png")
	for _, key := range [][3]string{{"alpha", "missing", ""}, {"alpha", "s1", "missing"}, {"gamma", "s1", "d1"}} {
		for _, method := range []string{"GET", "PUT", "DELETE"} {
			if w := studentMediaRequest(s, method, key[0], key[1], key[2], body); w.Code != http.StatusNotFound {
				t.Fatalf("%s %v: %d %s", method, key, w.Code, w.Body.String())
			}
		}
	}
	if len(s.Stores.StudentMedia.(*mediaServiceStub).items) != 0 {
		t.Fatal("missing metadata created media")
	}
	w := studentMediaRequest(s, "POST", "alpha", "s1", "", body)
	if w.Code != http.StatusMethodNotAllowed || w.Header().Get("Allow") != "GET, PUT, DELETE" {
		t.Fatalf("unsupported method: %d %v", w.Code, w.Header())
	}
}

func TestStudentMediaValidation(t *testing.T) {
	validData := studentMediaImage(t, "image/png")
	valid := studentMediaJSON(t, validData, "image/png")
	oversizedPixels := bytes.Clone(validData)
	binary.BigEndian.PutUint32(oversizedPixels[16:20], 100_000)
	binary.BigEndian.PutUint32(oversizedPixels[20:24], 100_000)
	binary.BigEndian.PutUint32(oversizedPixels[29:33], crc32.ChecksumIEEE(oversizedPixels[12:29]))
	for name, body := range map[string]string{
		"unknown key":          strings.TrimSuffix(valid, "}") + `,"extra":true}`,
		"trailing object":      valid + `{}`,
		"trailing garbage":     valid + `garbage`,
		"invalid base64":       `{"data":"%%%","content_type":"image/png"}`,
		"missing data":         `{"content_type":"image/png"}`,
		"missing content type": studentMediaJSON(t, validData, ""),
		"null":                 `null`,
		"array":                `[]`,
		"empty":                `{}`,
		"mismatch":             studentMediaJSON(t, validData, "image/jpeg"),
		"svg":                  studentMediaJSON(t, []byte(`<svg xmlns="http://www.w3.org/2000/svg"/>`), "image/svg+xml"),
		"corrupt":              studentMediaJSON(t, validData[:33], "image/png"),
		"unknown format":       studentMediaJSON(t, []byte("not an image"), "image/png"),
		"oversized decoded":    studentMediaJSON(t, make([]byte, maxStudentMediaBytes+1), "image/png"),
		"oversized body":       valid + strings.Repeat(" ", int(maxStudentMediaBody)),
		"oversized pixels":     studentMediaJSON(t, oversizedPixels, "image/png"),
	} {
		t.Run(name, func(t *testing.T) {
			s := studentMediaTestServer()
			w := studentMediaRequest(s, "PUT", "alpha", "s1", "", body)
			if w.Code != http.StatusBadRequest || w.Header().Get("Content-Type") != "application/problem+json" {
				t.Fatalf("validation: %d %s", w.Code, w.Body.String())
			}
			if len(s.Stores.StudentMedia.(*mediaServiceStub).items) != 0 {
				t.Fatal("invalid media persisted")
			}
		})
	}
	for _, header := range []string{"", "text/plain", "image/png"} {
		r := httptest.NewRequest("PUT", "/", strings.NewReader(valid))
		r.Header.Set("Content-Type", header)
		w := httptest.NewRecorder()
		studentMediaTestServer().serveStudentMedia(w, r, "alpha", "s1", "")
		if w.Code != http.StatusBadRequest {
			t.Fatalf("Content-Type %q: %d", header, w.Code)
		}
	}
	r := httptest.NewRequest("PUT", "/", strings.NewReader(valid+strings.Repeat(" ", int(maxStudentMediaBody))))
	r.ContentLength = -1
	r.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	studentMediaTestServer().serveStudentMedia(w, r, "alpha", "s1", "")
	if w.Code != http.StatusBadRequest {
		t.Fatalf("chunked oversized body: %d", w.Code)
	}
}

func TestStudentMediaRoutesAuthorization(t *testing.T) {
	s := studentMediaTestServer()
	s.Stores.Centres.(*centreStore).items["gamma"] = &domain.Centre{ID: "gamma"}
	body := studentMediaJSON(t, studentMediaImage(t, "image/png"), "image/png")
	for _, suffix := range []string{"photo", "documents/d1/image"} {
		path := "/centres/alpha/students/s1/" + suffix
		for _, test := range []struct {
			method string
			path   string
			token  string
			status int
		}{
			{"PUT", path, "", http.StatusUnauthorized},
			{"PUT", "/centres/gamma/students/s1/" + suffix, "valid", http.StatusForbidden},
			{"PUT", "/centres/beta/students/s1/" + suffix, "valid", http.StatusForbidden},
			{"DELETE", "/centres/beta/students/s1/" + suffix, "valid", http.StatusForbidden},
			{"PUT", path, "valid", http.StatusOK},
			{"GET", path, "valid", http.StatusOK},
			{"GET", path + "?unexpected=true", "valid", http.StatusBadRequest},
			{"GET", "/centres/beta/students/s1/" + suffix, "valid", http.StatusNotFound},
			{"POST", path, "valid", http.StatusMethodNotAllowed},
			{"GET", path + "/extra", "valid", http.StatusNotFound},
			{"DELETE", path, "valid", http.StatusNoContent},
			{"GET", path, "valid", http.StatusNotFound},
		} {
			response := request(s, test.method, test.path, body, test.token)
			if response.Code != test.status {
				t.Errorf("%s %s: got %d want %d: %s", test.method, test.path, response.Code, test.status, response.Body.String())
			}
		}
	}
}

func TestStudentMediaMySQLLifecycle(t *testing.T) {
	dsn := os.Getenv("OMNISCIENCE_TEST_MYSQL_DSN")
	if dsn == "" {
		t.Skip("OMNISCIENCE_TEST_MYSQL_DSN is not configured")
	}
	config, err := driver.ParseDSN(dsn)
	if err != nil {
		t.Fatal(err)
	}
	admin, err := sql.Open("mysql", config.FormatDSN())
	if err != nil {
		t.Fatal(err)
	}
	defer admin.Close()
	name := fmt.Sprintf("omniscience_media_test_%d", time.Now().UnixNano())
	if _, err := admin.Exec("CREATE DATABASE `" + name + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"); err != nil {
		t.Fatal(err)
	}
	defer func() {
		if _, err := admin.Exec("DROP DATABASE `" + name + "`"); err != nil {
			t.Error(err)
		}
	}()
	config.DBName = name
	db := mysql.NewDB(config.FormatDSN())
	if err := db.Open(); err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	stores := mysql.NewStores(db)
	ctx := context.Background()
	for _, centreID := range []string{"alpha", "beta"} {
		if err := stores.Centres.Create(ctx, "", &domain.Centre{ID: centreID}); err != nil {
			t.Fatal(err)
		}
	}
	student := &domain.Student{Name: "Test"}
	if err := stores.Students.Create(ctx, "alpha", student); err != nil {
		t.Fatal(err)
	}
	documents := &domain.StudentDocuments{ID: student.ID, Documents: []domain.Document{{ID: "d1", Name: "Identity", Size: "12 KB"}, {ID: "d2"}}}
	if err := stores.StudentDocuments.Create(ctx, "alpha", documents); err != nil {
		t.Fatal(err)
	}
	media := &domain.StudentMedia{Data: studentMediaImage(t, "image/png"), ContentType: "image/png"}
	for _, documentID := range []string{"", "d1", "d2"} {
		for i := 0; i < 2; i++ {
			if err := stores.StudentMedia.Put(ctx, "alpha", student.ID, documentID, media); err != nil {
				t.Fatal(err)
			}
		}
		got, err := stores.StudentMedia.Find(ctx, "alpha", student.ID, documentID)
		if err != nil || !reflect.DeepEqual(got, media) {
			t.Fatalf("find %q: %+v %v", documentID, got, err)
		}
		if _, err := stores.StudentMedia.Find(ctx, "beta", student.ID, documentID); domain.ErrorCode(err) != domain.ENOTFOUND {
			t.Fatalf("centre isolation: %v", err)
		}
	}
	gotDocuments, err := stores.StudentDocuments.Find(ctx, "alpha", student.ID)
	if err != nil || !reflect.DeepEqual(gotDocuments, documents) {
		t.Fatalf("metadata changed: %+v %v", gotDocuments, err)
	}
	if err := stores.StudentMedia.Put(ctx, "alpha", student.ID, "unknown", media); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("missing document: %v", err)
	}
	documents.Documents = documents.Documents[:1]
	if err := stores.StudentDocuments.Replace(ctx, "alpha", documents); err != nil {
		t.Fatal(err)
	}
	if _, err := stores.StudentMedia.Find(ctx, "alpha", student.ID, "d1"); err != nil {
		t.Fatalf("retained metadata lost image: %v", err)
	}
	documents.Documents = append(documents.Documents, domain.Document{ID: "d2"})
	if err := stores.StudentDocuments.Replace(ctx, "alpha", documents); err != nil {
		t.Fatal(err)
	}
	if _, err := stores.StudentMedia.Find(ctx, "alpha", student.ID, "d2"); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("removed metadata resurrected image: %v", err)
	}
	if err := stores.StudentMedia.Delete(ctx, "alpha", student.ID, ""); err != nil {
		t.Fatal(err)
	}
	if err := stores.StudentMedia.Delete(ctx, "alpha", student.ID, ""); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("missing delete: %v", err)
	}
	if err := stores.StudentDocuments.Delete(ctx, "alpha", student.ID); err != nil {
		t.Fatal(err)
	}
	if err := stores.StudentDocuments.Create(ctx, "alpha", documents); err != nil {
		t.Fatal(err)
	}
	if _, err := stores.StudentMedia.Find(ctx, "alpha", student.ID, "d1"); domain.ErrorCode(err) != domain.ENOTFOUND {
		t.Fatalf("deleted metadata resurrected image: %v", err)
	}
	if err := stores.StudentMedia.Put(ctx, "alpha", student.ID, "", media); err != nil {
		t.Fatal(err)
	}
	if err := stores.Students.Delete(ctx, "alpha", student.ID); err != nil {
		t.Fatal(err)
	}
	connection, err := sql.Open("mysql", config.FormatDSN())
	if err != nil {
		t.Fatal(err)
	}
	defer connection.Close()
	for _, table := range []string{"student_photos", "student_document_images"} {
		var count int
		if err := connection.QueryRow("SELECT COUNT(*) FROM " + table).Scan(&count); err != nil || count != 0 {
			t.Fatalf("cascade %s: count=%d error=%v", table, count, err)
		}
	}
}
