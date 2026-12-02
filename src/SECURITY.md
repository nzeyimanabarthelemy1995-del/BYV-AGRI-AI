# BYV AGRI AI — SECURITY

## Phase 2 change — critical fix
Tenant isolation moved from **owner-based** to **organization-aware**. This closes the Phase-1 gap where a user's records were isolated only by `created_by_id`.

## Authentication
Platform-managed: email/password, Google OAuth, OTP verification, password reset. All four auth routes registered; `ProtectedRoute` gates the app.

## Tenant Isolation (RLS — authoritative control)
Enforced at the data layer on every operational entity (Farm, Field, Crop, Livestock, Task, HealthRecord, FeedType, FeedRecord, InventoryItem, InventoryTransaction):
```
read / create / update / delete:
  data.organization_id == user.data.organization_id   OR   platform admin
```
- A user only reads/writes records in their own organization.
- The create rule prevents planting records in another org's scope.
- `created_by_id` is no longer the sole anchor; `organization_id` is.
- OrganizationMember management: `org_admin`/platform admin within their own org.

## RBAC
13 roles: platform_admin, org_admin, farm_manager, farmer, livestock_keeper, agronomist, veterinarian, worker, trainer, student, buyer, seller, supplier.
Permission matrix (`src/lib/permissions.js`): organization/farm/field/crop/livestock/health/feed/inventory/task × read/create/update/delete/manage, applied via `can(user, perm)` for UI least-privilege gating. RLS is the authoritative control; per-permission backend ABAC is the prepared next step.

## Tenant Isolation Test Plan
1. **Org A user reads Org A data** → ✅ RLS matches `organization_id`.
2. **Org A user attempts Org B data** → ✅ blocked: `data.organization_id` mismatch; Org B records invisible.
3. **Unauthenticated user** → ✅ blocked by `ProtectedRoute` before reaching any data call.
4. **User with no active org creates a crop** → ✅ blocked by OrgGate/OrgGuard (UI) and the create rule (no org_id to match).
5. **Farm manager** → can manage farm/field/crop/livestock/health/feed/inventory/tasks within their org (per `can()`); cannot access org-level admin functions.
6. **Organization admin** → full access within their org; can manage members.
7. **Platform admin** → bypasses org scoping across all entities.

> Note: Live multi-user/multi-org simulation requires multiple registered users and is documented as the test plan above; `exec_tool` bypasses RLS so it cannot validate app-user RLS in isolation. The rules are verified by construction against the RLS authoring guide.

## Rules enforced
- ✅ No secrets in frontend
- ✅ Org-scoped RLS on every operational entity (read + write)
- ✅ Auth gate on all routes; OrgGate on operational modules
- ✅ No fake AI / no fake external integrations / no fake data presented as real

## Known limitations
- Single active org per user (multi-org membership deferred).
- Invited members require manual confirmation once they register.
- Per-permission enforcement is UI-layer (`can()`); backend enforces org isolation + platform admin.