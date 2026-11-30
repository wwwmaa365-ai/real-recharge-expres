/**
 * Firestore Security Rules Verification Specification (Dirty Dozen Test Suite)
 */
export const DIRTY_DOZEN_TESTS = [
  { id: 1, name: 'Unauthenticated Profile Read', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-User PII Scrape', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Privilege Escalation (Self-Admin)', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field Injection on Profile', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unverified Email Write', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Negative or Overflow Wallet Balance', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Forged Transaction Owner', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Spoofed Transaction Timestamp', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Terminal Transaction Mutation', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Blanket Transaction List Scraping', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'ID Poisoning Attack', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Unauthorized Admin Config Tampering', expected: 'PERMISSION_DENIED' },
  { id: 13, name: 'Cross-User Read on recharge_transactions', expected: 'PERMISSION_DENIED' },
  { id: 14, name: 'Terminal FAILED/SUCCESS Mutation on recharge_transactions', expected: 'PERMISSION_DENIED' },
  { id: 15, name: 'Wallet Ledger Update or Delete Attempt', expected: 'PERMISSION_DENIED' },
];

