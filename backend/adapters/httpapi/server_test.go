package httpapi

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	"image/png"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"omniscience/adapters/tesseract"
	"omniscience/domain"
)

type verifierStub struct{}

func (verifierStub) Verify(_ context.Context, token string) (*domain.IdentityToken, error) {
	if token != "valid" {
		return nil, domain.Errorf(domain.EUNAUTHORIZED, "Invalid token")
	}
	return &domain.IdentityToken{Email: "test@example.com", IssuedAt: time.Unix(1, 0), ExpiresAt: time.Unix(100, 0)}, nil
}

type principalStub struct{ records int }

func (p *principalStub) FindPrincipal(context.Context, *domain.IdentityToken) (*domain.Principal, error) {
	return &domain.Principal{ID: "u1", Name: "Test", Email: "test@example.com", Centres: []domain.CentreAccess{{ID: "alpha", Role: domain.RoleGestor}, {ID: "beta", Role: domain.RoleProfessor}}}, nil
}

func (p *principalStub) RecordSignIn(context.Context, *domain.SignIn) error {
	p.records++
	return nil
}

type centreStore struct{ items map[string]*domain.Centre }

func (s *centreStore) Find(_ context.Context, _, id string) (*domain.Centre, error) {
	if value := s.items[id]; value != nil {
		return value, nil
	}
	return nil, domain.Errorf(domain.ENOTFOUND, "Not found")
}
func (s *centreStore) List(context.Context, string, domain.Range) ([]*domain.Centre, int, error) {
	items := make([]*domain.Centre, 0, len(s.items))
	for _, value := range s.items {
		items = append(items, value)
	}
	return items, len(items), nil
}
func (s *centreStore) Create(_ context.Context, _ string, item *domain.Centre) error {
	if s.items[item.ID] != nil {
		return domain.Errorf(domain.ECONFLICT, "Already exists")
	}
	s.items[item.ID] = item
	return nil
}
func (s *centreStore) Replace(_ context.Context, _ string, item *domain.Centre) error {
	if s.items[item.ID] == nil {
		return domain.Errorf(domain.ENOTFOUND, "Not found")
	}
	s.items[item.ID] = item
	return nil
}
func (s *centreStore) Delete(_ context.Context, _, id string) error {
	if s.items[id] == nil {
		return domain.Errorf(domain.ENOTFOUND, "Not found")
	}
	delete(s.items, id)
	return nil
}

type roomStoreStub struct {
	domain.Store[domain.Room]
	items []*domain.Room
}

func (s *roomStoreStub) List(_ context.Context, centreID string, _ domain.Range) ([]*domain.Room, int, error) {
	if centreID != "alpha" {
		return nil, 0, domain.Errorf(domain.ENOTFOUND, "Not found")
	}
	return s.items, len(s.items), nil
}

type classStoreStub struct {
	domain.Store[domain.Class]
	items map[string]*domain.Class
}

func (s *classStoreStub) List(_ context.Context, _ string, _ domain.Range) ([]*domain.Class, int, error) {
	items := make([]*domain.Class, 0, len(s.items))
	for _, item := range s.items {
		copy := *item
		items = append(items, &copy)
	}
	return items, len(items), nil
}

func (s *classStoreStub) Find(_ context.Context, _, id string) (*domain.Class, error) {
	if item := s.items[id]; item != nil {
		copy := *item
		return &copy, nil
	}
	return nil, domain.Errorf(domain.ENOTFOUND, "Not found")
}

func (s *classStoreStub) Create(_ context.Context, _ string, item *domain.Class) error {
	item.ID = "t2"
	s.items[item.ID] = item
	return nil
}

func (s *classStoreStub) Replace(_ context.Context, _ string, item *domain.Class) error {
	s.items[item.ID] = item
	return nil
}

func testServer() (*Server, *principalStub) {
	principal := new(principalStub)
	stores := &domain.Stores{Centres: &centreStore{items: map[string]*domain.Centre{"alpha": {ID: "alpha", Name: "Alpha"}, "beta": {ID: "beta", Name: "Beta"}}}}
	return New(stores, verifierStub{}, principal, nil, nil), principal
}

func request(s *Server, method, path, body, token string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	response := httptest.NewRecorder()
	s.ServeHTTP(response, req)
	return response
}

