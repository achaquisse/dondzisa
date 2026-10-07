package domain_test

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
	"time"

	"omniscience/domain"
)

func TestNewAuditEventsForCentreResource(t *testing.T) {
	actor := &domain.Actor{UserName: "Ana", Centres: []string{"matola"}, Method: http.MethodPut, IPAddress: "10.0.0.1", DeviceLabel: "Chrome · macOS"}
	now := time.Date(2026, 10, 7, 9, 30, 45, 0, time.UTC)
	before := &domain.Course{ID: "c1", Name: "Inglês"}
	after := &domain.Course{ID: "c1", Name: "Inglês II"}
	events := domain.NewAuditEvents(actor, domain.Change{Collection: domain.CollectionCourses, CentreID: "matola", ID: "c1", Before: before, After: after}, now)
	if len(events) != 1 {
		t.Fatalf("got %d events, want 1", len(events))
	}
	e := events[0]
	if e.OccurredAt != "2026-10-07T09:30:00" || e.Action != domain.ActionUpdate || e.ModuleLabel != "Cursos e turmas" || e.Description != "PUT courses/c1" || e.CentreID != "matola" {
		t.Errorf("unexpected event %+v", e)
	}
	if !strings.Contains(e.ValueBefore, `"Inglês"`) || !strings.Contains(e.ValueAfter, `"Inglês II"`) {
		t.Errorf("unexpected values %q %q", e.ValueBefore, e.ValueAfter)
	}
}

func TestNewAuditEventsForDeleteHasNoValueAfter(t *testing.T) {
	actor := &domain.Actor{Method: http.MethodDelete}
	events := domain.NewAuditEvents(actor, domain.Change{Collection: domain.CollectionPaidCharges, CentreID: "matola", ID: "s1-0", Before: &domain.PaidCharge{ID: "s1-0", Paid: true}}, time.Now())
	if len(events) != 1 || events[0].ValueAfter != "" || events[0].Action != domain.ActionDelete {
		t.Errorf("unexpected events %+v", events)
	}
}

func TestNewAuditEventsTruncatesValues(t *testing.T) {
	actor := &domain.Actor{Method: http.MethodPost}
	student := &domain.Student{ID: "s1", Name: strings.Repeat("a", 800)}
	events := domain.NewAuditEvents(actor, domain.Change{Collection: domain.CollectionStudents, CentreID: "matola", ID: "s1", After: student}, time.Now())
	if got := len([]rune(events[0].ValueAfter)); got != 500 {
		t.Errorf("value length %d, want 500", got)
	}
}

func TestAuditCentresForUsers(t *testing.T) {
	actor := &domain.Actor{Centres: []string{"matola", "maputo"}, Method: http.MethodPut}
	before := &domain.User{ID: "u2", CentreRoles: map[string]domain.Role{"maputo": domain.RoleProfessor}}
	after := &domain.User{ID: "u2", CentreRoles: map[string]domain.Role{"matola": domain.RoleProfessor, "beira": domain.RoleGestor}}
	got := domain.AuditCentres(actor, domain.Change{Collection: domain.CollectionUsers, ID: "u2", Before: before, After: after})
	if len(got) != 2 || got[0] != "maputo" || got[1] != "matola" {
		t.Errorf("got %v", got)
	}
	events := domain.NewAuditEvents(actor, domain.Change{Collection: domain.CollectionUsers, ID: "u2", Before: before, After: after}, time.Now())
	if len(events) != 2 || events[0].Action != domain.ActionPerm {
		t.Errorf("unexpected events %+v", events)
	}
}

func TestAuditCentresForCentres(t *testing.T) {
	actor := &domain.Actor{Centres: []string{"matola"}, Method: http.MethodPost}
	if got := domain.AuditCentres(actor, domain.Change{Collection: domain.CollectionCentres, ID: "beira"}); len(got) != 0 {
		t.Errorf("got %v, want none", got)
	}
	if got := domain.AuditCentres(actor, domain.Change{Collection: domain.CollectionCentres, ID: "matola"}); len(got) != 1 {
		t.Errorf("got %v, want matola", got)
	}
}

func TestNewAuditEventsWithoutActor(t *testing.T) {
	if events := domain.NewAuditEvents(nil, domain.Change{CentreID: "matola"}, time.Now()); events != nil {
		t.Errorf("got %v", events)
	}
}

func TestGradeJSON(t *testing.T) {
	tests := []struct{ in, out string }{
		{`{"id":"e1","grade":14.5}`, `{"id":"e1","grade":14.5}`},
		{`{"id":"e1","grade":"A"}`, `{"id":"e1","grade":"A"}`},
		{`{"id":"e1","grade":null}`, `{"id":"e1","grade":null}`},
	}
	for _, tt := range tests {
		var g domain.ExamGrade
		if err := json.Unmarshal([]byte(tt.in), &g); err != nil {
			t.Fatalf("unmarshal %s: %v", tt.in, err)
		}
		out, err := json.Marshal(&g)
		if err != nil {
			t.Fatal(err)
		}
		if string(out) != tt.out {
			t.Errorf("got %s, want %s", out, tt.out)
		}
	}
	var g domain.ExamGrade
	if err := json.Unmarshal([]byte(`{"grade":true}`), &g); err == nil {
		t.Error("expected an error for a boolean grade")
	}
}

func TestPrincipalRoles(t *testing.T) {
	p := &domain.Principal{Centres: []domain.CentreAccess{{ID: "matola", Role: domain.RoleGestor}, {ID: "maputo", Role: domain.RoleProfessor}}}
	if role, ok := p.RoleIn("maputo"); !ok || role != domain.RoleProfessor {
		t.Errorf("got %s %v", role, ok)
	}
	if _, ok := p.RoleIn("beira"); ok {
		t.Error("unexpected role in beira")
	}
	if got := p.RolesIn(domain.Organisation); len(got) != 2 {
		t.Errorf("got %v", got)
	}
	if got := p.RolesIn("matola"); len(got) != 1 || got[0] != domain.RoleGestor {
		t.Errorf("got %v", got)
	}
}

func TestErrorHelpers(t *testing.T) {
	err := domain.Errorf(domain.ENOTFOUND, "course %s not found", "c1")
	if domain.ErrorCode(err) != domain.ENOTFOUND || domain.ErrorMessage(err) != "course c1 not found" {
		t.Errorf("got %s %s", domain.ErrorCode(err), domain.ErrorMessage(err))
	}
	if domain.ErrorCode(nil) != "" {
		t.Error("nil error must have no code")
	}
}
