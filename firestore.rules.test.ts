/**
 * Firestore Security Rules Verification Specification
 * Covers valid learner flows and the Dirty Dozen adversarial payloads from security_spec.md.
 */

export interface SecurityRuleTestCase {
  id: string;
  description: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  expected: 'ALLOW' | 'DENY';
}

export const FIRESTORE_RULE_TEST_CASES: SecurityRuleTestCase[] = [
  {
    id: 'valid-profile-create',
    description: 'Verified owner creates /users/{uid} with strict schema and server timestamps',
    operation: 'create',
    path: '/users/user_alpha',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'ALLOW',
  },
  {
    id: 'valid-profile-update',
    description: 'Verified owner updates bookmarks and completedPlanTasks without altering uid or createdAt',
    operation: 'update',
    path: '/users/user_alpha',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'ALLOW',
  },
  {
    id: 'valid-attempt-create',
    description: 'Verified owner creates immutable testAttempt after parent user doc exists',
    operation: 'create',
    path: '/users/user_alpha/testAttempts/att_101',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'ALLOW',
  },
  {
    id: 'deny-unauth-read',
    description: 'Dirty Dozen #1: Unauthenticated read of user profile is denied',
    operation: 'get',
    path: '/users/user_alpha',
    auth: null,
    expected: 'DENY',
  },
  {
    id: 'deny-cross-user-read',
    description: 'Dirty Dozen #2: Cross-user read of another user test attempts is denied',
    operation: 'list',
    path: '/users/user_alpha/testAttempts',
    auth: { uid: 'user_beta', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'deny-user-enumeration',
    description: 'Dirty Dozen #3: Listing /users collection is denied for all users',
    operation: 'list',
    path: '/users',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'deny-unverified-write',
    description: 'Dirty Dozen #4: Unverified email cannot write profile or test attempts',
    operation: 'create',
    path: '/users/user_unverified',
    auth: { uid: 'user_unverified', email_verified: false },
    expected: 'DENY',
  },
  {
    id: 'deny-uid-spoofing',
    description: 'Dirty Dozen #5: Owner cannot write mismatched uid field inside payload',
    operation: 'create',
    path: '/users/user_alpha/testAttempts/att_spoof',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'deny-orphan-attempt',
    description: 'Dirty Dozen #6: Cannot create testAttempt before parent /users/{uid} exists',
    operation: 'create',
    path: '/users/user_new/testAttempts/att_orphan',
    auth: { uid: 'user_new', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'deny-schema-pollution',
    description: 'Dirty Dozen #7: Extra fields like role=admin are rejected by keys().hasOnly()',
    operation: 'update',
    path: '/users/user_alpha',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'deny-attempt-update',
    description: 'Dirty Dozen #8: Submitted testAttempt cannot be modified retroactively',
    operation: 'update',
    path: '/users/user_alpha/testAttempts/att_101',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'deny-timestamp-forgery',
    description: 'Dirty Dozen #9: Client-supplied timestamp != request.time is rejected',
    operation: 'create',
    path: '/users/user_alpha/testAttempts/att_backdated',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'deny-immutable-createdAt',
    description: 'Dirty Dozen #10: Updating createdAt or uid on user profile is rejected',
    operation: 'update',
    path: '/users/user_alpha',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'deny-oversized-array',
    description: 'Dirty Dozen #11: Exceeding 250 bookmarks or 50 responses is rejected',
    operation: 'update',
    path: '/users/user_alpha',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'DENY',
  },
  {
    id: 'deny-invalid-id-and-math',
    description: 'Dirty Dozen #12: Invalid document ID or inconsistent correct+wrong!=attempted is rejected',
    operation: 'create',
    path: '/users/user_alpha/testAttempts/bad..id',
    auth: { uid: 'user_alpha', email_verified: true },
    expected: 'DENY',
  },
];
