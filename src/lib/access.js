import { base44 } from "@/api/base44Client";

// BYV AGRI AI — Access-level architecture.
//
// LEVEL 1 PLATFORM      — Base44 platform admin (user.role === "admin").
//                         Bypasses organization RLS; sees authorized aggregate
//                         information across all organizations.
// LEVEL 2 ORGANIZATION  — User scoped to data.organization_id (RLS-enforced).
// LEVEL 3 FARM          — Scoped to a selected farm within the org (future).
// LEVEL 4 OPERATIONAL   — A single record action.
//
// Frontend checks here are for UX routing only. The data layer (RLS) remains
// the authoritative authorization control — never trust the frontend alone.

export const isPlatformAdmin = (user) => user?.role === "admin";

export const ACCESS_LEVELS = [
  { value: "platform", label: "Platform View", hint: "All authorized organizations" },
  { value: "organization", label: "Organization View", hint: "Selected organization" },
  { value: "farm", label: "Farm View", hint: "Selected farm" },
];

// Resolve the current active scope from the user record.
export const getActiveScope = (user) => {
  if (!user) return "none";
  if (user.data?.organization_id) return "organization";
  if (isPlatformAdmin(user)) return "platform";
  return "none";
};

export const scopeLabel = (scope) =>
  ACCESS_LEVELS.find((s) => s.value === scope)?.label || "No scope";

// Executive Command Center is available to platform admins and organization
// administrators (org-scoped). Org-scoped executives see only their org's data
// because RLS still enforces organization_id — they do NOT get cross-org data.
export const canAccessExecutive = (user) =>
  isPlatformAdmin(user) ||
  ["platform_admin", "org_admin"].includes(user?.data?.org_role);

// Persist the active organization on the user record so RLS scoping changes.
// Passing null/undefined clears the active org (Platform View for admins).
export async function setActiveOrganization(user, org) {
  if (!org) {
    await base44.auth.updateMe({ organization_id: "", organization_name: "" });
    return;
  }
  await base44.auth.updateMe({
    organization_id: org.id,
    organization_name: org.name,
    org_role: user?.data?.org_role || "org_admin",
  });
}

// Organizations the current user is authorized to see. Platform admins see all
// (RLS bypass on Organization reads). Org users see their active org only.
export async function listAccessibleOrganizations(user) {
  if (isPlatformAdmin(user)) {
    try {
      return await base44.entities.Organization.list("-created_date", 200);
    } catch {
      return [];
    }
  }
  const id = user?.data?.organization_id;
  if (!id) return [];
  try {
    const o = await base44.entities.Organization.get(id);
    return o ? [o] : [];
  } catch {
    return [];
  }
}