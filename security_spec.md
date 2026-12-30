# NEXWAVE Firestore Security Specification

## Data Invariants
1. **Default Deny**: No read or write succeeds unless explicitly matched by a verified rule.
2. **Tenant Isolation (Master Gate)**: All network infrastructure, client, customer, billing, voucher, alert, notification, audit, and telemetry collections reside inside `/workspaces/{workspaceId}/...` where `workspaceId == request.auth.uid` (or the verified bootstrap super admin `saqibsb13b@gmail.com`).
3. **Immutable Ownership & Audit Logs**: `ownerId` cannot be changed on updates; `auditLogs` are append-only (no client update or delete).
4. **Role Escalation Guard**: On `/users/{userId}` creation, only the verified bootstrap super admin email may set `role == 'SUPER_ADMIN'`; all other users start with `role == 'OPERATOR'`, and `role` cannot be self-elevated on update.
5. **Email Verification**: Every authenticated write requires `request.auth.token.email_verified == true`.
6. **Path Hardening**: Single-document operations validate IDs with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars).

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/workspaces/userA/customers/c1` → `PERMISSION_DENIED`.
2. Cross-tenant read `/workspaces/userA/routers/r1` by `userB` → `PERMISSION_DENIED`.
3. Self-role escalation `update /users/userB { role: 'SUPER_ADMIN' }` → `PERMISSION_DENIED`.
4. Spoofed `email_verified: false` claiming admin email → `PERMISSION_DENIED`.
5. Shadow field injection on `/workspaces/userA/networks/n1 { __proto__: {}, extraAdminFlag: true }` → `PERMISSION_DENIED`.
6. Cross-tenant `ownerId` spoofing on `create /workspaces/userA/sites/s1 { ownerId: 'userB' }` → `PERMISSION_DENIED`.
7. Mutation of `auditLogs` (`update` or `delete`) → `PERMISSION_DENIED`.
8. Oversized ID injection (200-char doc ID) → `PERMISSION_DENIED`.
9. Oversized string field (20KB `name` on Router) → `PERMISSION_DENIED`.
10. Invalid enum value (`status: 'hacked'` on Client) → `PERMISSION_DENIED`.
11. Unscoped list query on `/users` by non-admin → `PERMISSION_DENIED`.
12. Delete of `/workspaces/userA/payments/p1` by unverified user → `PERMISSION_DENIED`.
