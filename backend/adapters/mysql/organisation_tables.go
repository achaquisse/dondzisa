package mysql

import (
	"database/sql"
	"omniscience/domain"
)

func centres(db *DB) *table[domain.Centre, *domain.Centre] {
	return &table[domain.Centre, *domain.Centre]{
		db:         db,
		name:       "centres",
		collection: domain.CollectionCentres,
		columns: []string{"name", "initials", "city", "plan", "address", "tax_id", "phone", "email",
			"enrolment_fee_amount", "enrolment_fee_currency", "status", "student_count", "class_count", "user_count"},
		values: func(c *domain.Centre) []any {
			amount, currency := moneyValues(c.EnrolmentFee)
			return []any{c.Name, c.Initials, c.City, c.Plan, c.Address, c.TaxID, c.Phone, c.Email,
				amount, currency, c.Status, nullInt(c.StudentCount), nullInt(c.ClassCount), nullInt(c.UserCount)}
		},
		scan: func() ([]any, func(*domain.Centre)) {
			var c domain.Centre
			var fee moneyScanner
			var students, classes, users sql.NullInt64
			dests := append([]any{&c.Name, &c.Initials, &c.City, &c.Plan, &c.Address, &c.TaxID, &c.Phone, &c.Email},
				fee.dests()...)
			dests = append(dests, &c.Status, &students, &classes, &users)
			return dests, func(out *domain.Centre) {
				c.EnrolmentFee = fee.money()
				c.StudentCount = fromNullInt(students)
				c.ClassCount = fromNullInt(classes)
				c.UserCount = fromNullInt(users)
				*out = c
			}
		},
	}
}

func roles(db *DB) *table[domain.RoleDefinition, *domain.RoleDefinition] {
	return &table[domain.RoleDefinition, *domain.RoleDefinition]{
		db:         db,
		name:       "roles",
		collection: domain.CollectionRoles,
		columns:    []string{"name", "description", "built_in", "colour_index"},
		values: func(r *domain.RoleDefinition) []any {
			return []any{r.Name, r.Description, r.BuiltIn, nullInt(r.ColourIndex)}
		},
		scan: func() ([]any, func(*domain.RoleDefinition)) {
			var r domain.RoleDefinition
			var colour sql.NullInt64
			return []any{&r.Name, &r.Description, &r.BuiltIn, &colour}, func(out *domain.RoleDefinition) {
				r.ColourIndex = fromNullInt(colour)
				*out = r
			}
		},
		children: []child[domain.RoleDefinition]{{
			name:    "role_permissions",
			columns: []string{"module", "level"},
			rows: func(r *domain.RoleDefinition) [][]any {
				var rows [][]any
				for _, module := range sortedKeys(r.Permissions) {
					rows = append(rows, []any{module, r.Permissions[module]})
				}
				return rows
			},
			reset: func(r *domain.RoleDefinition) { r.Permissions = map[string]string{} },
			scan: func() ([]any, func(*domain.RoleDefinition)) {
				var module, level string
				return []any{&module, &level}, func(r *domain.RoleDefinition) { r.Permissions[module] = level }
			},
		}},
	}
}

func users(db *DB) *table[domain.User, *domain.User] {
	return &table[domain.User, *domain.User]{
		db:         db,
		name:       "users",
		collection: domain.CollectionUsers,
		columns: []string{"name", "email", "picture", "phone", "status", "mfa_enabled", "sign_in_method",
			"last_seen_label", "created_label", "password_changed_label"},
		values: func(u *domain.User) []any {
			return []any{u.Name, u.Email, u.Picture, u.Phone, u.Status, u.MFAEnabled, u.SignInMethod,
				u.LastSeenLabel, u.CreatedLabel, u.PasswordChangedLabel}
		},
		scan: func() ([]any, func(*domain.User)) {
			var u domain.User
			return []any{&u.Name, &u.Email, &u.Picture, &u.Phone, &u.Status, &u.MFAEnabled, &u.SignInMethod,
					&u.LastSeenLabel, &u.CreatedLabel, &u.PasswordChangedLabel},
				func(out *domain.User) { *out = u }
		},
		children: []child[domain.User]{{
			name:    "user_centre_roles",
			columns: []string{"centre_id", "role"},
			rows: func(u *domain.User) [][]any {
				var rows [][]any
				for _, centreID := range sortedKeys(u.CentreRoles) {
					rows = append(rows, []any{centreID, string(u.CentreRoles[centreID])})
				}
				return rows
			},
			reset: func(u *domain.User) { u.CentreRoles = map[string]domain.Role{} },
			scan: func() ([]any, func(*domain.User)) {
				var centreID, role string
				return []any{&centreID, &role}, func(u *domain.User) { u.CentreRoles[centreID] = domain.Role(role) }
			},
		}},
	}
}

