package httpapi

import (
	"net"
	"omniscience/domain"
	"slices"
)

func clientIP(addr string) string {
	host, _, err := net.SplitHostPort(addr)
	if err != nil {
		return ""
	}
	return host
}

func resourceName(name string, classStudents bool) string {
	if classStudents {
		return "class-students"
	}
	return name
}

var allRoles = domain.Roles
var frontDesk = []domain.Role{domain.RoleGestor, domain.RoleSecretaria}
var teaching = []domain.Role{domain.RoleGestor, domain.RoleProfessor}
var billing = []domain.Role{domain.RoleGestor, domain.RoleFinanceiro}

func permitted(roles []domain.Role, resource string, write bool) bool {
	allowed := allRoles
	switch resource {
	case "roles", "sign-ins", "audit-events", "tuition-charges", "class-students", "dashboard", "reports":
		if write {
			return false
		}
	}
	if write {
		switch resource {
		case "classes", "students", "student-enrollments", "student-documents", "document-scans":
			allowed = frontDesk
		case "attendance-marks", "grade-entries", "exam-grades", "continuous-assessments":
			allowed = teaching
		case "paid-charges", "charge-receipts", "waived-charges", "payment-reversals", "receipt-counters", "expenses", "recurring-expenses":
			allowed = billing
		default:
			allowed = []domain.Role{domain.RoleGestor}
		}
	} else {
		switch resource {
		case "sign-ins":
			allowed = []domain.Role{domain.RoleGestor}
		case "audit-events":
			allowed = billing
		case "reports":
			allowed = billing
		case "document-scans":
			return false
		}
	}
	if resource == "document-scans" {
		allowed = frontDesk
	}
	for _, role := range roles {
		if slices.Contains(allowed, role) {
			return true
		}
	}
	return false
}
