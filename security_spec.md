# Security Specification — PhoneFix Care

## 1. Data Invariants
1. **PII Isolation (Split Collection)**: Customer phone numbers, emails, home addresses, and full names live ONLY in `/repair_tickets/{jobId}` (owner + admin only). `/ticket_tracking/{jobId}` contains strictly non-PII status metadata and allows exact-ID `get` only (`allow list: if false`).
2. **Atomic Mirror Sync**: Creating or updating `/repair_tickets/{jobId}` MUST atomically create/update `/ticket_tracking/{jobId}` in the same `writeBatch` (`existsAfter` / `getAfter` invariants).
3. **Identity Integrity**: On creation of `/repair_tickets/{jobId}`, `ownerUid` MUST equal `request.auth.uid`. Non-admin users can only create bookings starting in `status: 'booked'`, `paymentStatus: 'unpaid'`, `finalCost: 0`.
4. **Tiered Identity Logic**:
   - **Customer (Owner)**: May cancel their own ticket ONLY while `status == 'booked'`, updating only `['status', 'statusNote', 'updatedAt']` and syncing `ticket_tracking`.
   - **Shop Admin (`amitkumaramit.kumar1793@gmail.com` with `email_verified == true` or doc in `/admins/{uid}`)**: Full ticket lifecycle management, manual walk-in creation, cost/payment updates, and deletion.
5. **Terminal State Locking**: Once a ticket reaches `delivered` or `cancelled`, non-admins cannot mutate it.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update; `createdAt`, `jobId`, and `ownerUid` are immutable after creation.

## 2. The Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Create**: Create `repair_tickets/PF-1111` with extra `isAdmin: true`. -> DENIED (`hasOnly`).
2. **Shadow Field Injection on Update**: Update `repair_tickets/PF-1111` adding `discountApplied: 999`. -> DENIED (`affectedKeys().hasOnly`).
3. **Identity Spoofing**: Create `repair_tickets/PF-1112` with `ownerUid: "victim_uid"`. -> DENIED (`ownerUid == request.auth.uid`).
4. **Unverified Admin Email Spoof**: Request `list` on `repair_tickets` with `email: "amitkumaramit.kumar1793@gmail.com"` and `email_verified: false`. -> DENIED.
5. **Blanket List Attack on Public Tracking**: Execute `list` query on `ticket_tracking`. -> DENIED (`allow list: if false`).
6. **Cross-Customer PII Read**: Authenticated User B reads `repair_tickets/PF-1111` owned by User A. -> DENIED.
7. **Orphaned Tracking Write**: Create `repair_tickets/PF-1113` without matching `ticket_tracking/PF-1113` in batch. -> DENIED (`existsAfter`).
8. **Customer Price Tampering**: Customer creates ticket with `finalCost: 1` or updates `estimatedCost: 0`. -> DENIED.
9. **Customer Status Skip**: Customer creates ticket with `status: 'ready'` or updates `'booked'` -> `'delivered'`. -> DENIED.
10. **Terminal State Mutation**: Customer tries to update a `'cancelled'` or `'delivered'` ticket. -> DENIED.
11. **Path ID Poisoning**: Request `create` on `repair_tickets/invalid id with spaces and $$$`. -> DENIED (`isValidId` + `jobId == docId`).
12. **Oversized String / Resource Exhaustion**: Create ticket with 5000-char `issueDetails` or invalid `phone` format. -> DENIED (`size()` + `matches()`).
