---
name: Guest gating must be enforced server-side
description: UI-gating a sensitive field is not enough — the public API must null it for guests, and the client must refetch after login.
---

# Guest-gated fields need server enforcement + post-login refetch

When a field is shown only to logged-in users (e.g. seller phone behind a "Show Phone" auth modal), gating it in the React UI alone is insufficient: any guest can hit the public endpoint directly and scrape it.

**Rule:** if a public (no `requireAuth`) route returns a sensitive field, null it when there is no session — `field: req.session.userId ? value : null`. Do this even when the UI already hides it.

**Why:** the listing detail route `GET /api/listings/:id` is public (guests must browse). Returning the seller `userPhone` unconditionally leaked it via the raw API despite the UI gate. Caught in code review, not by the e2e test (which only drove the UI).

**How to apply:**
- Gate the field on `req.session.userId` in the route response, not just in the client.
- Consequence: a guest's cached query now holds the nulled field. After the user logs in via the modal, you MUST `refetch()` that query before revealing, or the client shows stale `null`. In listing-detail the AuthModal `onSuccess` calls `refetchListing()` then sets `phoneRevealed`.
- A user who is already authenticated on first load gets the field immediately — only the guest→login transition needs the refetch.
