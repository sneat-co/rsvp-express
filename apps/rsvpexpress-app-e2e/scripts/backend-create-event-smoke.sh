#!/usr/bin/env bash
#
# Real-stack backend smoke for the rsvp.express "create event" flow.
#
# Drives the SAME chain the SPA's create form hits — api4eventus ->
# calendarius/spaceus adapters -> Firestore — against a locally-run sneat-go
# backend wired to the Firebase Auth + Firestore emulators. It is the verifiable
# foundation under the Playwright e2e: if this fails, the browser e2e cannot
# pass. It also asserts the embed model (an event IS a happening of kind
# "event", with no separate eventus overlay document).
#
# Prereqs (the validated minimal recipe — see
# spec/plans/personal-celebration-e2e.md):
#   * Firebase Auth (9099) + Firestore (8080) emulators running for a `demo-`
#     project, e.g. from eventus/:
#       firebase emulators:start --only auth,firestore --project demo-eventus
#   * sneat-go built from the ROOT main.go (sneatmain.Main — NOT cmd/sneatserver,
#     which omits the eventus module) and running with:
#       GOOGLE_CLOUD_PROJECT=demo-eventus
#       FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
#       FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
#       PORT=4300
#
# Usage: backend-create-event-smoke.sh [API_BASE] [AUTH_EMU] [FIRESTORE_EMU] [PROJECT]
set -euo pipefail

API_BASE="${1:-http://localhost:4300}"
AUTH_EMU="${2:-127.0.0.1:9099}"
FIRESTORE_EMU="${3:-127.0.0.1:8080}"
PROJECT="${4:-demo-eventus}"
ORIGIN="https://rsvp.express" # an allowlisted known host (exercises CORS too)

email="host-$(date +%s)-$$@example.com"
fail() { echo "FAIL: $*" >&2; exit 1; }

echo "1/5 mint an emulator ID token for a fresh user ($email)"
token=$(curl -fsS -X POST \
  "http://${AUTH_EMU}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=any" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"${email}\",\"password\":\"test1234\",\"returnSecureToken\":true}" \
  | node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(0)).idToken||"")')
[ -n "$token" ] || fail "no idToken from the Auth emulator"
auth=(-H "Origin: ${ORIGIN}" -H "Authorization: Bearer ${token}" -H 'Content-Type: application/json')

echo "2/5 init the user record (users/{uid})"
code=$(curl -fsS -o /dev/null -w '%{http_code}' -X POST "${API_BASE}/v0/users/init_user_record" "${auth[@]}" \
  -d "{\"authProvider\":\"password\",\"email\":\"${email}\",\"emailIsVerified\":true,\"ianaTimezone\":\"UTC\",\"names\":{\"firstName\":\"E2E\",\"lastName\":\"Host\"}}")
[ "$code" = "200" ] || fail "init_user_record -> $code (want 200)"

echo "3/5 create the host's family space"
space_id=$(curl -fsS -X POST "${API_BASE}/v0/spaces/create_space" "${auth[@]}" \
  -d '{"type":"family","title":"E2E Family"}' \
  | node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(0)).space.id||"")')
[ -n "$space_id" ] || fail "create_space returned no id"

echo "4/5 create an event in the family space (the api4eventus write path)"
resp=$(curl -fsS -w '\n%{http_code}' -X POST "${API_BASE}/v0/api4eventus/spaces/${space_id}/events" "${auth[@]}" \
  -d '{"title":"Sophie'\''s 10th Birthday","location":"123 Party Lane","start":"2026-07-01T17:30:00Z","durationMinutes":90}')
http_code=$(printf '%s' "$resp" | tail -n1)
event_id=$(printf '%s' "$resp" | sed '$d' | node -e 'process.stdout.write((JSON.parse(require("fs").readFileSync(0)).id)||"")')
[ "$http_code" = "201" ] || fail "create event -> $http_code (want 201): $resp"
[ -n "$event_id" ] || fail "create event returned no id"

echo "5/5 assert the EMBED model in Firestore: happening kind=event, NO overlay"
docs="http://${FIRESTORE_EMU}/v1/projects/${PROJECT}/databases/(default)/documents"
kind=$(curl -fsS "${docs}/spaces/${space_id}/ext/calendarius/happenings/${event_id}" \
  | node -e 'const d=JSON.parse(require("fs").readFileSync(0));process.stdout.write((d.fields&&d.fields.kind&&d.fields.kind.stringValue)||"")')
[ "$kind" = "event" ] || fail "happening kind=$kind (want event)"
overlays=$(curl -fsS "${docs}/spaces/${space_id}/ext/eventus/events" \
  | node -e 'const d=JSON.parse(require("fs").readFileSync(0));process.stdout.write(String((d.documents||[]).length))')
[ "$overlays" = "0" ] || fail "expected 0 eventus overlay docs, found $overlays"

echo "PASS: space=${space_id} event=${event_id} happening.kind=event overlays=0"
