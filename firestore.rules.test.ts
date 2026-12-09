/**
 * Firestore Security Rules — Dirty Dozen Verification Specification
 * Covers all 12 adversarial attack vectors defined in security_spec.md.
 * Run against the Firebase Emulator Suite (`@firebase/rules-unit-testing`) when executing local integration tests.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: 'anonymous' | 'unverified' | 'bob' | 'alice';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Profile Read',
    actor: 'anonymous',
    operation: 'get',
    path: '/users/alice',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User PII Theft',
    actor: 'bob',
    operation: 'get',
    path: '/users/alice',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    actor: 'unverified',
    operation: 'create',
    path: '/users/unverified_uid',
    payload: { uid: 'unverified_uid', displayName: 'Spoof', email: 's@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection (isAdmin)',
    actor: 'alice',
    operation: 'create',
    path: '/users/alice',
    payload: { uid: 'alice', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Client Timestamp Forgery',
    actor: 'alice',
    operation: 'create',
    path: '/users/alice',
    payload: { uid: 'alice', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Immutable Field Hijack on Profile Update',
    actor: 'alice',
    operation: 'update',
    path: '/users/alice',
    payload: { uid: 'bob' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned Subcollection Create (Missing Parent)',
    actor: 'alice',
    operation: 'create',
    path: '/users/alice/attempts/att_orphan',
    payload: { id: 'att_orphan', uid: 'alice' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID Poisoning Attack',
    actor: 'alice',
    operation: 'create',
    path: '/users/alice/attempts/bad!id@with#invalid$chars',
    payload: { id: 'bad!id@with#invalid$chars', uid: 'alice' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Attempt Identity Spoofing',
    actor: 'alice',
    operation: 'create',
    path: '/users/alice/attempts/att_spoof',
    payload: { id: 'att_spoof', uid: 'bob' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable Attempt Update Tampering',
    actor: 'alice',
    operation: 'update',
    path: '/users/alice/attempts/att_1',
    payload: { netScore: 999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Array Exhaustion (Denial of Wallet)',
    actor: 'alice',
    operation: 'update',
    path: '/users/alice',
    payload: { bookmarkedIds: Array.from({ length: 500 }, (_, i) => `q_${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Daily Log Invalid DateKey & Overflow Study Minutes',
    actor: 'alice',
    operation: 'create',
    path: '/users/alice/dailyLogs/invalid_date',
    payload: { dateKey: 'invalid_date', uid: 'alice', studyMinutes: 99999 },
    expected: 'PERMISSION_DENIED',
  },
];
