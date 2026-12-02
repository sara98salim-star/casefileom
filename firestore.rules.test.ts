/**
 * Security Rules Specification Verification Suite for Case File Storefront
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules invariants.
 */

export interface SecurityTestCase {
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOW';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    name: '1. Reject shadow field injection on order create',
    collection: 'orders/OM-1001',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'OM-1001', status: 'new', isAdminApproved: true }
  },
  {
    name: '2. Reject state shortcutting (delivered) on order create',
    collection: 'orders/OM-1002',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'OM-1002', status: 'delivered' }
  },
  {
    name: '3. Reject spoofed non-server submittedAt on order create',
    collection: 'orders/OM-1003',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'OM-1003', submittedAt: '2020-01-01T00:00:00Z' }
  },
  {
    name: '4. Reject negative or zero total on order create',
    collection: 'orders/OM-1004',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'OM-1004', total: -10 }
  },
  {
    name: '5. Reject orphaned order without atomic orderTracking sibling',
    collection: 'orders/OM-1005',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '6. Reject malformed or oversized document ID',
    collection: `orders/${'A'.repeat(150)}`,
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '7. Reject unverified email claiming admin address on product write',
    collection: 'products/case-test',
    operation: 'create',
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '8. Reject non-admin reading PII orders collection',
    collection: 'orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '9. Reject listing all orderTracking documents (anti-scraping)',
    collection: 'orderTracking',
    operation: 'list',
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '10. Reject non-admin mutating storeConfig/public',
    collection: 'storeConfig/public',
    operation: 'update',
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '11. Reject oversized image string exceeding 350KB bound',
    collection: 'products/case-bomb',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { imageUrl: 'x'.repeat(400000) }
  },
  {
    name: '12. Reject mutating immutable submittedAt/total on order update',
    collection: 'orders/OM-1001',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { total: 0.001 }
  }
];
