package mysql

import (
	"context"
	"strings"

	"omniscience/domain"
)

type Bootstrap struct {
	Email      string
	Name       string
	CentreID   string
	CentreName string
}

func (b Bootstrap) Run(ctx context.Context, stores *domain.Stores) error {
	if b.Email == "" || b.CentreID == "" {
		return nil
	}
	if err := b.ensureCentre(ctx, stores); err != nil {
		return err
	}
	return b.ensureUser(ctx, stores)
}

func (b Bootstrap) ensureCentre(ctx context.Context, stores *domain.Stores) error {
	_, err := stores.Centres.Find(ctx, domain.Organisation, b.CentreID)
	if domain.ErrorCode(err) != domain.ENOTFOUND {
		return err
	}
	name := b.CentreName
	if name == "" {
		name = b.CentreID
	}
	fee := domain.NewMoney(0)
	return stores.Centres.Create(ctx, domain.Organisation, &domain.Centre{
		ID:           b.CentreID,
		Name:         name,
		Status:       domain.CentreActive,
		EnrolmentFee: &fee,
	})
}

func (b Bootstrap) ensureUser(ctx context.Context, stores *domain.Stores) error {
	users, _, err := stores.Users.List(ctx, domain.Organisation, domain.All)
	if err != nil {
		return err
	}
	for _, user := range users {
		if strings.EqualFold(user.Email, b.Email) {
			if user.CentreRoles[b.CentreID] == domain.RoleGestor && user.Status == domain.UserActive {
				return nil
			}
			user.CentreRoles[b.CentreID] = domain.RoleGestor
			user.Status = domain.UserActive
			return stores.Users.Replace(ctx, domain.Organisation, user)
		}
	}
	name := b.Name
	if name == "" {
		name = b.Email
	}
	return stores.Users.Create(ctx, domain.Organisation, &domain.User{
		Name:         name,
		Email:        strings.ToLower(b.Email),
		Status:       domain.UserActive,
		SignInMethod: "google",
		CentreRoles:  map[string]domain.Role{b.CentreID: domain.RoleGestor},
	})
}