func TestAuthenticationAndSelf(t *testing.T) {
	s, principal := testServer()
	for _, token := range []string{"", "invalid"} {
		response := request(s, "GET", "/users/self", "", token)
		if response.Code != http.StatusUnauthorized || response.Header().Get("Content-Type") != "application/problem+json" {
			t.Fatalf("token %q: %d %s", token, response.Code, response.Body.String())
		}
	}
	response := request(s, "GET", "/users/self", "", "valid")
	if response.Code != http.StatusOK || principal.records != 1 || response.Header().Get("X-Flow-ID") == "" {
		t.Fatalf("self: %d %s", response.Code, response.Body.String())
	}
	var self domain.Principal
	if err := json.Unmarshal(response.Body.Bytes(), &self); err != nil || self.Email != "test@example.com" {
		t.Fatalf("self body: %s %v", response.Body.String(), err)
	}
}

func TestCORS(t *testing.T) {
	s, principal := testServer()
	for _, tc := range []struct {
		origin  string
		allowed bool
	}{
		{"http://localhost:5173", true},
		{"https://localhost", true},
		{"https://app.omniscience.co.mz", true},
		{"https://dev.app.omniscience.co.mz", true},
		{"https://omniscience.co.mz", false},
		{"http://app.omniscience.co.mz", false},
		{"https://app.omniscience.co.mz.evil.com", false},
		{"https://localhost.evil.com", false},
		{"https://user@app.omniscience.co.mz", false},
		{"null", false},
		{"", false},
	} {
		req := httptest.NewRequest(http.MethodOptions, "/users/self", nil)
		if tc.origin != "" {
			req.Header.Set("Origin", tc.origin)
		}
		req.Header.Set("Access-Control-Request-Method", "GET")
		req.Header.Set("Access-Control-Request-Headers", "authorization,x-flow-id")
		response := httptest.NewRecorder()
		s.ServeHTTP(response, req)
		if tc.allowed {
			if response.Code != http.StatusNoContent || response.Header().Get("Access-Control-Allow-Origin") != tc.origin || response.Header().Get("Access-Control-Allow-Methods") == "" || !strings.Contains(response.Header().Get("Access-Control-Allow-Headers"), "Authorization") || response.Header().Get("Vary") != "Origin" {
				t.Errorf("allowed origin %q: status %d, headers %v", tc.origin, response.Code, response.Header())
			}
		} else if response.Header().Get("Access-Control-Allow-Origin") != "" || response.Code == http.StatusNoContent {
			t.Errorf("disallowed origin %q: status %d, headers %v", tc.origin, response.Code, response.Header())
		}
	}
	if principal.records != 0 {
		t.Fatalf("preflight authenticated %d times", principal.records)
	}

	for _, token := range []string{"", "valid"} {
		req := httptest.NewRequest(http.MethodGet, "/users/self", nil)
		req.Header.Set("Origin", "http://localhost:5173")
		if token != "" {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		response := httptest.NewRecorder()
		s.ServeHTTP(response, req)
		if response.Header().Get("Access-Control-Allow-Origin") != "http://localhost:5173" || !strings.Contains(response.Header().Get("Access-Control-Expose-Headers"), "X-Flow-ID") {
			t.Errorf("GET with token %q: missing CORS response headers: %v", token, response.Header())
		}
	}
}

func TestCRUDAndAuthorization(t *testing.T) {
	s, _ := testServer()
	for _, tc := range []struct {
		method, path, body string
		want               int
	}{
		{"GET", "/centres/alpha", "", 200},
		{"POST", "/centres", `{"id":"gamma","name":"Gamma"}`, 201},
		{"GET", "/centres/gamma", "", 403},
		{"PUT", "/centres/beta", `{"name":"Blocked"}`, 403},
		{"POST", "/centres", `{"id":"gamma","name":"Gamma"}`, 409},
		{"PUT", "/centres/missing", `{"name":"Missing"}`, 404},
		{"PUT", "/centres/alpha", `{"id":"beta"}`, 400},
		{"PATCH", "/centres/alpha", `{"name":"Updated"}`, 200},
		{"DELETE", "/centres/alpha", "", 204},
		{"GET", "/centres/alpha", "", 404},
		{"POST", "/centres/beta/students", `{}`, 403},
		{"GET", "/centres/beta/not-a-resource", "", 404},
		{"GET", "/api/centres", "", 404},
		{"GET", "/api/users/self", "", 404},
	} {
		response := request(s, tc.method, tc.path, tc.body, "valid")
		if response.Code != tc.want {
			t.Errorf("%s %s: got %d want %d: %s", tc.method, tc.path, response.Code, tc.want, response.Body.String())
		}
	}
	response := request(s, "GET", "/centres", "", "valid")
	var page struct {
		Total int             `json:"total"`
		Items []domain.Centre `json:"items"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &page); err != nil || page.Total != 1 || len(page.Items) != 1 || page.Items[0].ID != "beta" {
		t.Fatalf("centres must be limited to accessible tenants: %+v %v", page, err)
	}
}

func TestClassCapacityFollowsRoom(t *testing.T) {
	s, _ := testServer()
	capacity := 24
	rooms := &roomStoreStub{items: []*domain.Room{{ID: "room1", Name: "Sala 1", Capacity: &capacity}}}
	classes := &classStoreStub{items: map[string]*domain.Class{
		"t1": {ID: "t1", Name: "First", Room: "Sala 1", Capacity: new(int)},
	}}
	s.Stores.Rooms = rooms
	s.Stores.Classes = classes
	s.routes[domain.CollectionClasses] = resourceRoute(domain.CollectionClasses, true, false, s, classes)

	check := func(method, path, body string, wantStatus, wantCapacity int) string {
		t.Helper()
		response := request(s, method, path, body, "valid")
		if response.Code != wantStatus {
			t.Fatalf("%s %s: %d %s", method, path, response.Code, response.Body.String())
		}
		var item domain.Class
		if err := json.Unmarshal(response.Body.Bytes(), &item); err != nil || item.Capacity == nil || *item.Capacity != wantCapacity {
			t.Fatalf("%s %s: class %+v, error %v", method, path, item, err)
		}
		return item.ID
	}

	path := "/centres/alpha/classes"
	response := request(s, http.MethodGet, path, "", "valid")
	var page struct {
		Items []domain.Class `json:"items"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &page); err != nil || len(page.Items) != 1 || page.Items[0].Capacity == nil || *page.Items[0].Capacity != 24 {
		t.Fatalf("class list: %s %v", response.Body.String(), err)
	}
	check(http.MethodGet, path+"/t1", "", http.StatusOK, 24)
	created := check(http.MethodPost, path, `{"name":"Second","room":"Sala 1","capacity":1,"teacher_name":"Ana","teacher_id":"u1"}`, http.StatusCreated, 24)
	if classes.items[created].TeacherID != "u1" {
		t.Fatalf("created class lost teacher identity: %+v", classes.items[created])
	}
	check(http.MethodPatch, path+"/"+created, `{"capacity":1}`, http.StatusOK, 24)
	if classes.items[created].TeacherID != "u1" {
		t.Fatalf("updated class lost teacher identity: %+v", classes.items[created])
	}
	capacity = 30
	check(http.MethodGet, path+"/"+created, "", http.StatusOK, 30)
}

type scanReaderStub struct{ calls int }

func (s *scanReaderStub) Read(_ context.Context, _ string, _ []domain.DocumentImage) (*domain.DocumentReading, error) {
	s.calls++
	name := "Ana"
	return &domain.DocumentReading{Fields: domain.DocumentScanFields{FirstName: &name}, Confidence: 0.9}, nil
}

func TestDocumentScans(t *testing.T) {
	s, _ := testServer()
	reader := new(scanReaderStub)
	s.Scans = domain.ScanService{Reader: reader}
	var pngData bytes.Buffer
	if err := png.Encode(&pngData, image.NewRGBA(image.Rect(0, 0, 1, 1))); err != nil {
		t.Fatal(err)
	}
	encoded := base64.StdEncoding.EncodeToString(pngData.Bytes())
	body := `{"document_type":"bi","pages":[{"side":"front","content_type":"image/png","data":"` + encoded + `"}]}`
	for _, tc := range []struct {
		method, path, body, token string
		want                      int
	}{
		{"POST", "/centres/alpha/document-scans", body, "valid", 200},
		{"POST", "/centres/alpha/document-scans?extra=yes", body, "valid", 400},
		{"POST", "/centres/alpha/document-scans", `{"document_type":"bi","pages":[],"extra":1}`, "valid", 400},
		{"POST", "/centres/alpha/document-scans", `{"document_type":"bi","pages":[{"side":"front","content_type":"image/png","data":"Z2FyYmFnZQ=="}]}`, "valid", 422},
		{"GET", "/centres/alpha/document-scans", "", "valid", 405},
		{"POST", "/centres/beta/document-scans", body, "valid", 403},
		{"POST", "/centres/unknown/document-scans", body, "valid", 404},
		{"POST", "/centres/alpha/document-scans", body, "", 401},
	} {
		response := request(s, tc.method, tc.path, tc.body, tc.token)
		if response.Code != tc.want {
			t.Errorf("%s %s: %d want %d: %s", tc.method, tc.path, response.Code, tc.want, response.Body.String())
		}
		if tc.want == 200 {
			var scan domain.DocumentScan
			if err := json.Unmarshal(response.Body.Bytes(), &scan); err != nil || scan.ExtractedFields != 1 || scan.Pages[0].SizeBytes != pngData.Len() || response.Header().Get("X-Flow-ID") == "" {
				t.Errorf("scan response: %+v %v", scan, err)
			}
		}
		if tc.want == 422 && !strings.Contains(response.Body.String(), "/problems/unreadable-document") {
			t.Errorf("unreadable response: %s", response.Body.String())
		}
	}
	if reader.calls != 1 {
		t.Errorf("reader called %d times", reader.calls)
	}
}

func TestDocumentScansBIImageResponse(t *testing.T) {
	path, err := exec.LookPath("tesseract")
	if err != nil {
		t.Skip("Tesseract is not installed")
	}
	available, err := exec.Command(path, "--list-langs").Output()
	if err != nil || !strings.Contains(string(available), "\npor\n") || !strings.Contains(string(available), "\neng\n") {
		t.Skip("Portuguese and English Tesseract models are required")
	}
	input := domain.DocumentScanRequest{DocumentType: domain.DocumentBI}
	for _, side := range []string{domain.SideFront, domain.SideBack} {
		data, err := os.ReadFile(filepath.Join("..", "..", ".testdata", "ac-bi-"+side+".png"))
		if os.IsNotExist(err) {
			t.Skip("local BI image samples are not available")
		}
		if err != nil {
			t.Fatal(err)
		}
		input.Pages = append(input.Pages, domain.DocumentScanPageInput{Side: side, ContentType: "image/png", Data: base64.StdEncoding.EncodeToString(data)})
	}
	body, err := json.Marshal(input)
	if err != nil {
		t.Fatal(err)
	}
	if path := os.Getenv("DOCUMENT_SCAN_TEST_PAYLOAD"); path != "" {
		body, err = os.ReadFile(path)
		if err != nil {
			t.Fatal(err)
		}
	}
	s, _ := testServer()
	s.Scans = domain.ScanService{Reader: &tesseract.DocumentReader{Path: path, Languages: "por+eng"}}
	response := request(s, http.MethodPost, "/centres/alpha/document-scans", string(body), "valid")
	if response.Code != http.StatusOK {
		t.Fatalf("document scan status: %d: %s", response.Code, response.Body.String())
	}
	var result domain.DocumentScan
	if err := json.Unmarshal(response.Body.Bytes(), &result); err != nil {
		t.Fatal(err)
	}
	if result.Fields.Birthplace == nil || *result.Fields.Birthplace != "Maputo" {
		t.Errorf("API birthplace: %v, want Maputo", result.Fields.Birthplace)
	}
	if result.Fields.IssuedOn == nil || *result.Fields.IssuedOn != "2025-02-14" {
		t.Errorf("API issued_on: %v, want 2025-02-14", result.Fields.IssuedOn)
	}
}

func TestServerErrorsLogCausesWithoutExposingThem(t *testing.T) {
	var log bytes.Buffer
	previous := slog.Default()
	slog.SetDefault(slog.New(slog.NewJSONHandler(&log, nil)))
	t.Cleanup(func() { slog.SetDefault(previous) })

	response := httptest.NewRecorder()
	response.Header().Set("X-Flow-ID", "scan-123")
	writeError(response, fmt.Errorf("vision OCR request failed: %w", errors.New("permission denied")))
	if response.Code != http.StatusInternalServerError || strings.Contains(response.Body.String(), "permission denied") {
		t.Fatalf("server response: %d %s", response.Code, response.Body.String())
	}
	var entry struct {
		Level     string `json:"level"`
		Error     string `json:"error"`
		RootCause string `json:"root_cause"`
		FlowID    string `json:"flow_id"`
		Status    int    `json:"status"`
	}
	if err := json.Unmarshal(log.Bytes(), &entry); err != nil || entry.Level != "ERROR" || entry.Error != "vision OCR request failed: permission denied" || entry.RootCause != "permission denied" || entry.FlowID != "scan-123" || entry.Status != 500 {
		t.Fatalf("error log: %s (%v)", log.String(), err)
	}

	log.Reset()
	s, _ := testServer()
	response = request(s, http.MethodPost, "/centres/alpha/document-scans", `{"document_type":"bi","pages":[{"side":"front","content_type":"image/png","data":"AAAA"}]}`, "valid")
	if response.Code != 500 || !strings.Contains(log.String(), "document scan service is not configured") || strings.Contains(response.Body.String(), "document scan service") {
		t.Fatalf("unconfigured scan: %d %s (log: %s)", response.Code, response.Body.String(), log.String())
	}

	log.Reset()
	response = httptest.NewRecorder()
	problem(response, http.StatusServiceUnavailable, "Service Unavailable", "Upstream unavailable", "")
	if response.Code != http.StatusServiceUnavailable || !strings.Contains(log.String(), `"status":503`) || !strings.Contains(log.String(), `"detail":"Upstream unavailable"`) {
		t.Fatalf("direct server error: %d (log: %s)", response.Code, log.String())
	}
}

func TestRequestLogsNamedRoutes(t *testing.T) {
	var log bytes.Buffer
	previous := slog.Default()
	slog.SetDefault(slog.New(slog.NewJSONHandler(&log, nil)))
	t.Cleanup(func() { slog.SetDefault(previous) })

	s, _ := testServer()
	for _, tc := range []struct {
		path, route string
	}{
		{"/centres", "/centres"},
		{"/centres/alpha", "/centres/{id}"},
		{"/users/self", "/users/{id}"},
		{"/centres/alpha/students", "/centres/{centreID}/students"},
		{"/centres/alpha/students/one", "/centres/{centreID}/students/{id}"},
		{"/centres/alpha/classes/one/students", "/centres/{centreID}/classes/{id}/students"},
		{"/centres/alpha/dashboard", "/centres/{centreID}/dashboard"},
		{"/not-a-resource", "unmatched"},
	} {
		log.Reset()
		request(s, http.MethodGet, tc.path, "", "")
		var entry struct {
			Route string `json:"route"`
		}
		if err := json.Unmarshal(log.Bytes(), &entry); err != nil || entry.Route != tc.route {
			t.Errorf("%s: route %q, want %q (error: %v)", tc.path, entry.Route, tc.route, err)
		}
	}
}

func TestPaginationAndQueryValidation(t *testing.T) {
	s, _ := testServer()
	response := request(s, "GET", "/centres?offset=1&limit=1", "", "valid")
	if response.Code != 200 {
		t.Fatalf("page: %d %s", response.Code, response.Body.String())
	}
	var result struct {
		Total int             `json:"total"`
		Items []domain.Centre `json:"items"`
		Next  string          `json:"next"`
		Prev  string          `json:"prev"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &result); err != nil || result.Total != 2 || len(result.Items) != 1 || result.Prev == "" || result.Next != "" {
		t.Fatalf("page: %+v %v", result, err)
	}
	for _, query := range []string{"limit=0", "offset=-1", "unknown=yes", "sort=name", "limit=1&limit=2"} {
		response := request(s, "GET", "/centres?"+query, "", "valid")
		if response.Code != 400 {
			t.Errorf("query %s: got %d", query, response.Code)
		}
	}
}
