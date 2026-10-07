package mysql

import (
	"context"
	"database/sql"
	"errors"
	"strings"

	"omniscience/domain"
)

type PrincipalService struct {
	db *DB
}

func NewPrincipalService(db *DB) *PrincipalService {
	return &PrincipalService{db: db}
}

func (s *PrincipalService) FindPrincipal(ctx context.Context, identity *domain.IdentityToken) (*domain.Principal, error) {
	var p domain.Principal
	email := strings.ToLower(strings.TrimSpace(identity.Email))
	err := s.db.inTx(ctx, func(tx *sql.Tx) error {
		var status string
		err := tx.QueryRowContext(ctx, `SELECT id, name, email, status FROM users WHERE LOWER(email) = ? ORDER BY seq LIMIT 1`, email).Scan(&p.ID, &p.Name, &p.Email, &status)
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			return err
		}
		if err == nil && status != domain.UserActive {
			return notAssociated()
		}
		rows, err := tx.QueryContext(ctx, `SELECT i.centre_id, i.role_id, i.name, i.id FROM user_invitations i JOIN centres c ON c.id = i.centre_id WHERE LOWER(i.email) = ? AND c.status <> ? ORDER BY i.seq`, email, domain.CentreArchived)
		if err != nil {
			return err
		}
		type invitation struct{ centre, role, name, id string }
		var invitations []invitation
		for rows.Next() {
			var i invitation
			if err := rows.Scan(&i.centre, &i.role, &i.name, &i.id); err != nil {
				rows.Close()
				return err
			}
			if domain.Role(i.role).Valid() {
				invitations = append(invitations, i)
			}
		}
		if err := rows.Err(); err != nil {
			rows.Close()
			return err
		}
		rows.Close()
		if p.ID == "" && len(invitations) == 0 {
			return notAssociated()
		}
		if p.ID == "" {
			p.ID, err = s.db.nextID(ctx, tx, domain.CollectionUsers)
			if err != nil {
				return err
			}
			p.Email = email
			p.Name = strings.TrimSpace(identity.Name)
			if p.Name == "" {
				p.Name = strings.TrimSpace(invitations[0].name)
			}
			if p.Name == "" {
				p.Name = email
			}
			if _, err := tx.ExecContext(ctx, `INSERT INTO users (id, name, email, status, sign_in_method, picture) VALUES (?, ?, ?, ?, ?, ?)`, p.ID, p.Name, p.Email, domain.UserActive, "google", identity.Picture); err != nil {
				return err
			}
		} else if identity.Picture != "" {
			if _, err := tx.ExecContext(ctx, `UPDATE users SET picture = ? WHERE id = ?`, identity.Picture, p.ID); err != nil {
				return err
			}
		}
		for _, i := range invitations {
			var count int
			if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM user_centre_roles WHERE owner_id = ? AND centre_id = ?`, p.ID, i.centre).Scan(&count); err != nil {
				return err
			}
			if count == 0 {
				var position int
				if err := tx.QueryRowContext(ctx, `SELECT COALESCE(MAX(position), -1) + 1 FROM user_centre_roles WHERE owner_id = ?`, p.ID).Scan(&position); err != nil {
					return err
				}
				if _, err := tx.ExecContext(ctx, `INSERT INTO user_centre_roles (owner_id, position, centre_id, role) VALUES (?, ?, ?, ?)`, p.ID, position, i.centre, i.role); err != nil {
					return err
				}
			}
			if _, err := tx.ExecContext(ctx, `DELETE FROM user_invitations WHERE centre_id = ? AND id = ?`, i.centre, i.id); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	err = s.db.db.QueryRowContext(ctx, `SELECT picture FROM users WHERE id = ?`, p.ID).Scan(&p.Picture)
	if err != nil {
		return nil, err
	}
	rows, err := s.db.db.QueryContext(ctx, `
		SELECT c.id, c.name, c.city, r.role
		FROM user_centre_roles r
		JOIN centres c ON c.id = r.centre_id
		WHERE r.owner_id = ? AND c.status <> ?
		ORDER BY c.seq`, p.ID, domain.CentreArchived)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	p.Centres = []domain.CentreAccess{}
	for rows.Next() {
		var access domain.CentreAccess
		if err := rows.Scan(&access.ID, &access.Name, &access.City, &access.Role); err != nil {
			return nil, err
		}
		if access.Role.Valid() {
			p.Centres = append(p.Centres, access)
		}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(p.Centres) == 0 {
		return nil, notAssociated()
	}
	return &p, nil
}

func notAssociated() error {
	return domain.Errorf(domain.EFORBIDDEN, "The account is not associated with an active learning centre.")
}

func (s *PrincipalService) RecordSignIn(ctx context.Context, signIn *domain.SignIn) error {
	return s.db.inTx(ctx, func(tx *sql.Tx) error {
		var count int
		if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM sign_ins WHERE token_fingerprint = ?`, signIn.TokenFingerprint).Scan(&count); err != nil {
			return err
		}
		if count > 0 {
			return nil
		}
		id, err := s.db.nextID(ctx, tx, domain.CollectionSignIns)
		if err != nil {
			return err
		}
		signIn.ID = id
		_, err = tx.ExecContext(ctx, `
			INSERT INTO sign_ins (id, user_id, user_name, email, signed_in_at, token_fingerprint, token_issued_at, token_expires_at)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
			signIn.ID, signIn.UserID, signIn.UserName, signIn.Email, toDateTime(signIn.SignedInAt),
			signIn.TokenFingerprint, toDateTime(signIn.TokenIssuedAt), toDateTime(signIn.TokenExpiresAt))
		if domain.ErrorCode(translate(err)) == domain.ECONFLICT {
			return nil
		}
		return err
	})
}
