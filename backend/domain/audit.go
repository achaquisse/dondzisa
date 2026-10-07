package domain

import (
	"encoding/json"
	"fmt"
	"net/http"
	"slices"
	"time"
	"unicode/utf8"
)

const (
	ActionCreate = "create"
	ActionUpdate = "update"
	ActionDelete = "delete"
	ActionCancel = "cancel"
	ActionPay    = "pay"
	ActionLogin  = "login"
	ActionExport = "export"
	ActionPerm   = "perm"
)

const maxAuditValueLength = 500

type AuditEvent struct {
	ID          string `json:"id"`
	OccurredAt  string `json:"occurred_at,omitempty"`
	UserName    string `json:"user_name,omitempty"`
	Action      string `json:"action,omitempty"`
	ModuleLabel string `json:"module_label,omitempty"`
	Description string `json:"description,omitempty"`
	CentreID    string `json:"centre_id,omitempty"`
	ValueBefore string `json:"value_before"`
	ValueAfter  string `json:"value_after"`
	IPAddress   string `json:"ip_address"`
	DeviceLabel string `json:"device_label"`
}

func (e *AuditEvent) ItemID() string      { return e.ID }
func (e *AuditEvent) SetItemID(id string) { e.ID = id }

var auditModules = map[string]string{
	CollectionCentres:               "Centros e acessos",
	CollectionUsers:                 "Centros e acessos",
	CollectionUserInvitations:       "Centros e acessos",
	CollectionCourses:               "Cursos e turmas",
	CollectionRooms:                 "Centros e acessos",
	CollectionClasses:               "Cursos e turmas",
	CollectionClassCancellations:    "Cursos e turmas",
	CollectionStudents:              "Estudantes",
	CollectionStudentEnrollments:    "Estudantes",
	CollectionStudentDocuments:      "Estudantes",
	CollectionAttendanceMarks:       "Presenças",
	CollectionGradeEntries:          "Avaliações",
	CollectionExamGrades:            "Avaliações",
	CollectionContinuousAssessments: "Avaliações",
	CollectionPaidCharges:           "Propinas",
	CollectionChargeReceipts:        "Propinas",
	CollectionWaivedCharges:         "Propinas",
	CollectionPaymentReversals:      "Propinas",
	CollectionReceiptCounters:       "Propinas",
	CollectionExpenses:              "Despesas",
	CollectionRecurringExpenses:     "Despesas",
}

var auditActions = map[string]map[string]string{
	CollectionCentres:          {http.MethodPost: ActionPerm, http.MethodPut: ActionPerm, http.MethodPatch: ActionPerm, http.MethodDelete: ActionPerm},
	CollectionUsers:            {http.MethodPost: ActionPerm, http.MethodPut: ActionPerm, http.MethodPatch: ActionPerm, http.MethodDelete: ActionPerm},
	CollectionUserInvitations:  {http.MethodPost: ActionPerm, http.MethodPut: ActionPerm, http.MethodPatch: ActionPerm},
	CollectionPaidCharges:      {http.MethodPost: ActionPay, http.MethodPut: ActionPay},
	CollectionWaivedCharges:    {http.MethodPost: ActionCancel, http.MethodPut: ActionCancel},
	CollectionPaymentReversals: {http.MethodPost: ActionCancel, http.MethodPut: ActionCancel},
}

var defaultAuditActions = map[string]string{
	http.MethodPost:   ActionCreate,
	http.MethodPut:    ActionUpdate,
	http.MethodPatch:  ActionUpdate,
	http.MethodDelete: ActionDelete,
}

func AuditAction(collection, method string) string {
	if action, ok := auditActions[collection][method]; ok {
		return action
	}
	return defaultAuditActions[method]
}

func AuditModule(collection string) string {
	if label, ok := auditModules[collection]; ok {
		return label
	}
	return collection
}

type Change struct {
	Collection string
	CentreID   string
	ID         string
	Before     any
	After      any
}

func NewAuditEvents(actor *Actor, change Change, now time.Time) []*AuditEvent {
	if actor == nil {
		return nil
	}
	var after string
	if actor.Method != http.MethodDelete {
		after = auditSummary(change.After)
	}
	before := auditSummary(change.Before)
	var events []*AuditEvent
	for _, centreID := range AuditCentres(actor, change) {
		events = append(events, &AuditEvent{
			OccurredAt:  FormatLocalMinute(now),
			UserName:    actor.UserName,
			Action:      AuditAction(change.Collection, actor.Method),
			ModuleLabel: AuditModule(change.Collection),
			Description: truncate(fmt.Sprintf("%s %s/%s", actor.Method, change.Collection, change.ID), maxAuditValueLength),
			CentreID:    centreID,
			ValueBefore: before,
			ValueAfter:  after,
			IPAddress:   actor.IPAddress,
			DeviceLabel: truncate(actor.DeviceLabel, 60),
		})
	}
	return events
}

func AuditCentres(actor *Actor, change Change) []string {
	if change.CentreID != Organisation {
		return []string{change.CentreID}
	}
	var touched []string
	add := func(id string) {
		if slices.Contains(actor.Centres, id) && !slices.Contains(touched, id) {
			touched = append(touched, id)
		}
	}
	switch change.Collection {
	case CollectionCentres:
		add(change.ID)
	case CollectionUsers:
		for _, value := range []any{change.Before, change.After} {
			if user, ok := value.(*User); ok && user != nil {
				for _, id := range sortedKeys(user.CentreRoles) {
					add(id)
				}
			}
		}
	}
	return touched
}

func auditSummary(value any) string {
	if value == nil {
		return ""
	}
	data, err := json.Marshal(value)
	if err != nil || string(data) == "null" {
		return ""
	}
	return truncate(string(data), maxAuditValueLength)
}

func truncate(s string, max int) string {
	if utf8.RuneCountInString(s) <= max {
		return s
	}
	runes := []rune(s)
	return string(runes[:max])
}
