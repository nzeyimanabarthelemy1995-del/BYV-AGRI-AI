# BYV AGRI AI — SECURITY

## Authentication
- Platform-managed: email/password, Google OAuth, OTP verification, password reset.
- All four auth routes registered and gated by `ProtectedRoute`.
- No credentials or secrets in frontend code.

## Authorization (RBAC)
- Roles: `admin` (elevated), `user` (default). Managed by platform User entity.
- Granular permission model (farm.read, animal.create, etc.) is architecturally prepared but not yet enforced beyond role + ownership.

## Tenant Isolation
- **Enforced at data layer via RLS** — not frontend hiding.
- Current rule: each user sees only records they created; admins see all.
- Planned: organization-membership-based isolation once membership entity exists.

## Rules Enforced
- ✅ No secrets in frontend
- ✅ RLS on every entity (read + write)
- ✅ Auth gate on all app routes
- ✅ No fake features / no fake AI / no fake payments

## Planned
- MFA, Enterprise SSO
- ABAC (attribute-based) permissions
- Audit log entity
- Rate limiting (platform-level)