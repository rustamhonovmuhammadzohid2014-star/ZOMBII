# Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: Private user data (`email`) only lives under `/users/{uid}/private/info` and is strictly readable and writable only by `request.auth.uid == uid`. Public player discovery (`/playerProfiles/{uid}`) contains zero PII.
2. **Identity Integrity**: Every write requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`), and `uid` / `requesterId` / `fromUid` must match `request.auth.uid`.
3. **Friend Request State Machine**: A friendship begins only as `status == 'pending'` created by `requesterId == request.auth.uid` targeting an existing `/playerProfiles/{recipientId}`, and can only transition once from `'pending'` -> `'accepted'` by `recipientId == request.auth.uid`.
4. **Gift Integrity & Terminal Claim Lock**: An `ownerGifts/{giftId}` document can only be created with `fromUid == request.auth.uid`, `claimed == false`, and an existing recipient `/playerProfiles/{toUid}`. Only the recipient (`toUid == request.auth.uid`) can update `claimed` from `false` -> `true`, and once claimed it is terminally locked against further updates.
5. **Match Invite State Machine**: A `gameInvites/{inviteId}` document can only be created by `fromUid == request.auth.uid` with `status == 'pending'`, targeting an existing `/playerProfiles/{toUid}` and accepted friendship. Only the recipient can transition `'pending'` -> `'accepted' | 'declined'`, only the sender can transition `'pending'` -> `'cancelled'`, and only participants can transition `'accepted'` -> `'finished'`. Terminal statuses (`declined`, `cancelled`, `finished`) are locked.
6. **Temporal & Size Integrity**: All `createdAt` / `updatedAt` fields must equal `request.time`; all IDs match `^[a-zA-Z0-9_\-]+$` (length <= 128); all strings and arrays enforce strict size bounds.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read or write to any collection.
2. Unverified token (`email_verified == false`) attempting to write a profile or gift.
3. Creating `/playerProfiles/{otherUid}` where `uid != request.auth.uid`.
4. Reading `/users/{otherUid}/private/info` as a non-owner user.
5. Adding a ghost/shadow field (`isAdmin: true`) to `playerProfiles`, `friendships`, `ownerGifts`, or `gameInvites`.
6. Mutating `createdAt` or `uid` during a `playerProfiles` update.
7. Forging a client-supplied timestamp instead of server `request.time`.
8. Creating a friendship directly with `status: 'accepted'` bypassing recipient approval.
9. Requester accepting their own friend request (`requesterId` updating `status` to `'accepted'`).
10. Creating a gift or gameInvite targeting a nonexistent `toUid` player profile or non-friend.
11. Re-claiming an already claimed `ownerGifts` doc, or sender self-accepting a `gameInvites` doc.
12. Injecting oversized strings (> 140 chars in `message` or > 128 chars in document ID).
