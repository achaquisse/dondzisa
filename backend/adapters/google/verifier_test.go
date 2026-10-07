package google

import (
	"context"
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"math/big"
	"net/http"
	"strings"
	"testing"
	"time"

	"omniscience/domain"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (fn roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) { return fn(r) }

func TestVerify(t *testing.T) {
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	encode := func(value any) string {
		data, err := json.Marshal(value)
		if err != nil {
			t.Fatal(err)
		}
		return base64.RawURLEncoding.EncodeToString(data)
	}
	calls := 0
	jwk, err := json.Marshal(map[string]any{"keys": []any{map[string]any{"kid": "one", "use": "sig", "alg": "RS256", "kty": "RSA", "n": base64.RawURLEncoding.EncodeToString(key.N.Bytes()), "e": base64.RawURLEncoding.EncodeToString(big.NewInt(int64(key.E)).Bytes())}}})
	if err != nil {
		t.Fatal(err)
	}
	verifier := &Verifier{Audience: "audience", Now: func() time.Time { return time.Unix(1000, 0) }, Client: &http.Client{Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
		calls++
		return &http.Response{StatusCode: 200, Header: http.Header{"Cache-Control": []string{"public, max-age=3600"}}, Body: ioNopCloser{strings.NewReader(string(jwk))}}, nil
	})}}
	sign := func(payload map[string]any) string {
		message := encode(map[string]string{"alg": "RS256", "kid": "one", "typ": "JWT"}) + "." + encode(payload)
		digest := sha256.Sum256([]byte(message))
		signature, err := rsa.SignPKCS1v15(rand.Reader, key, crypto.SHA256, digest[:])
		if err != nil {
			t.Fatal(err)
		}
		return message + "." + base64.RawURLEncoding.EncodeToString(signature)
	}
	valid := map[string]any{"aud": "audience", "iss": "https://accounts.google.com", "email": "person@example.com", "email_verified": true, "iat": 900, "exp": 1100}
	identity, err := verifier.Verify(context.Background(), sign(valid))
	if err != nil || identity.Email != "person@example.com" {
		t.Fatalf("valid token: %+v %v", identity, err)
	}
	invalid := []map[string]any{
		{"aud": "other", "iss": "https://accounts.google.com", "email": "person@example.com", "email_verified": true, "iat": 900, "exp": 1100},
		{"aud": "audience", "iss": "other", "email": "person@example.com", "email_verified": true, "iat": 900, "exp": 1100},
		{"aud": "audience", "iss": "https://accounts.google.com", "email": "person@example.com", "email_verified": false, "iat": 900, "exp": 1100},
		{"aud": "audience", "iss": "https://accounts.google.com", "email": "person@example.com", "email_verified": true, "iat": 900, "exp": 1000},
	}
	for _, claims := range invalid {
		if _, err := verifier.Verify(context.Background(), sign(claims)); domain.ErrorCode(err) != domain.EUNAUTHORIZED {
			t.Errorf("invalid claims %+v: %v", claims, err)
		}
	}
	tampered := sign(valid)
	tampered = tampered[:len(tampered)-1] + "X"
	if _, err := verifier.Verify(context.Background(), tampered); domain.ErrorCode(err) != domain.EUNAUTHORIZED {
		t.Errorf("tampered signature: %v", err)
	}
	if calls != 1 {
		t.Fatalf("expected cached signing keys; fetched %d times", calls)
	}
}

type ioNopCloser struct{ *strings.Reader }

func (ioNopCloser) Close() error { return nil }
