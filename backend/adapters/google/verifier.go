package google

import (
	"context"
	"crypto"
	"crypto/rsa"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"strings"
	"sync"
	"time"

	"omniscience/domain"
)

const keyURL = "https://www.googleapis.com/oauth2/v3/certs"

var invalidToken = domain.Errorf(domain.EUNAUTHORIZED, "Invalid Google ID token.")

type Verifier struct {
	Audience string
	Client   *http.Client
	Now      func() time.Time
	mu       sync.Mutex
	keys     map[string]*rsa.PublicKey
	expires  time.Time
}

type header struct {
	Algorithm string `json:"alg"`
	KeyID     string `json:"kid"`
	Type      string `json:"typ"`
}

type claims struct {
	Audience      string `json:"aud"`
	Issuer        string `json:"iss"`
	Email         string `json:"email"`
	EmailVerified bool   `json:"email_verified"`
	Name          string `json:"name"`
	Picture       string `json:"picture"`
	IssuedAt      int64  `json:"iat"`
	ExpiresAt     int64  `json:"exp"`
}

func (v *Verifier) Verify(ctx context.Context, token string) (*domain.IdentityToken, error) {
	parts := strings.Split(token, ".")
	if len(parts) != 3 || len(token) > 16384 || v.Audience == "" {
		return nil, invalidToken
	}
	decode := func(part string, target any) error {
		data, err := base64.RawURLEncoding.DecodeString(part)
		if err != nil {
			return err
		}
		return json.Unmarshal(data, target)
	}
	var h header
	if err := decode(parts[0], &h); err != nil || h.Algorithm != "RS256" || h.KeyID == "" || (h.Type != "" && h.Type != "JWT") {
		return nil, invalidToken
	}
	keys, err := v.publicKeys(ctx)
	if err != nil {
		return nil, err
	}
	key := keys[h.KeyID]
	if key == nil {
		return nil, invalidToken
	}
	signature, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil {
		return nil, invalidToken
	}
	digest := crypto.SHA256.New()
	_, _ = digest.Write([]byte(parts[0] + "." + parts[1]))
	if rsa.VerifyPKCS1v15(key, crypto.SHA256, digest.Sum(nil), signature) != nil {
		return nil, invalidToken
	}
	var c claims
	if err := decode(parts[1], &c); err != nil {
		return nil, invalidToken
	}
	now := time.Now()
	if v.Now != nil {
		now = v.Now()
	}
	if c.Audience != v.Audience || (c.Issuer != "accounts.google.com" && c.Issuer != "https://accounts.google.com") || !c.EmailVerified || c.Email == "" || c.ExpiresAt <= now.Unix() || c.IssuedAt <= 0 || c.IssuedAt > now.Unix() {
		return nil, invalidToken
	}
	picture := ""
	if strings.HasPrefix(c.Picture, "https://") && len(c.Picture) <= 2048 {
		picture = c.Picture
	}
	return &domain.IdentityToken{Email: c.Email, EmailVerified: true, Name: c.Name, Picture: picture, IssuedAt: time.Unix(c.IssuedAt, 0), ExpiresAt: time.Unix(c.ExpiresAt, 0)}, nil
}

func (v *Verifier) publicKeys(ctx context.Context) (map[string]*rsa.PublicKey, error) {
	v.mu.Lock()
	defer v.mu.Unlock()
	if time.Now().Before(v.expires) && len(v.keys) > 0 {
		return v.keys, nil
	}
	client := v.Client
	if client == nil {
		client = &http.Client{Timeout: 5 * time.Second}
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, keyURL, nil)
	if err != nil {
		return nil, err
	}
	response, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("fetch Google signing keys: %w", err)
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("fetch Google signing keys: status %d", response.StatusCode)
	}
	var doc struct {
		Keys []struct {
			ID  string `json:"kid"`
			Use string `json:"use"`
			Alg string `json:"alg"`
			Kty string `json:"kty"`
			N   string `json:"n"`
			E   string `json:"e"`
		} `json:"keys"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(nil, response.Body, 1<<20)).Decode(&doc); err != nil {
		return nil, err
	}
	keys := make(map[string]*rsa.PublicKey)
	for _, k := range doc.Keys {
		if k.Kty != "RSA" || k.Use != "sig" || k.Alg != "RS256" || k.ID == "" {
			continue
		}
		n, nErr := base64.RawURLEncoding.DecodeString(k.N)
		e, eErr := base64.RawURLEncoding.DecodeString(k.E)
		if nErr != nil || eErr != nil || len(n) < 256 || len(e) == 0 || len(e) > 4 {
			continue
		}
		exponent := new(big.Int).SetBytes(e).Int64()
		if exponent < 3 || exponent > 1<<31-1 || exponent%2 == 0 {
			continue
		}
		keys[k.ID] = &rsa.PublicKey{N: new(big.Int).SetBytes(n), E: int(exponent)}
	}
	if len(keys) == 0 {
		return nil, errors.New("Google signing keys are unavailable")
	}
	ttl := 5 * time.Minute
	for _, directive := range strings.Split(response.Header.Get("Cache-Control"), ",") {
		if value, ok := strings.CutPrefix(strings.TrimSpace(directive), "max-age="); ok {
			if seconds, err := time.ParseDuration(value + "s"); err == nil && seconds > 0 {
				ttl = min(seconds, time.Hour)
			}
		}
	}
	v.keys, v.expires = keys, time.Now().Add(ttl)
	return keys, nil
}
