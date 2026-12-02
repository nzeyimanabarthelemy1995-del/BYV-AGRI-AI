import { base44 } from "@/api/base44Client";

// Organization-aware tenant helpers.
// The active organization is stored on the user record (data.organization_id,
// data.organization_name, data.org_role) and enforced at the data layer via RLS.

export const getActiveOrgId = (user) => user?.data?.organization_id || null;
export const getActiveOrgName = (user) => user?.data?.organization_name || null;
export const getOrgRole = (user) => user?.data?.org_role || null;
export const hasActiveOrg = (user) => !!getActiveOrgId(user);

// Create a new organization and make the current user its org_admin.
// Order matters: create org → set user's active org/role → create membership.
export async function createOrganization({
  name, country, country_code, admin_level_1, admin_level_2, admin_level_3,
  locality, language, timezone, currency, organization_type, primary_contact, description, status,
}) {
  const org = await base44.entities.Organization.create({
    name: name.trim(),
    organization_type: organization_type || "farm_cooperative",
    country: country || "",
    country_code: country_code || "",
    admin_level_1: admin_level_1 || "",
    admin_level_2: admin_level_2 || "",
    admin_level_3: admin_level_3 || "",
    locality: locality || "",
    language: language || "",
    timezone: timezone || "",
    currency: currency || "USD",
    primary_contact: primary_contact || "",
    description: description || "",
    status: status || "active",
  });

  // Persist active org + role on the user so RLS scoping applies immediately.
  await base44.auth.updateMe({
    organization_id: org.id,
    organization_name: org.name,
    org_role: "org_admin",
  });

  const me = await base44.auth.me();
  await base44.entities.OrganizationMember.create({
    organization_id: org.id,
    organization_name: org.name,
    user_id: me.id,
    user_email: me.email,
    user_name: me.full_name || "",
    role: "org_admin",
    status: "active",
  });

  return org;
}

// Attach organization_id (and any shared defaults) to a record payload.
export const withOrg = (user, payload) => ({
  organization_id: getActiveOrgId(user),
  ...payload,
});