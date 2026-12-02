# Security Specification: متجر ملف قضية (Case File Storefront)

## 1. Data Invariants
1. **Store Catalog (`products`) & Configuration (`storeConfig`)**: Readable by all storefront visitors without login; mutations (`create`, `update`, `delete`) strictly restricted to verified admin (`sara98salim@gmail.com` with `email_verified == true` or `/admins/{uid}`).
2. **Order PII Isolation (`orders` vs `orderTracking`)**: Customer PII (`fullName`, `phone`, `email`, `address`) lives exclusively in `/orders/{orderId}`. Non-admin users can NEVER `get`, `list`, `update`, or `delete` `/orders`. Public order tracking reads ONLY `/orderTracking/{orderId}` by exact `orderId` (`allow list: if false`), which contains zero PII.
3. **Atomic Order Creation (`existsAfter`)**: Creating `/orders/{orderId}` and `/orderTracking/{orderId}` MUST occur atomically in the same batch; neither can be created as an orphan without the other.
4. **Immutable Audit & Temporal Integrity**: Order `submittedAt` MUST equal `request.time` on create and remain immutable on update. Initial order `status` on create MUST be `'new'` or `'processing'` (cannot self-mark `'delivered'`).
5. **Strict Key & Size Bounds**: Every document enforces `keys().hasAll(...) && keys().hasOnly(...)` on write, `isValidId()` regex (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on path IDs, and explicit `.size()` limits on every string and list.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Order Create**: `{ ..., "isAdminApproved": true }` -> Rejected by `keys().hasOnly(...)`.
2. **Self-Mark Order Delivered on Create**: `{ ..., "status": "delivered" }` -> Rejected by `status in ['new', 'processing']`.
3. **Spoofed Order Timestamp**: `{ ..., "submittedAt": "2020-01-01T00:00:00Z" }` -> Rejected by `submittedAt == request.time`.
4. **Negative / Zero Order Total**: `{ ..., "total": -5 }` -> Rejected by `total > 0`.
5. **Orphaned Order Without Tracking Doc**: Creating `/orders/OM-9999` alone -> Rejected by `existsAfter(/orderTracking/OM-9999)`.
6. **Oversized Order ID (Denial of Wallet)**: `/orders/AAAA...(150 chars)` -> Rejected by `isValidId()`.
7. **Unverified Admin Email Spoof**: Signed-in token `{ email: "sara98salim@gmail.com", email_verified: false }` writing `/products` -> Rejected by `email_verified == true`.
8. **Guest Reading Customer PII**: Unauthenticated `get` or `list` on `/orders` -> Rejected by `isAdmin()`.
9. **Scraping All Order Trackings**: Unauthenticated `list` on `/orderTracking` -> Rejected by `allow list: if false`.
10. **Non-Admin Modifying Store Logo**: Guest or random user updating `/storeConfig/public` -> Rejected by `isAdmin()`.
11. **Oversized Image String Bomb**: Product write with 2MB string in `imageUrl` -> Rejected by `imageUrl.size() <= 350000`.
12. **Mutating Order Price After Creation**: Admin or user updating `total` or `submittedAt` on `/orders/{orderId}` -> Rejected by immutability & `affectedKeys().hasOnly(...)` check.
