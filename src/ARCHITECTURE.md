# BYV AGRI AI — ARCHITECTURE

## Stack
React 18 + Vite + Tailwind CSS + shadcn/ui · Base44 backend (entities, auth, integrations, hosting) · Base44 entities (document store with RLS).

## Tenant Isolation (org-aware)
```
User (data.organization_id, data.org_role)
  └── Organization (tenant root)
       ├── Members (OrganizationMember: role, status)
       ├── Farms ── Fields ── Crops
       │           └── Livestock (individual | group)
       │                ├── HealthRecords
       │                └── FeedRecords
       ├── InventoryItems ── InventoryTransactions
       └── Tasks (links to crop/livestock/health/feed/inventory)
```
- Every operational record carries `organization_id`.
- RLS: `data.organization_id == user.data.organization_id` (or platform admin) on read/create/update/delete.
- OrganizationMember management: `org_admin`/platform admin within their org.

## Module Map
```
src/
  App.jsx                  # Router: auth + ProtectedRoute → AppLayout; OrgGuard wraps operational routes
  lib/
    navigation.js         # nav config (+ Organization)
    permissions.js         # RBAC roles + permission matrix + can()
    org.js                # createOrganization, active-org helpers, withOrg()
    constants.js          # shared enums (species, stages, categories, units)
  hooks/
    useFarms.js           # active-org farms loader (RLS-scoped)
  components/
    shared/               # PageHeader, EmptyState, ConfirmDialog, SearchFilterBar,
                           FormField, FormSelect, OrgGate, OrgGuard
    AppLayout.jsx         # command shell (rail + top bar + mobile bar)
    dashboard/            # bento dashboard sections
    crops/ livestock/ health/ feed/ inventory/ tasks/  # module forms
  pages/
    Home, MyFarm, Organization, Crops, CropDetail,
    Livestock, LivestockDetail, Health, Feed, Inventory, Tasks
base44/entities/          # Organization, OrganizationMember, Farm, Field, Crop,
                           Livestock, Task, HealthRecord, FeedType, FeedRecord,
                           InventoryItem, InventoryTransaction
```

## Design System
Dark slate console · emerald primary · amber warning · rose critical · Plus Jakarta Sans + Inter. Org-scoped, mobile-first.

## Extensibility
- New module: add entity (org-scoped RLS) → page → route under OrgGuard → nav item in `navigation.js`.
- Species/categories are free strings + suggested lists (extensible data structures).
- Livestock supports both individual animals and groups/herds/flocks (`is_group`, `count`).
- Inventory movements are an append-only audit trail; item `quantity` is the derived running balance.