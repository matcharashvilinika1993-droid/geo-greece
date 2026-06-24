---
name: Admin table cache invalidation
description: Why admin tables silently fail to refresh after a mutation, and the rule that prevents it.
---

# Admin table cache invalidation

Admin list tables (users, listings, reports, escrow, content, etc.) are
React-Query-backed and registered under Orval-generated query keys, which are
URL-based: `getGetAdminUsersQueryKey()` → `["/api/admin/users"]`,
`getGetAdminListingsQueryKey()` → `["/api/admin/listings"]` (with the params
object appended when called with args).

**Rule:** after a mutation, invalidate using the generated `getGet…QueryKey()`
function (call it with NO args to get the URL prefix), never a hand-written
string like `["getAdminUsers"]`.

**Why:** a hardcoded string key compiles fine and throws no error, but it does
NOT match the real registered key, so `invalidateQueries` is a silent no-op — the
DB updates instantly yet the table never refetches and the admin must hit F5.
This bit both users-tab and listings-tab (delete/status/VIP/ban/featured all
funnel through one `invalidate()` helper, so one wrong key broke every action).

**How to apply:** calling the key fn with no args returns just the URL element,
which React Query prefix-matches against every search/filter param variation in
the cache — so it refreshes all cached variants of that table, not only the
active one. Mirror the already-correct convention in reports-tab.
