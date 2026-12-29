#!/usr/bin/env bash
#
# Publishes the backend to a hosted Supabase project:
#   1. database migrations
#   2. built-in roles and the first platform administrator
#   3. Edge Functions
#   4. authentication settings (site URL and Google sign-in)
#
#   cp supabase/.env.cloud.example supabase/.env.cloud   # then fill it in
#   npx supabase login
#   npm run cloud:publish -- --dry-run
#   npm run cloud:publish
#
# It can be run again to publish later changes. The demo data in
# supabase/seed.sql is never published: it creates accounts whose password is
# public. Only the built-in roles are taken from it.
set -euo pipefail

usage() {
  cat <<'HELP'
Usage: scripts/publish-supabase.sh [options]

  --dry-run      Show pending migrations and settings; change nothing
  --yes          Do not ask for confirmation (for CI)
  --skip-auth    Leave the project's authentication settings as they are
  --env-file F   Read settings from F (default: supabase/.env.cloud)
  -h, --help     Show this help

Settings come from the env file, or from the environment if there is no file.
HELP
}

step() { printf '\n==> %s\n' "$*"; }
die() { printf 'Error: %s\n' "$*" >&2; exit 1; }

cd "$(dirname "${BASH_SOURCE[0]}")/.."

dry_run=false
yes=false
skip_auth=false
env_file=supabase/.env.cloud
env_file_given=false

while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) dry_run=true ;;
    --yes) yes=true ;;
    --skip-auth) skip_auth=true ;;
    --env-file)
      [ $# -ge 2 ] || die "--env-file needs a file name"
      env_file=$2
      env_file_given=true
      shift
      ;;
    -h | --help) usage; exit 0 ;;
    *) usage >&2; die "unknown option: $1" ;;
  esac
  shift
done

if [ -f "$env_file" ]; then
  case "$env_file" in */*) ;; *) env_file="./$env_file" ;; esac
  set -a
  # shellcheck disable=SC1090
  . "$env_file"
  set +a
elif $env_file_given; then
  die "$env_file does not exist"
fi

# --- Check the settings before touching anything ----------------------------

project_ref=${SUPABASE_PROJECT_REF:-}
admin_email=$(printf '%s' "${PLATFORM_ADMIN_EMAIL:-}" | tr '[:upper:]' '[:lower:]')
site_url=${SITE_URL:-}
site_url=${site_url%/}

[[ $project_ref =~ ^[a-z]{20}$ ]] ||
  die "SUPABASE_PROJECT_REF must be the project's 20-letter reference (see supabase/.env.cloud.example)"

# This value goes into SQL, so only plain addresses are accepted.
if [ -n "$admin_email" ]; then
  [[ $admin_email =~ ^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$ ]] ||
    die "PLATFORM_ADMIN_EMAIL is not a valid email address"
fi

if ! $skip_auth; then
  # These values go into a TOML file, so quotes and spaces are refused.
  [[ $site_url =~ ^https://[A-Za-z0-9./_:-]+$ ]] ||
    die "SITE_URL must be the app's public https:// address (or use --skip-auth)"
  [[ ${GOOGLE_CLIENT_ID:-} =~ ^[A-Za-z0-9-]+\.apps\.googleusercontent\.com$ ]] ||
    die "GOOGLE_CLIENT_ID must be a Google OAuth client ID (or use --skip-auth)"
  # Not used by ID-token sign-in, but the provider needs a value.
  export GOOGLE_CLIENT_ID
  export GOOGLE_CLIENT_SECRET=${GOOGLE_CLIENT_SECRET:-not-needed-for-id-token-sign-in}
fi

[ -x node_modules/.bin/supabase ] || die "Supabase CLI not found; run npm install first"
supabase() { node_modules/.bin/supabase "$@"; }

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# --- Prepare what will be sent -----------------------------------------------

# The app needs the built-in roles, which only the seed file creates.
awk '/^insert into public\.roles /{found=1} found{print} found && /;$/{exit}' \
  supabase/seed.sql | sed 's/;$/ on conflict (id) do nothing;/' >"$tmp/bootstrap.sql"
grep -q 'on conflict (id) do nothing;$' "$tmp/bootstrap.sql" ||
  die "could not find the built-in roles in supabase/seed.sql"
if [ -n "$admin_email" ]; then
  printf "insert into private.platform_admins (email) values ('%s') on conflict (email) do nothing;\n" \
    "$admin_email" >>"$tmp/bootstrap.sql"
fi

# supabase/config.toml describes the local stack (localhost URLs, limits), so
# only these settings are sent. Undeclared settings are left unchanged.
if ! $skip_auth; then
  mkdir "$tmp/supabase"
  cat >"$tmp/supabase/config.toml" <<TOML
project_id = "$project_ref"

[auth]
site_url = "$site_url"
additional_redirect_urls = ["$site_url"]

[auth.external.google]
enabled = true
client_id = "env(GOOGLE_CLIENT_ID)"
secret = "env(GOOGLE_CLIENT_SECRET)"
skip_nonce_check = true
TOML
fi

# --- Preview -----------------------------------------------------------------

echo "Project:                $project_ref"
echo "Platform administrator: ${admin_email:-(not set, none will be added)}"
if $skip_auth; then
  echo "Site URL:               (authentication settings skipped)"
else
  echo "Site URL:               $site_url"
fi

step "Pending migrations"
supabase db push --remote="$project_ref" --dry-run

if ! $skip_auth; then
  step "Authentication settings that differ"
  supabase config diff --workdir "$tmp" --remote="$project_ref"
fi

if $dry_run; then
  printf '\nDry run: nothing was changed.\n'
  exit 0
fi

if ! $yes; then
  [ -t 0 ] || die "no terminal to ask for confirmation; use --yes"
  printf '\nPublish to %s? [y/N] ' "$project_ref"
  read -r answer
  case "$answer" in y | Y | yes) ;; *) echo "Cancelled; nothing was changed."; exit 1 ;; esac
fi

# --- Publish -----------------------------------------------------------------
# --yes below: everything was shown and confirmed above.

step "Applying migrations"
supabase db push --remote="$project_ref" --yes

step "Adding built-in roles and platform administrator"
supabase db query --remote="$project_ref" --file "$tmp/bootstrap.sql" --yes

step "Deploying Edge Functions"
supabase functions deploy --remote="$project_ref" --use-api --yes

if ! $skip_auth; then
  step "Updating authentication settings"
  supabase config push --workdir "$tmp" --remote="$project_ref" --yes
fi

step "Backend published"
cat <<DONE
Supabase does not host the web app. Build it with these values and upload
dist/ to a static host that serves index.html for unknown paths:

  VITE_API_MODE=supabase
  VITE_SUPABASE_URL=https://$project_ref.supabase.co
  VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key: Project Settings > API Keys>
  VITE_SUPABASE_DEV_PASSWORD=
  VITE_GOOGLE_AUTH_MODE=real
  VITE_GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID:-<Google OAuth client ID>}

In Google Cloud, add the app's address to the client's authorised JavaScript
origins.
DONE
