---
name: Session cookies in the Replit preview iframe
description: Why session/auth cookies must be SameSite=None; Secure for the app to work in the Replit preview/Canvas.
---

# Session cookies must be SameSite=None; Secure (+ client credentials:include)

The Replit workspace preview pane and Canvas embed the running app inside a
**cross-site iframe** (top-level page is replit.com, the app is served from
`*.replit.dev`). In a cross-site iframe the browser will NOT attach a
`SameSite=Lax`/`Strict` cookie to requests the app makes — so every authenticated
request returns **401 right after a successful login/register**, even though the
server creates and stores the session correctly.

## Symptom vs. cause
- Symptom: "401 everywhere even after login"; listing creation + image uploads fail.
  Looks like the server isn't persisting sessions.
- Real cause: server sessions ARE fine — a cookie-jar curl round-trip returns 200.
  The browser simply never sends the cookie from the cross-site preview iframe.

## The fix (both halves required)
1. Server cookie: `sameSite: "none"` + `secure: true`. SameSite=None REQUIRES Secure
   or the browser drops the cookie. Secure is safe because the dev preview AND
   production are both HTTPS through the Replit proxy, with `app.set("trust proxy", 1)`
   so express-session sees `X-Forwarded-Proto: https` and emits the cookie.
2. Client: send `credentials: "include"` on every API call — the shared orval
   `custom-fetch` mutator, AND any raw `fetch` (e.g. the object-storage
   `/uploads/request-url` presigned-URL POST). The PUT to the GCS signed URL must
   NOT carry credentials.

## How to verify
Test against the real HTTPS dev domain (`$REPLIT_DEV_DOMAIN`), NOT plain
`localhost:80`: over plain HTTP express refuses to set a Secure cookie, so a
localhost curl looks "broken" even when the config is correct. Expect
`set-cookie: ...; Secure; SameSite=None`, then `/auth/me` with that cookie → 200.

**Why this matters:** `secure: isProd` (Secure only in production) is a common default
that silently breaks auth in the dev preview. Do NOT gate Secure/SameSite on NODE_ENV
in this environment.

# SameSite=None is necessary but NOT sufficient — add a bearer-token fallback

Even with `SameSite=None; Secure` + `credentials: "include"`, browsers **block the
cookie as a third-party cookie** inside the cross-site preview/Canvas iframe (Chrome
3p-cookie phase-out, Safari ITP). The cookie is never stored, so auth still 401s in
the browser — while a cookie-jar curl test passes (curl ignores 3p-cookie policy).
Tell-tale: `/auth/me` returns 401 even AFTER a 200 login, and the UI only *looks*
logged in because it cached the login response body.

**Fix (works in iframe AND first-party production):** accept the session via an
`Authorization: Bearer <sid>` header in addition to the cookie.
- Server returns `req.sessionID` in the login + verify-phone response bodies —
  spread it AFTER the zod `.parse()` (zod strips unknown keys otherwise).
- A pre-`session()` middleware turns `Authorization: Bearer <sid>` into a signed
  `connect.sid` cookie so express-session loads it — ONLY when no real cookie is
  present, so first-party cookie auth keeps precedence. Sign exactly like
  cookie-signature: `s:${sid}.` + `HMAC-SHA256(secret, sid)` base64 with trailing
  `=` stripped; URL-encode before injecting.
- Client persists the token in localStorage and sends it on every request: the
  orval `custom-fetch` already has `setAuthTokenGetter`; the object-storage
  `useUpload` needs its own `setUploadAuthTokenGetter` (separate lib, own fetch).
  Capture token on login/verify onSuccess; clear on logout.
- On login/verify, call `req.session.regenerate()` BEFORE setting `userId` and
  return the regenerated `req.sessionID` — prevents session fixation (the planted
  id never becomes the authenticated one).

**Verify** the bearer path with curl using NO cookie jar, only the `Authorization`
header: `/auth/me` → 200 and `/storage/uploads/request-url` → 200 proves the iframe
case is fixed (this is the one curl test that actually reproduces the browser).