func signIns(db *DB) *table[domain.SignIn, *domain.SignIn] {
	return &table[domain.SignIn, *domain.SignIn]{
		db:         db,
		name:       "sign_ins",
		collection: domain.CollectionSignIns,
		newest:     true,
		columns: []string{"user_id", "user_name", "email", "signed_in_at", "token_fingerprint",
			"token_issued_at", "token_expires_at"},
		values: func(s *domain.SignIn) []any {
			return []any{s.UserID, s.UserName, s.Email, toDateTime(s.SignedInAt), s.TokenFingerprint,
				toDateTime(s.TokenIssuedAt), toDateTime(s.TokenExpiresAt)}
		},
		scan: func() ([]any, func(*domain.SignIn)) {
			var s domain.SignIn
			var signedIn, issued, expires sql.NullString
			return []any{&s.UserID, &s.UserName, &s.Email, &signedIn, &s.TokenFingerprint, &issued, &expires},
				func(out *domain.SignIn) {
					s.SignedInAt = fromUTCDateTime(signedIn)
					s.TokenIssuedAt = fromUTCDateTime(issued)
					s.TokenExpiresAt = fromUTCDateTime(expires)
					*out = s
				}
		},
	}
}

func userInvitations(db *DB) *table[domain.UserInvitation, *domain.UserInvitation] {
	return &table[domain.UserInvitation, *domain.UserInvitation]{
		db:         db,
		name:       "user_invitations",
		collection: domain.CollectionUserInvitations,
		scoped:     true,
		centre:     func(i *domain.UserInvitation) *string { return &i.CentreID },
		newest:     true,
		columns:    []string{"email", "name", "role_id", "sent_label", "invited_by_name"},
		values: func(i *domain.UserInvitation) []any {
			return []any{i.Email, i.Name, string(i.RoleID), i.SentLabel, i.InvitedByName}
		},
		scan: func() ([]any, func(*domain.UserInvitation)) {
			var i domain.UserInvitation
			var role string
			return []any{&i.Email, &i.Name, &role, &i.SentLabel, &i.InvitedByName},
				func(out *domain.UserInvitation) {
					i.RoleID = domain.Role(role)
					*out = i
				}
		},
	}
}

func auditEvents(db *DB) *table[domain.AuditEvent, *domain.AuditEvent] {
	return &table[domain.AuditEvent, *domain.AuditEvent]{
		db:         db,
		name:       "audit_events",
		collection: domain.CollectionAuditEvents,
		scoped:     true,
		newest:     true,
		centre:     func(e *domain.AuditEvent) *string { return &e.CentreID },
		columns: []string{"occurred_at", "user_name", "action", "module_label", "description",
			"value_before", "value_after", "ip_address", "device_label"},
		values: func(e *domain.AuditEvent) []any {
			return []any{toDateTime(e.OccurredAt), e.UserName, e.Action, e.ModuleLabel, e.Description,
				e.ValueBefore, e.ValueAfter, e.IPAddress, e.DeviceLabel}
		},
		scan: func() ([]any, func(*domain.AuditEvent)) {
			var e domain.AuditEvent
			var occurred sql.NullString
			return []any{&occurred, &e.UserName, &e.Action, &e.ModuleLabel, &e.Description,
					&e.ValueBefore, &e.ValueAfter, &e.IPAddress, &e.DeviceLabel},
				func(out *domain.AuditEvent) {
					e.OccurredAt = fromLocalDateTime(occurred)
					*out = e
				}
		},
	}
}
