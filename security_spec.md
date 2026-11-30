# Recharge Expres — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII & Profile Isolation (`/users/{userId}`)**: A user profile contains PII (`email`, `phone`) and financial wallet state (`walletBalance`, `commissionEarned`). Only the authenticated owner (`request.auth.uid == userId`) or a verified admin (`www.maa365@gmail.com` or `/admins/{uid}`) may read or write the document. Self-assigning `role == 'admin'` on creation by non-admins is strictly forbidden.
2. **Wallet Ledger & Transaction Integrity (`/transactions/{transactionId}`)**: Every transaction must belong to `request.auth.uid` (`incoming().userId == request.auth.uid`), have bounded positive amounts (`amount > 0 && amount <= 100000`), strict enum categories and payment methods, and `createdAt == request.time`. Once a transaction reaches a terminal status (`success`, `failed`, `refunded`), non-admin updates are permanently locked.
3. **Notification Ownership (`/notifications/{notificationId}`)**: Users can only read/list notifications where `resource.data.userId == request.auth.uid`. Updates by owners can only toggle `isRead`.
4. **System Config Protection (`/system_configs/{configId}`)**: Readable by verified signed-in users so the client app knows active gateways and commission percentages, but writable strictly by verified admins (`isAdmin()`).
5. **Saral Recharge Transaction Persistence (`/recharge_transactions/{transactionId}`)**: Saved prior to Saral API dispatch with `status == 'PENDING'`, strict `transactionId == documentId`, `userId == request.auth.uid`, and `createdAt == request.time`. Only the owner or verified admin can read/list their transactions. Non-admin updates are allowed ONLY while `existing().status == 'PENDING'` to record the verified final status (`SUCCESS` / `FAILED`), `apiTransactionId`, `failureReason`, `refundStatus`, `refundTransactionId`, and sanitized `rawApiResponse`. Terminal `SUCCESS` or `FAILED` records are permanently locked against non-admin edits.
6. **Atomic Wallet Ledger (`/wallet_ledger/{entryId}`)**: Strictly append-only (`update` and `delete` denied for all clients) and owner-scoped (`resource.data.userId == request.auth.uid || isAdmin()`).

## 2. The "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Profile Read**: `auth = null` attempting `get(/users/user_123)`.
2. **Cross-User PII Scrape**: `auth.uid = 'attacker_1'` attempting `get(/users/victim_2)`.
3. **Privilege Escalation (Self-Admin)**: `auth.uid = 'user_1'` creating `/users/user_1` with `role: 'admin'`.
4. **Shadow Field Injection on Profile**: `auth.uid = 'user_1'` updating `/users/user_1` with `{ isSuperVerified: true }`.
5. **Unverified Email Write**: `auth.token.email_verified = false` attempting `create` on `/users/user_1`.
6. **Negative / Overflow Wallet Balance**: `auth.uid = 'user_1'` setting `walletBalance: -500` or `walletBalance: 999999999`.
7. **Forged Transaction Owner**: `auth.uid = 'attacker_1'` creating `/recharge_transactions/REX1234` with `userId: 'victim_2'`.
8. **Spoofed Transaction Timestamp**: `auth.uid = 'user_1'` creating `/recharge_transactions/REX1234` with `createdAt` in the past.
9. **Terminal Transaction & Double-Refund Mutation**: `auth.uid = 'user_1'` updating `/recharge_transactions/REX1234` whose existing status is `'FAILED'` or `'SUCCESS'` to alter `refundStatus` or `amount`.
10. **Blanket Transaction List Scraping**: `auth.uid = 'attacker_1'` running an unfiltered `list` on `/recharge_transactions` to read other users' recharges.
11. **ID Poisoning Attack**: Creating a document with a 200-character or special-character poisoned ID.
12. **Unauthorized Admin Config / Ledger Tampering**: Regular customer `auth.uid = 'user_1'` attempting to update `/system_configs/main` or mutate/delete `/wallet_ledger/{entryId}`.

