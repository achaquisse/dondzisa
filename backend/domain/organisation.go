package domain

const (
	CentreActive   = "active"
	CentreArchived = "archived"
	UserActive     = "active"
)

type Centre struct {
	ID           string `json:"id"`
	Name         string `json:"name,omitempty"`
	Initials     string `json:"initials,omitempty"`
	City         string `json:"city,omitempty"`
	Plan         string `json:"plan,omitempty"`
	Address      string `json:"address"`
	TaxID        string `json:"tax_id"`
	Phone        string `json:"phone"`
	Email        string `json:"email"`
	EnrolmentFee *Money `json:"enrolment_fee,omitempty"`
	Status       string `json:"status,omitempty"`
	StudentCount *int   `json:"student_count,omitempty"`
	ClassCount   *int   `json:"class_count,omitempty"`
	UserCount    *int   `json:"user_count,omitempty"`
}

func (c *Centre) ItemID() string      { return c.ID }
func (c *Centre) SetItemID(id string) { c.ID = id }

type RoleDefinition struct {
	ID          Role              `json:"id"`
	Name        string            `json:"name,omitempty"`
	Description string            `json:"description"`
	BuiltIn     bool              `json:"built_in"`
	ColourIndex *int              `json:"colour_index,omitempty"`
	Permissions map[string]string `json:"permissions"`
}

func (r *RoleDefinition) ItemID() string      { return string(r.ID) }
func (r *RoleDefinition) SetItemID(id string) { r.ID = Role(id) }

type User struct {
	ID                   string          `json:"id"`
	Name                 string          `json:"name,omitempty"`
	Email                string          `json:"email,omitempty"`
	Picture              string          `json:"picture,omitempty"`
	Phone                string          `json:"phone"`
	Status               string          `json:"status,omitempty"`
	CentreRoles          map[string]Role `json:"centre_roles"`
	MFAEnabled           bool            `json:"mfa_enabled"`
	SignInMethod         string          `json:"sign_in_method,omitempty"`
	LastSeenLabel        string          `json:"last_seen_label"`
	CreatedLabel         string          `json:"created_label"`
	PasswordChangedLabel string          `json:"password_changed_label"`
}

func (u *User) ItemID() string      { return u.ID }
func (u *User) SetItemID(id string) { u.ID = id }

type UserInvitation struct {
	ID            string `json:"id"`
	Email         string `json:"email,omitempty"`
	Name          string `json:"name"`
	RoleID        Role   `json:"role_id,omitempty"`
	CentreID      string `json:"centre_id,omitempty"`
	SentLabel     string `json:"sent_label"`
	InvitedByName string `json:"invited_by_name"`
}

func (i *UserInvitation) ItemID() string      { return i.ID }
func (i *UserInvitation) SetItemID(id string) { i.ID = id }

type SignIn struct {
	ID               string `json:"id"`
	UserID           string `json:"user_id"`
	UserName         string `json:"user_name"`
	Email            string `json:"email"`
	SignedInAt       string `json:"signed_in_at"`
	TokenFingerprint string `json:"token_fingerprint"`
	TokenIssuedAt    string `json:"token_issued_at"`
	TokenExpiresAt   string `json:"token_expires_at"`
}

func (s *SignIn) ItemID() string      { return s.ID }
func (s *SignIn) SetItemID(id string) { s.ID = id }
