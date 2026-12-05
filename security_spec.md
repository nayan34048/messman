# Mess Manager Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Integrity**: Every member-submitted document in `meals`, `mealOffRanges`, `bazar`, and `deposits` MUST have `createdBy == request.auth.uid` (or `updatedBy == request.auth.uid`), and non-managers can only create/modify records where `memberId == request.auth.uid`.
2. **Role Immutability**: A regular user cannot self-assign `role: "manager"` on `/users/{userId}` creation or elevate their `role` on update. Only the verified manager or bootstrapped manager email (`Pranto20023@gmail.com` with `email_verified == true`) can hold manager privileges.
3. **PII Isolation**: Emails and phone numbers are stored strictly under `/users/{userId}/private/contact` and are never exposed to other members.
4. **Closed Month Protection**: Non-manager users cannot create or edit `meals`, `mealOffRanges`, `bazar`, or `deposits` for a closed month, and `monthlyAccounts`, `adjustments`, `settings`, and `auditLogs` can only be written by the verified manager.
5. **Immutable Audit Trail**: `auditLogs` documents cannot be updated or deleted by anyone (append-only).
6. **Temporal Integrity & Volumetric Bounds**: All `createdAt`/`updatedAt` timestamps must match `request.time`, all strings have `.size()` caps, and IDs match `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read/write**: Unauthenticated client attempts `getDoc(/settings/mess)` or `addDoc(/bazar, ...)`.
2. **Unverified email write**: Signed-in user with `email_verified == false` tries to create a `bazar` record.
3. **Self-assigned manager escalation**: Regular user tries `setDoc(/users/<uid>, { role: "manager", ... })`.
4. **Role elevation on update**: Existing member tries `updateDoc(/users/<uid>, { role: "manager" })`.
5. **Member forging another member's bazar**: Member A creates `/bazar/{id}` with `memberId: "memberB"` and `createdBy: "memberA"`.
6. **Member forging another member's deposit**: Member A creates `/deposits/{id}` with `memberId: "memberB"`.
7. **Member editing another member's meal or off-range**: Member A updates `/meals/2026-12-04_memberB` or `/mealOffRanges/{memberB_range}`.
8. **Shadow/Ghost field injection**: Member A sends `{ ...validBazar, isApproved: true }` (`hasOnly` check rejects).
9. **Member tampering with adjustments**: Member tries `addDoc(/adjustments, { amountPaisa: 100000, ... })`.
10. **Member closing/reopening month**: Member tries `setDoc(/monthlyAccounts/2026-12, { status: "closed" })`.
11. **PII scraping across users**: Member A tries `getDoc(/users/memberB/private/contact)`.
12. **Audit log tampering/deletion**: Manager or Member tries `updateDoc(/auditLogs/{id}, ...)` or `deleteDoc(/auditLogs/{id})`.
