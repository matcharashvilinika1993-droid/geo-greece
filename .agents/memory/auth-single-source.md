---
name: Auth single source of truth
description: How GEO GREECE avoids logged-out-but-still-shown stale auth state
---

The fix for "logged-out user still appears logged in" stale-state.

**Rule:** Auth state has exactly ONE source — the `/auth/me` server query, accessed
everywhere via the shared `getGetAuthMeQueryKey()` (so React Query dedupes it to a
single request across header, route guards, checkout, etc.). Never keep a parallel
`useState`/localStorage copy as the source of truth.

**Logout must do BOTH halves or state goes stale:**
- Server `/auth/logout`: `req.session.destroy()` + `res.clearCookie("connect.sid")`.
- Client: call logout mutation, then `setQueryData(getGetAuthMeQueryKey(), null)` +
  invalidate + remove user-scoped queries + clear legacy `localStorage["geoUser"]`.

**Why:** Originally the header read auth from local state/localStorage, so a logout
that only cleared the cookie left the UI showing the old user (could still reach
checkout). Centralizing on the server query + destroying the session closes every
stale path.

**How to apply:** Any new auth-gated surface consumes `useAuth()`/`useAuthActions()`
from `lib/use-auth.ts` — do not re-introduce a local auth copy.
