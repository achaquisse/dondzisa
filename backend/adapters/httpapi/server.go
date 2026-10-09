package httpapi

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"net/url"
	"omniscience/domain"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
)

type Server struct {
	Stores      *domain.Stores
	Verifier    domain.TokenVerifier
	Principals  domain.PrincipalService
	Idempotency domain.IdempotencyService
	Data        domain.CentreDataService
	Scans       domain.DocumentScanService
	Now         func() time.Time
	routes      map[string]route
	handler     http.Handler
}

type principalKey struct{}

type route struct {
	scoped   bool
	readOnly bool
	serve    func(http.ResponseWriter, *http.Request, string, string, string)
}

func New(stores *domain.Stores, verifier domain.TokenVerifier, principals domain.PrincipalService, idempotency domain.IdempotencyService, data domain.CentreDataService) *Server {
	s := &Server{Stores: stores, Verifier: verifier, Principals: principals, Idempotency: idempotency, Data: data, Now: time.Now}
	s.routes = map[string]route{
		domain.CollectionCentres:               resourceRoute(domain.CollectionCentres, false, false, s, stores.Centres),
		domain.CollectionRoles:                 resourceRoute(domain.CollectionRoles, false, true, s, stores.Roles),
		domain.CollectionUsers:                 resourceRoute(domain.CollectionUsers, false, false, s, stores.Users),
		domain.CollectionSignIns:               resourceRoute(domain.CollectionSignIns, false, true, s, stores.SignIns),
		domain.CollectionUserInvitations:       resourceRoute(domain.CollectionUserInvitations, true, false, s, stores.UserInvitations),
		domain.CollectionAuditEvents:           resourceRoute(domain.CollectionAuditEvents, true, true, s, stores.AuditEvents),
		domain.CollectionCourses:               resourceRoute(domain.CollectionCourses, true, false, s, stores.Courses),
		domain.CollectionRooms:                 resourceRoute(domain.CollectionRooms, true, false, s, stores.Rooms),
		domain.CollectionClasses:               resourceRoute(domain.CollectionClasses, true, false, s, stores.Classes),
		domain.CollectionStudents:              resourceRoute(domain.CollectionStudents, true, false, s, stores.Students),
		domain.CollectionExpenses:              resourceRoute(domain.CollectionExpenses, true, false, s, stores.Expenses),
		domain.CollectionRecurringExpenses:     resourceRoute(domain.CollectionRecurringExpenses, true, false, s, stores.RecurringExpenses),
		domain.CollectionStudentEnrollments:    resourceRoute(domain.CollectionStudentEnrollments, true, false, s, stores.StudentEnrollments),
		domain.CollectionAttendanceMarks:       resourceRoute(domain.CollectionAttendanceMarks, true, false, s, stores.AttendanceMarks),
		domain.CollectionGradeEntries:          resourceRoute(domain.CollectionGradeEntries, true, false, s, stores.GradeEntries),
		domain.CollectionContinuousAssessments: resourceRoute(domain.CollectionContinuousAssessments, true, false, s, stores.ContinuousAssessments),
		domain.CollectionExamGrades:            resourceRoute(domain.CollectionExamGrades, true, false, s, stores.ExamGrades),
		domain.CollectionPaidCharges:           resourceRoute(domain.CollectionPaidCharges, true, false, s, stores.PaidCharges),
		domain.CollectionChargeReceipts:        resourceRoute(domain.CollectionChargeReceipts, true, false, s, stores.ChargeReceipts),
		domain.CollectionWaivedCharges:         resourceRoute(domain.CollectionWaivedCharges, true, false, s, stores.WaivedCharges),
		domain.CollectionPaymentReversals:      resourceRoute(domain.CollectionPaymentReversals, true, false, s, stores.PaymentReversals),
		domain.CollectionReceiptCounters:       resourceRoute(domain.CollectionReceiptCounters, true, false, s, stores.ReceiptCounters),
		domain.CollectionStudentDocuments:      resourceRoute(domain.CollectionStudentDocuments, true, false, s, stores.StudentDocuments),
		domain.CollectionClassCancellations:    resourceRoute(domain.CollectionClassCancellations, true, false, s, stores.ClassCancellations),
	}
	router := chi.NewRouter()
	router.Use(requestObservability)
	router.Use(allowCORS)
	router.NotFound(s.dispatch)
	for name, resource := range s.routes {
		path := "/" + name
		if resource.scoped {
			path = "/centres/{centreID}" + path
		}
		router.HandleFunc(path, s.dispatch)
		router.HandleFunc(path+"/{id}", s.dispatch)
	}
	router.HandleFunc("/centres/{centreID}/tuition-charges", s.dispatch)
	router.HandleFunc("/centres/{centreID}/tuition-charges/{id}", s.dispatch)
	router.HandleFunc("/centres/{centreID}/dashboard", s.dispatch)
	router.HandleFunc("/centres/{centreID}/reports/{id}", s.dispatch)
	router.HandleFunc("/centres/{centreID}/document-scans", s.dispatch)
	router.HandleFunc("/centres/{centreID}/classes/{id}/students", s.dispatch)
	router.HandleFunc("/centres/{centreID}/students/{id}/photo", s.dispatch)
	router.HandleFunc("/centres/{centreID}/students/{id}/documents/{documentID}/image", s.dispatch)
	router.HandleFunc("/centres/{centreID}/students/{id}/attendance-history", s.dispatch)
	router.HandleFunc("/centres/{centreID}/students/{id}/academic-history", s.dispatch)
	s.handler = router
	return s
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	s.handler.ServeHTTP(w, r)
}

func allowCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin != "" {
			w.Header().Add("Vary", "Origin")
		}
		if allowedOrigin(origin) {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Expose-Headers", "Location, X-Flow-ID")
			if r.Method == http.MethodOptions && r.Header.Get("Access-Control-Request-Method") != "" {
				w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE")
				w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type, Idempotency-Key, X-Flow-ID")
				w.WriteHeader(http.StatusNoContent)
				return
			}
		}
		next.ServeHTTP(w, r)
	})
}

func allowedOrigin(origin string) bool {
	u, err := url.Parse(origin)
	if err != nil || u.User != nil || u.Host == "" || u.Path != "" || u.RawQuery != "" || u.Fragment != "" {
		return false
	}
	host := u.Hostname()
	if host == "localhost" {
		return u.Scheme == "http" || u.Scheme == "https"
	}
	return u.Scheme == "https" && strings.HasSuffix(host, ".omniscience.co.mz") && host != ".omniscience.co.mz"
}

func (s *Server) dispatch(w http.ResponseWriter, r *http.Request) {
	flow := r.Header.Get("X-Flow-ID")
	if flow == "" || len(flow) > 128 || strings.ContainsAny(flow, "\r\n") {
		var id [16]byte
		if _, err := rand.Read(id[:]); err != nil {
			writeError(w, fmt.Errorf("generate flow ID: %w", err))
			return
		}
		flow = hex.EncodeToString(id[:])
	}
	w.Header().Set("X-Flow-ID", flow)
	path := strings.TrimPrefix(r.URL.Path, "/")
	if strings.HasSuffix(path, "/") || strings.Contains(path, "//") {
		problem(w, http.StatusNotFound, "Not Found", "", "")
		return
	}
	parts := strings.Split(path, "/")
	self := len(parts) == 2 && parts[0] == "users" && parts[1] == "self"
	centreID := domain.Organisation
	rest := parts
	if len(parts) >= 3 && parts[0] == "centres" {
		centreID, rest = parts[1], parts[2:]
	}
	resource, id := "", ""
	if len(rest) >= 1 {
		resource = rest[0]
	}
	if len(rest) == 2 {
		id = rest[1]
	}
	classStudents := centreID != domain.Organisation && len(rest) == 3 && rest[0] == "classes" && rest[2] == "students"
	studentMedia := centreID != domain.Organisation && resource == "students" && ((len(rest) == 3 && rest[2] == "photo") || (len(rest) == 5 && rest[2] == "documents" && rest[4] == "image"))
	studentHistory := centreID != domain.Organisation && resource == "students" && len(rest) == 3 && (rest[2] == "attendance-history" || rest[2] == "academic-history")
	studentProfile := studentMedia || studentHistory
	derived := centreID != domain.Organisation && (resource == "tuition-charges" || resource == "dashboard" || resource == "reports" || resource == "document-scans" || classStudents)
	route, found := s.routes[resource]
	if !self && !derived && !studentProfile && (!found || route.scoped != (centreID != domain.Organisation) || len(rest) > 2 || id == "" && len(rest) == 2) {
		problem(w, http.StatusNotFound, "Not Found", "", "")
		return
	}
	if derived && !((classStudents && len(rest) == 3) || (resource == "tuition-charges" && len(rest) <= 2) || (resource == "dashboard" && len(rest) == 1) || (resource == "reports" && len(rest) == 2) || (resource == "document-scans" && len(rest) == 1)) {
		problem(w, http.StatusNotFound, "Not Found", "", "")
		return
	}
	if s.Verifier == nil || s.Principals == nil {
		writeError(w, fmt.Errorf("token verifier or principal service is not configured"))
		return
	}
	authorization := strings.Fields(r.Header.Get("Authorization"))
	if len(authorization) != 2 || !strings.EqualFold(authorization[0], "Bearer") || authorization[1] == "" {
		problem(w, http.StatusUnauthorized, "Unauthorized", "Bearer token required.", "/problems/invalid-credential")
		return
	}
	identity, err := s.Verifier.Verify(r.Context(), authorization[1])
	if err != nil {
		if domain.ErrorCode(err) == domain.EUNAUTHORIZED {
			problem(w, http.StatusUnauthorized, "Unauthorized", "Invalid Google ID token.", "/problems/invalid-credential")
		} else {
			writeError(w, err)
		}
		return
	}
	principal, err := s.Principals.FindPrincipal(r.Context(), identity)
	if err != nil {
		if domain.ErrorCode(err) == domain.EFORBIDDEN {
			problem(w, http.StatusForbidden, "Forbidden", domain.ErrorMessage(err), "/problems/user-not-associated")
		} else {
			writeError(w, err)
		}
		return
	}
	fingerprint := sha256.Sum256([]byte(authorization[1]))
	now := s.Now()
	if err := s.Principals.RecordSignIn(r.Context(), &domain.SignIn{UserID: principal.ID, UserName: principal.Name, Email: principal.Email, SignedInAt: domain.FormatLocalMinute(now), TokenFingerprint: hex.EncodeToString(fingerprint[:]), TokenIssuedAt: domain.FormatUTC(identity.IssuedAt), TokenExpiresAt: domain.FormatUTC(identity.ExpiresAt)}); err != nil {
		writeError(w, err)
		return
	}
	if self {
		if r.Method != http.MethodGet {
			methodNotAllowed(w, "GET")
			return
		}
		respond(w, http.StatusOK, principal)
		return
	}
	accessID := centreID
	if centreID == domain.Organisation && resource == domain.CollectionCentres && id != "" {
		accessID = id
	}
	if accessID != domain.Organisation {
		if _, err := s.Stores.Centres.Find(r.Context(), domain.Organisation, accessID); err != nil {
			writeError(w, err)
			return
		}
		if _, ok := principal.RoleIn(accessID); !ok {
			problem(w, http.StatusForbidden, "Centre access denied", "The account has no role in this learning centre.", "/problems/centre-access-denied")
			return
		}
	}
	if studentHistory || route.readOnly || derived && resource != "document-scans" {
		if r.Method != http.MethodGet {
			methodNotAllowed(w, "GET")
			return
		}
	}
	if resource == "document-scans" && r.Method != http.MethodPost {
		methodNotAllowed(w, "POST")
		return
	}
	if !permitted(principal.RolesIn(accessID), resourceName(resource, classStudents), r.Method != http.MethodGet) {
		problem(w, http.StatusForbidden, "Role not permitted", "The account does not have the required role.", "/problems/role-not-permitted")
		return
	}
	actor := &domain.Actor{UserID: principal.ID, UserName: principal.Name, Centres: principal.CentreIDs(), Method: r.Method, DeviceLabel: r.UserAgent(), IPAddress: clientIP(r.RemoteAddr)}
	r = r.WithContext(domain.NewContextWithActor(context.WithValue(r.Context(), principalKey{}, principal), actor))
	if studentMedia {
		documentID := ""
		if len(rest) == 5 {
			documentID = rest[3]
		}
		s.serveStudentMedia(w, r, centreID, rest[1], documentID)
		return
	}
	if studentHistory {
		s.serveStudentHistory(w, r, centreID, rest[1], rest[2])
		return
	}
	if derived {
		s.serveDerived(w, r, centreID, rest)
		return
	}
	route.serve(w, r, centreID, id, resource)
}
