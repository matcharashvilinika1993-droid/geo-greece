---
name: Phone verification disabled for launch
description: Why registration auto-verifies (no SMS) and how to re-enable phone verification safely.
---

# Phone verification disabled for launch

Registration does NOT verify phone ownership. `/auth/register` creates the user
with `isPhoneVerified: true`, generates/sends no SMS code, and the frontend auth
modal chains register → login so the user is signed in immediately. The
`/auth/login` "must verify phone" gate was also removed (this also rescues users
orphaned during the broken-SMS window — their row existed but was unverified).

**Why:** No SMS provider is configured, so `sendSms()` silently no-ops (it logs
and returns true) and the code never reaches the user — registration was fully
blocked in production. We deliberately chose phone+password-only signup.

**Why we did NOT just expose/hardcode the OTP (the original ask):** the same
6-digit code path powers password reset (`/auth/request-reset` +
`/auth/reset-password`). Returning the code in the API response — or hardcoding
123456 — would let anyone reset and take over ANY verified account: a full auth
bypass, not just fake signups. Never expose verification/reset codes in responses
or hardcode them, even "temporarily" in production.

**Still broken:** password reset remains SMS-dependent and non-functional in
production until a real SMS provider is connected.

**How to re-enable verification (once Twilio/SMS is configured):**
1. `/auth/register`: set `isPhoneVerified: false`; restore code generation +
   `phoneVerifications` insert + `sendSms`.
2. `/auth/login`: restore the `if (!user.isPhoneVerified) 403` gate.
3. Frontend `auth-modal.tsx`: restore the `verify` flow (code-entry step) instead
   of the register→login chain.
A managed Twilio connector is available via integrations; `sendSms()` already
reads `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_PHONE_NUMBER`.
