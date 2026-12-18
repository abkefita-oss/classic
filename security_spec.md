# Security Specification — Classic Fast Food & Shiro House ERP

## 1. Data Invariants
1. Every document under `/users/{userId}/...` belongs strictly to `userId` and requires `request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId` (or bootstrapped verified admin).
2. All `ownerId` and `uid` fields must strictly match `request.auth.uid` on create and remain immutable on update.
3. All document IDs (`userId`, `settingId`, `itemId`, `orderId`, `stockId`, `expenseId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. `createdAt` is strictly validated against `request.time` on creation and immutable on update; `updatedAt` is strictly validated against `request.time` on every write.
5. `Order` documents enforce numeric non-negativity, bounded line-item arrays (`1..30`), valid `paymentStatus` enum values, and terminal state locking once `paymentStatus` reaches `'paid'` or `'void'` (overridable only by verified admin).
6. User PII (`email`) is strictly isolated in `/users/{userId}` and readable/writable only by the owner or verified admin.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Create a `menuItems` document with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Write as user whose `email_verified` is `false` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Read**: User A reads `/users/userB/orders/order1` -> `PERMISSION_DENIED`.
4. **Cross-Tenant List**: User A lists `/users/userB/menuItems` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: User A creates `/users/userA/menuItems/item1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection**: Create a `menuItems` doc containing an undeclared `isAdmin: true` field -> `PERMISSION_DENIED`.
7. **Resource Poisoning (Oversized ID)**: Write `/users/userA/menuItems/${'a'.repeat(150)}` -> `PERMISSION_DENIED`.
8. **Resource Poisoning (Oversized String)**: Create `menuItems` doc with `name: "x".repeat(500)` -> `PERMISSION_DENIED`.
9. **Value Poisoning on Update**: Update `menuItems` price to `-50` or `"free"` -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Update `orders` doc attempting to mutate `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
11. **Terminal State Bypass**: Attempt to modify an `Order` whose existing `paymentStatus == 'paid'` back to `'unpaid'` -> `PERMISSION_DENIED`.
12. **Timestamp Forgery**: Create an `Expense` with a backdated client `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
