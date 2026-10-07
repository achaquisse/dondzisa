#!/usr/bin/env bash
set -euo pipefail

for name in GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET GOOGLE_REFRESH_TOKEN; do
  if [[ -z "${!name:-}" ]]; then
    printf 'Missing %s\n' "$name" >&2
    exit 1
  fi
done

for tool in curl python3; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    printf 'Required command not found: %s\n' "$tool" >&2
    exit 1
  fi
done

response=$(
  python3 - <<'PY' | curl --fail --silent --show-error \
    --header 'Content-Type: application/x-www-form-urlencoded' \
    --data-binary @- 'https://oauth2.googleapis.com/token'
import os
import urllib.parse

print(urllib.parse.urlencode({
    "client_id": os.environ["GOOGLE_CLIENT_ID"],
    "client_secret": os.environ["GOOGLE_CLIENT_SECRET"],
    "refresh_token": os.environ["GOOGLE_REFRESH_TOKEN"],
    "grant_type": "refresh_token",
}))
PY
)

python3 -c '
import base64
import binascii
import json
import os
import sys
import time

try:
    token = json.load(sys.stdin)["id_token"]
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("invalid ID token")
    payload = parts[1] + "=" * (-len(parts[1]) % 4)
    claims = json.loads(base64.urlsafe_b64decode(payload))
    now = time.time()
    if (claims.get("aud") != os.environ["GOOGLE_CLIENT_ID"]
            or claims.get("iss") not in ("accounts.google.com", "https://accounts.google.com")
            or claims.get("email_verified") is not True
            or not claims.get("email")
            or not isinstance(claims.get("iat"), int)
            or claims["iat"] <= 0 or claims["iat"] > now
            or not isinstance(claims.get("exp"), int)
            or claims["exp"] <= now):
        raise ValueError("ID token claims do not match the API verifier")
except (KeyError, ValueError, TypeError, binascii.Error, UnicodeDecodeError) as error:
    print(f"Could not obtain a valid Google ID token: {error}", file=sys.stderr)
    sys.exit(1)

print(token)
' <<< "$response"
