---
name: No DB foreign keys — cascades are app-level
description: Why deleting any entity must manually clean up its references inside a transaction.
---

# This schema has NO database-level foreign keys

Every "relation" is a plain `integer` column holding another row's id
(`listings.userId`, `messages.senderId`, `messages.conversationId`,
`orders.buyerId/sellerId`, `reports.reporterId/targetId`, …). There are no
`references()` / `ON DELETE` constraints, so Postgres will NOT cascade anything.

**Crucially, `conversations.participantIds` is an integer ARRAY** — it can never
be a foreign key, so even if FKs were added elsewhere, conversation membership
must always be cleaned up in application code.

## Rule
Whenever you delete an entity, you must explicitly delete everything that
references it, inside a single `db.transaction(...)` so it's all-or-nothing.
Query conversation membership with `sql\`<id> = ANY(${conversationsTable.participantIds})\``
and guard every `inArray(col, ids)` with `ids.length > 0` (empty arrays are invalid SQL).

**Why:** before this, admin user-deletion only removed the user row, leaving orphan
listings and one-sided "broken" chats (the other participant kept a thread pointing at
a deleted user). Deleting the whole conversation — not just the leaving user's messages —
is the correct product behavior, otherwise the broken half-thread survives.

**How to apply:** deleting a user → remove their listings, the conversations they
participate in, and all messages in those conversations (covers them as sender AND
recipient) plus any `senderId = user` strays. Keep scope deliberate: user-deletion does
NOT touch orders/reports unless a task explicitly asks. The same manual-cascade duty
applies to any future "delete X" endpoint.
