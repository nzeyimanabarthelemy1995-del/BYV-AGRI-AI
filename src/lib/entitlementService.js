// Entitlement service (Phase 3.4).
//
// An Entitlement unlocks a CommerceProduct for a user. Entitlements come from
// three sources:
//   purchase     → created after a verified payment (backend-only, RLS-locked).
//   subscription → derived from an active subscription (evaluated at access
//                  time; no separate Entitlement record is created).
//   admin_grant  → created by an administrator.
//
// Entitlement create/update/delete is admin-only by RLS, so a user can never
// grant themselves access. This service exposes read helpers + an admin grant
// helper. The purchase→entitlement path is backend-only (see
// transactionService.recordSuccessfulTransaction + commerceService.fulfillOrder).

import { base44 } from "@/api/base44Client";
import { logAudit } from "@/lib/audit";

export async function listMyEntitlements(user, { limit = 200 } = {}) {
  if (!user?.id) return [];
  try {
    const res = await base44.entities.Entitlement.filter(
      { user_id: user.id },
      { sort: "-created_date", limit }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function listEntitlementsForProduct(user, productId) {
  if (!user?.id || !productId) return [];
  try {
    const res = await base44.entities.Entitlement.filter(
      { user_id: user.id, product_id: productId },
      { sort: "-created_date", limit: 50 }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

// Admin-only explicit grant. Authors do NOT receive financial permissions.
export async function adminGrantEntitlement(adminUser, { user_id, product_id, expires_at = "", source_reference = "" }) {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may grant entitlements.");
  const now = new Date().toISOString();
  const ent = await base44.entities.Entitlement.create({
    user_id,
    product_id,
    source: "admin_grant",
    status: "active",
    starts_at: now,
    expires_at: expires_at || "",
    source_reference,
  });
  await logAudit({
    user: adminUser,
    action: "entitlement.create",
    resource: "Entitlement",
    resource_id: ent.id,
    meta: { user_id, product_id, source: "admin_grant" },
  });
  return ent;
}

export async function revokeEntitlement(adminUser, entitlementId, reason = "") {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may revoke entitlements.");
  const ent = await base44.entities.Entitlement.update(entitlementId, {
    status: "revoked",
  });
  await logAudit({
    user: adminUser,
    action: "entitlement.revoke",
    resource: "Entitlement",
    resource_id: entitlementId,
    meta: { reason },
  });
  return ent;
}

// Evaluate expiry for a single entitlement (does not write — the backend owns
// status transitions). Returns { active, expired }.
export function evaluateEntitlement(ent) {
  if (!ent) return { active: false, expired: false };
  if (ent.status === "revoked") return { active: false, expired: false };
  if (ent.expires_at) {
    const expired = new Date(ent.expires_at).getTime() < Date.now();
    if (expired) return { active: false, expired: true };
  }
  return { active: ent.status === "active", expired: false };
}