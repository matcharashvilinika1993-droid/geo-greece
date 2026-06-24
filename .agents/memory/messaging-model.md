---
name: Messaging model (conversations & messages)
description: How buyer↔seller chat is secured, how unread is computed, and how shadow-ban hides content/threads.
---

# Messaging model

All `/api/conversations` and `/api/messages` endpoints require `requireAuth`. The
acting user id (`userId`/`senderId`) is ALWAYS read from `req.session.userId`,
never from the request body or query — clients cannot spoof identity.

## Per-user unread (no shared counter)
Unread is computed LIVE per viewer in `GET /conversations`, not read from the
denormalized `conversations.unreadCount` column (that column is now unused/dead —
do not reintroduce reliance on it).
- A conversation is strictly 2-party, so the per-message `messages.isSeen` flag is
  an accurate per-user read marker: a message's only recipient is the non-sender.
- unread for viewer = count of messages where `senderId != viewer AND isSeen=false AND isHidden=false`.
- `GET /messages` marks the other party's visible messages `isSeen=true` on open,
  which is what clears unread. `POST /messages` no longer touches any unread counter.

**Why:** one shared `unreadCount` column cannot represent two users' unread states —
the sender saw their own message reflected as "unread" on their own list.

## Client-side unread badge (header)
The global header chat-icon badge is client-summed from each conversation's
`unreadCount` returned by `GET /conversations` — there is no dedicated
unread-count endpoint. The header hook and the messages page MUST share the same
React Query key `["/api/conversations", <userId>]` so one cache entry stays
coherent across the app; the header polls it (`refetchInterval`) so a recipient's
badge lights up without opening a thread.

**Why:** unread is derived data, not pushed (no websocket/SSE). Opening a thread
only marks-seen server-side, so the messages page invalidates that exact query key
after `GET /messages` settles to clear the badge instantly instead of waiting a
poll. Diverge the key between call sites and the badge and list desync.

## Shadow-ban (messages.isHidden)
Shadow-banned senders' messages are persisted with `isHidden=true` and must stay
hidden from the recipient — content, preview, unread, AND thread existence:
- `POST /messages`: if sender `isShadowBanned`, set `isHidden=true` and SKIP the
  `lastMessage`/`lastMessageAt` preview update.
- `GET /messages`: filter `(isHidden=false OR senderId=viewer)` so only the author sees their hidden message.
- `GET /conversations`: drop threads where every message is hidden from the viewer
  (visible count == 0) so shadow-ban also conceals the thread's existence. Threads
  with zero messages yet (freshly created, not yet sent) are kept.
- Admin moderation (`admin-moderation.ts`) intentionally does NOT apply the
  `isHidden` filter — admins see everything.

## Find-or-create conversation
`POST /conversations` is a find-or-create serialized by
`pg_advisory_xact_lock(hashtext(key))` inside a transaction, where key =
`conversation:<listingId|none>:<minId>:<maxId>`. There is NO DB unique constraint
(participantIds is an unordered int array + nullable listingId), so the advisory
lock is what prevents duplicate threads from concurrent "Send Message" clicks.
When `listingId` is provided it must belong to `sellerId` (else 400/404).

**How to apply:** if you add a third participant type or change participant storage,
the isSeen-as-unread assumption and the advisory-lock key both need revisiting.
