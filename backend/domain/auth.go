package domain

import (
	"context"
	"slices"
	"time"
)

type Role string

const (
	RoleGestor     Role = "gestor"
	RoleSecretaria Role = "secretaria"
	RoleProfessor  Role = "professor"
	RoleFinanceiro Role = "financeiro"
)

var Roles = []Role{RoleGestor, RoleSecretaria, RoleProfessor, RoleFinanceiro}

func (r Role) Valid() bool {
	return slices.Contains(Roles, r)
}

type IdentityToken struct {
	Email         string
	EmailVerified bool
	Name          string
	Picture       string
	IssuedAt      time.Time
	ExpiresAt     time.Time
}

type TokenVerifier interface {
	Verify(ctx context.Context, token string) (*IdentityToken, error)
}

type CentreAccess struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	City string `json:"city"`
	Role Role   `json:"role"`
}

type Principal struct {
	ID      string         `json:"id"`
	Name    string         `json:"name"`
	Email   string         `json:"email"`
	Picture string         `json:"picture,omitempty"`
	Centres []CentreAccess `json:"centres"`
}

func (p *Principal) RoleIn(centreID string) (Role, bool) {
	for _, c := range p.Centres {
		if c.ID == centreID {
			return c.Role, true
		}
	}
	return "", false
}

func (p *Principal) CentreIDs() []string {
	ids := make([]string, len(p.Centres))
	for i, c := range p.Centres {
		ids[i] = c.ID
	}
	return ids
}

func (p *Principal) RolesIn(centreID string) []Role {
	var roles []Role
	for _, c := range p.Centres {
		if centreID == Organisation || c.ID == centreID {
			roles = append(roles, c.Role)
		}
	}
	return roles
}

type PrincipalService interface {
	FindPrincipal(ctx context.Context, identity *IdentityToken) (*Principal, error)
	RecordSignIn(ctx context.Context, signIn *SignIn) error
}

type Actor struct {
	UserID      string
	UserName    string
	Centres     []string
	Method      string
	IPAddress   string
	DeviceLabel string
}

type actorKey struct{}

func NewContextWithActor(ctx context.Context, actor *Actor) context.Context {
	return context.WithValue(ctx, actorKey{}, actor)
}

func ActorFromContext(ctx context.Context) *Actor {
	actor, _ := ctx.Value(actorKey{}).(*Actor)
	return actor
}
