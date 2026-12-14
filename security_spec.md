# WorkTrack Pro Security Specification

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read/created/updated by `request.auth.uid == userId` with verified email, and `uid`/`createdAt` are immutable.
2. A workspace at `/workspaces/{workspaceId}` can only be accessed by its `ownerUid` (which must match `request.auth.uid` on create and remain immutable) or a bootstrapped admin.
3. Every subcollection document (`employees`, `attendance`, `leaves`, `targets`, `payroll`, `announcements`) under `/workspaces/{workspaceId}` MUST carry `ownerUid == request.auth.uid` matching the parent workspace's `ownerUid`, verified via `get(/databases/$(database)/documents/workspaces/$(workspaceId))`.
4. All ID path variables (`userId`, `workspaceId`, `employeeId`, `attendanceId`, `leaveId`, `targetId`, `payrollId`, `announcementId`, `requestId`) must pass `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, <= 128 chars).
5. All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`, and `createdAt` and `ownerUid` are immutable on updates.
6. Payment requests at `/paymentRequests/{requestId}` can only be created with `status == 'pending'`, `uid == request.auth.uid`, valid plan/UTR, and cannot be modified by clients.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read on `/workspaces/ws1/employees` -> PERMISSION_DENIED.
2. Unverified email (`email_verified == false`) attempting to create `/workspaces/uid1` -> PERMISSION_DENIED.
3. Cross-tenant read/list on `/workspaces/otherUid/employees` -> PERMISSION_DENIED.
4. Path ID poisoning with 1500-char ID `/workspaces/ws1/employees/aaaa...` -> PERMISSION_DENIED.
5. Shadow field injection (`isAdmin: true`) on `/users/{uid}` -> PERMISSION_DENIED.
6. Timestamp spoofing (`createdAt` set to past date instead of `request.time`) -> PERMISSION_DENIED.
7. Immutability bypass changing `ownerUid` on employee update -> PERMISSION_DENIED.
8. Negative salary poisoning (`salary: -50000`) -> PERMISSION_DENIED.
9. Oversized string (`title` > 140 chars) in work target -> PERMISSION_DENIED.
10. Blank `allow list` without `resource.data.ownerUid == request.auth.uid` -> blocked by rule.
11. Client attempting to create `/paymentRequests/req1` with `status: 'approved'` -> PERMISSION_DENIED.
12. Client attempting to update/delete `/paymentRequests/req1` -> PERMISSION_DENIED.
