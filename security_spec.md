# Security Specification: Global Leaderboard

## 1. Data Invariants
1. A leaderboard document at `/leaderboard_miners/{minerId}` may only be created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == minerId` and `incoming().uid == request.auth.uid`.
2. Every document contains strictly public non-PII gaming metadata (`uid`, `displayName`, `coinName`, `coinSymbol`, `alloy`, `totalTaps`, `totalEnergy`, `coinsMinted`, `streakDays`, `isPublic`, `createdAt`, `updatedAt`). Emails, phones, and addresses are never stored.
3. `createdAt` and `updatedAt` must equal server `request.time` on creation, `createdAt` and `uid` are immutable on update, and `updatedAt` must equal `request.time` on update.
4. `totalTaps`, `coinsMinted`, and `streakDays` are non-negative integers within bounded limits, and `totalTaps` / `totalEnergy` / `coinsMinted` cannot decrease on update.
5. `allow list` strictly evaluates `resource.data.isPublic == true && request.query.limit <= 10` so only bounded top-10 public leaderboard queries are permitted.

## 2. The Dirty Dozen Adversarial Payloads
1. Unauthenticated `create` to `/leaderboard_miners/user123` -> `PERMISSION_DENIED`
2. Unverified email (`email_verified: false`) `create` -> `PERMISSION_DENIED`
3. Identity spoofing: `minerId = "otherUser"` while `auth.uid = "attacker"` -> `PERMISSION_DENIED`
4. UID field mismatch: `minerId = auth.uid` but `uid: "victimUid"` -> `PERMISSION_DENIED`
5. Shadow field injection: valid payload + `"isAdmin": true` -> `PERMISSION_DENIED`
6. Oversized `minerId` (> 128 chars or invalid chars like `../admin`) -> `PERMISSION_DENIED`
7. Oversized `displayName` (> 32 chars) or empty string -> `PERMISSION_DENIED`
8. Invalid `coinSymbol` (lowercase `"cbk"` or > 6 chars) -> `PERMISSION_DENIED`
9. Invalid `alloy` enum (`"diamond-scam"`) -> `PERMISSION_DENIED`
10. Negative or non-integer `totalTaps` (`-50` or `"9999"`) -> `PERMISSION_DENIED`
11. Client-forged `createdAt` / `updatedAt` timestamp != `request.time` -> `PERMISSION_DENIED`
12. Unbounded list query without `limit <= 10` or querying `isPublic == false` -> `PERMISSION_DENIED`
