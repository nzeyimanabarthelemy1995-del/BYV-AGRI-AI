# BYV AGRI AI — API

## SDK Access (pre-initialized client)
```js
import { base44 } from '@/api/base44Client';
base44.entities.<Entity>.list(sort?, limit?)
base44.entities.<Entity>.filter(query, sort?, limit?)
base44.entities.<Entity>.get(id)
base44.entities.<Entity>.create(data)      // always include organization_id
base44.entities.<Entity>.update(id, data)
base44.entities.<Entity>.delete(id)
```
All reads/writes are org-scoped by RLS automatically; no endpoint returns another organization's data.

## Auth SDK
```js
base44.auth.me()              // returns user incl. data.organization_id, data.org_role
base44.auth.updateMe({ organization_id, organization_name, org_role })  // set active org
base44.auth.isAuthenticated()
base44.auth.logout(redirectUrl?)
base44.users.inviteUser(email, role)        // platform-level invite (role: admin/user)
```

## Org helpers (`src/lib/org.js`)
- `createOrganization({ name, country, currency })` — creates org, sets user as org_admin, creates membership.
- `getActiveOrgId(user)`, `hasActiveOrg(user)`, `withOrg(user, payload)`.

## RBAC (`src/lib/permissions.js`)
- `can(user, permission)` — least-privilege UI gating (13 roles × permissions matrix).
- `roleLabel(value)`.

## Entities exposed
Organization, OrganizationMember, Farm, Field, Crop, Livestock, Task, HealthRecord, FeedType, FeedRecord, InventoryItem, InventoryTransaction.

## Integrations available (not yet wired)
InvokeLLM, UploadPrivateFile/PublicFile, SendEmail, GenerateImage/Video/Speech. Reserved for Phase 3+ (Finance, AI, etc.).