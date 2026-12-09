# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Owner Isolation (PII Protection)**: Every document under `/users/{userId}` and its subcollections (`attempts`, `dailyLogs`, `aiQuestions`) contains private learner data and PII (`email`). Only the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may read, create, update, or delete their own records.
2. **No Blanket Reads or User Enumeration**: `allow list` is explicitly forbidden on `/users/{userId}` and strictly checks `resource.data.uid == request.auth.uid` on all subcollections.
3. **Master Gate Relational Integrity**: No subcollection document (`attempts`, `dailyLogs`, `aiQuestions`) may be created unless the parent `/users/{userId}` document exists.
4. **Immutable Ownership & Timestamps**: `uid` and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create/update) must strictly equal `request.time`.
5. **Bounded Payload & Anti-Shadow-Field Validation**: All writes invoke a standalone `isValid*` helper checking exact allowed keys, strict types, string lengths, numeric ranges, array length limits, and `isValidId()` on single-document path IDs.
6. **Immutable Test Attempts & AI Questions**: Completed `attempts` and saved `aiQuestions` cannot be mutated after creation (`allow update: if false`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: Unauthenticated client attempts `get /users/alice`.
2. **Cross-User PII Theft**: Verified user `bob` attempts `get /users/alice`.
3. **Unverified Email Spoof**: Signed-in user with `email_verified: false` attempts `create /users/spoof`.
4. **Shadow Field Injection on Profile**: Verified `alice` writes `/users/alice` with extra ghost key `isAdmin: true`.
5. **Client Timestamp Forgery**: Verified `alice` creates `/users/alice` with a backdated client `createdAt` instead of `request.time`.
6. **Immutable Field Hijack on Profile Update**: Verified `alice` attempts `update /users/alice` changing `uid` or `createdAt`.
7. **Orphaned Attempt Create**: Verified `alice` attempts `create /users/alice/attempts/att_1` when parent `/users/alice` does not exist.
8. **ID Poisoning Attack**: Verified `alice` attempts `create /users/alice/attempts/<200-char-invalid-id!@#>` violating `isValidId()`.
9. **Attempt Identity Spoofing**: Verified `alice` writes `/users/alice/attempts/att_1` with `uid: "bob"`.
10. **Attempt Tampering (Update)**: Verified `alice` attempts `update /users/alice/attempts/att_1` to inflate `netScore`.
11. **Array Exhaustion (Denial of Wallet)**: Verified `alice` updates `/users/alice` with `bookmarkedIds` containing 500 entries (> 400 cap).
12. **Daily Log Date Format Injection**: Verified `alice` writes `/users/alice/dailyLogs/not-a-date` with invalid `dateKey` or `studyMinutes: 99999`.
