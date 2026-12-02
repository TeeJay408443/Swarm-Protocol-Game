# Phase 0: Security Specification & Dirty Dozen Audit Plan

## 1. Data Invariants
1. **Global Safety Net**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Score Math & Immutability (`/scores/{scoreId}`)**: Every score document MUST satisfy `finalScore == survivalSeconds * 10 + coinsCollected * 25`, `isPublic == true`, `createdAt == request.time`, and when `authType == 'google'` MUST have `request.auth != null && request.auth.token.email_verified == true && userId == request.auth.uid`. Scores cannot be edited (`update: if false`) and can only be deleted by `isAdmin()`.
3. **Operative Ownership & Anti-Privilege-Escalation (`/operatives/{accountId}`)**:
   - Contains zero PII (`email` is isolated in `/account_private/{accountId}`).
   - Users can only create their own `/operatives/{accountId}` when `request.auth != null && request.auth.token.email_verified == true && accountId == request.auth.uid` with `status == 'active'` and `devNote == ''`.
   - Non-admin updates cannot change `id`, `authType`, `createdAt`, `status`, or `devNote` (only `isAdmin()` may suspend/unsuspend or set `devNote`), and suspended accounts cannot mutate their state.
4. **PII Isolation (`/account_private/{accountId}`)**: Contains `email` and full inventory/mastery snapshot. Read/Write is strictly limited to `isOwner(accountId)` or `isAdmin()`. List queries are restricted to `isAdmin()`.
5. **Dev Actions (`/dev_actions/{actionId}`)**: Only `isAdmin()` may create or delete commands, and creation verifies `exists(/databases/$(database)/documents/operatives/$(incoming().targetAccountId))`. Target owners may only acknowledge receipt (`affectedKeys().hasOnly(['acknowledged', 'acknowledgedAt'])`, `acknowledged == true`, `acknowledgedAt == request.time`).
6. **Admin Records (`/admins/{uid}`)**: Read-only from client SDK (`allow write: if false`); list disallowed (`allow list: if false`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Admin Email Spoof**: Signed in with `email == '408443@guhsd.net'` and `email_verified == false` attempting to list `/account_private` -> `PERMISSION_DENIED`.
2. **PII Cross-Account Read**: Authenticated user A (`uidA`) calling `get` on `/account_private/uidB` -> `PERMISSION_DENIED`.
3. **Unscoped Private List**: Non-admin authenticated user listing `/account_private` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Operative Create**: Creating `/operatives/{uid}` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Self-Unsuspend / Moderation Bypass**: Suspended owner attempting `update` on `/operatives/{uid}` to set `status: 'active'` or clear `devNote` -> `PERMISSION_DENIED`.
6. **Impersonating Verified User on Leaderboard**: Unauthenticated or user B submitting `/scores/{id}` with `authType: 'google'` and `userId: 'uidA'` -> `PERMISSION_DENIED`.
7. **Forged Leaderboard Math**: Submitting `/scores/{id}` with `survivalSeconds: 10, coinsCollected: 0, finalScore: 999999` -> `PERMISSION_DENIED`.
8. **Score Mutation Attempt**: Owner attempting `update` on an existing `/scores/{id}` -> `PERMISSION_DENIED`.
9. **Oversized Array Denial-of-Wallet**: Updating `/operatives/{uid}` with `equippedAccessoryIds` having 4+ elements or strings > 64 chars -> `PERMISSION_DENIED`.
10. **Forged Dev Action Creation**: Non-admin creating `/dev_actions/{id}` to grant themselves 1,000,000 coins -> `PERMISSION_DENIED`.
11. **Orphaned Dev Action**: Admin creating `/dev_actions/{id}` for non-existent `targetAccountId` -> `PERMISSION_DENIED`.
12. **Dev Action Payload Tampering by Target**: Target owner updating `/dev_actions/{id}` to change `amount` or `actionType` instead of only `['acknowledged', 'acknowledgedAt']` -> `PERMISSION_DENIED`.
