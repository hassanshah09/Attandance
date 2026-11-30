# MarkIt Firestore Security Specification

## 1. Data Invariants
1. Default-deny catch-all at `/databases/{database}/documents/{document=**}`.
2. All document ID path variables (`userId`, `classId`, `dateKey`, `leaveId`, `auditId`, `notifId`, `teacherId`, `studentId`) are validated with `isValidId()` (`^[a-zA-Z0-9_-]+$`, max length 128) on single-document operations (`get`, `create`, `update`, `delete`), never on `list`.
3. `attendance_days/{dateKey}/records/{classId}` and its child `/students/{studentId}` enforce the Master Gate using `exists(/databases/$(database)/documents/attendance_days/$(dateKey))` or `get()` to verify valid parent day/class linkage.
4. PII (`guardianName`, `guardianContact`) is isolated in `/directory/{userId}/private/{docId}`, readable and writable strictly by `isOwner(existing().ownerUid)` or `isAdmin()`.
5. Every `create` enforces `keys().hasAll(...) && keys().hasOnly(...)` matching `firebase-blueprint.json`; every `update` validates `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`.
6. Every timestamp write validates `== request.time` (server timestamp).
7. Every `allow list` validates `resource.data` directly without `get()`/`exists()` inside `list`.
8. Admin access recognizes verified email `65912@students.riphah.edu.pk` (`email_verified == true`) or `/admins/$(request.auth.uid)`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/directory/Std0001`.
2. Unverified email spoofing (`email_verified: false` with admin email) writing to `/classes/cls-nur`.
3. Shadow field injection (`isVerified: true`) on `/leave_requests/LR-101`.
4. Oversized ID poisoning (`1500`-char string) as `{classId}`.
5. Self-privilege escalation (`role: "admin"` inside `/directory/Std0001`).
6. Non-owner reading `/directory/Std0001/private/contact` PII.
7. Non-admin modifying `teacherId` or `gradeLabel` on `/classes/cls-nur`.
8. Student approving their own `/leave_requests/LR-101` (`status: "Approved"`).
9. Invalid `status: "Hacked"` outside `["P", "A", "L"]` on daily student attendance.
10. Unbounded array (`assignedSectionCodes` with 50 items) on `/teacher_allocations/teacher014`.
11. Client-spoofed `updatedAt` timestamp not equal to `request.time`.
12. Blanket `list` scraping of `/directory/{userId}/private` by a non-owner non-admin.
