# Firestore Security Specification — RRB Math Archive 2025–2026

## Data Invariants
1. **Strict Ownership Isolation**: Every learner's profile (`/users/{userId}`) and test attempts (`/users/{userId}/testAttempts/{attemptId}`) are strictly private to `request.auth.uid == userId`. No user can read, list, create, modify, or delete another user's records.
2. **Email Verification Required for All Mutations**: Every `create`, `update`, and `delete` requires `request.auth != null && request.auth.token.email_verified == true`.
3. **No User Enumeration**: `allow list` on `/users/{userId}` is explicitly `false`.
4. **Parent-Exists Master Gate**: Creating a `testAttempt` under `/users/{userId}/testAttempts/{attemptId}` requires `exists(/databases/$(database)/documents/users/$(userId))`.
5. **Immutable Test Attempts**: Submitted `testAttempts` cannot be edited (`allow update: if false;`), preventing retroactive score tampering.
6. **Immutable Ownership & Timestamps**: `uid` and `createdAt` on `/users/{userId}` cannot change after creation. `createdAt` and `updatedAt` must equal `request.time` via Firestore `serverTimestamp()`.
7. **Strict Schema & Bounds**:
   - All document IDs match `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
   - `bookmarkedIds` max 250 items; `completedPlanTasks` max 100 items; `responses` min 1, max 50 items.
   - Numeric scores, counts, percentages, and durations are strictly range-bounded and mathematically consistent (`correct + wrong == attempted`, `attempted + skipped == totalQuestions`).

## Dirty Dozen Adversarial Payloads (Must Be Denied)
1. **Unauthenticated read** of `/users/uid_1` or `/users/uid_1/testAttempts/att_1`.
2. **Cross-user read/list** where `uid_2` attempts to `get` or `list` `/users/uid_1/testAttempts`.
3. **User enumeration** where `uid_1` attempts `list` on `/users`.
4. **Unverified email write** where `request.auth.token.email_verified == false` attempts to create `/users/uid_1`.
5. **Ownership spoofing** where `uid_1` creates `/users/uid_1` with `uid: "uid_2"` or creates a `testAttempt` with `uid: "uid_2"`.
6. **Orphan subcollection write** where `uid_1` creates `/users/uid_1/testAttempts/att_1` before `/users/uid_1` exists.
7. **Schema pollution / extra field injection** adding `role: "admin"` or `isPro: true` on `/users/uid_1` create or update.
8. **Score tampering via update** where `uid_1` attempts to `update` an existing `/users/uid_1/testAttempts/att_1`.
9. **Timestamp forgery** where `createdAt` or `updatedAt` is a client-fabricated timestamp not equal to `request.time`.
10. **Immutable field mutation** where `uid_1` updates `/users/uid_1` and alters `createdAt` or `uid`.
11. **DoS unbounded payload** where `bookmarkedIds` exceeds 250 items, `responses` exceeds 50 items, or `title` exceeds 140 chars.
12. **Path/ID traversal or malformed math counts** where `attemptId` contains invalid characters (`../bad`) or `correct + wrong != attempted`.
