// Commerce admin service (Phase 3.4 — INCREMENT A).
//
// Admin-level read helpers + product administration for the commerce module.
// All list helpers return page.items (server-filtered). RLS already restricts
// Order / PaymentIntent / PaymentTransaction / Entitlement reads to the owner
// OR a platform admin, so a non-admin calling these simply sees no rows — no
// client-side authorization is relied upon for isolation. Product / Entitlement
// create/update/delete are admin-only by RLS, so the admin check here is a UX
// guard, not a security boundary.

import { base44 } from "@/api/base44Client";
import { logAudit } from "@/lib/audit";

// --- Products (admin) --------------------------------------------------------
export async function listAllProducts({ product_type, status, limit = 200 } = {}) {
  const q = {};
  if (product_type) q.product_type = product_type;
  if (status) q.status = status;
  try {
    const res = await base44.entities.CommerceProduct.filter(q, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function createProduct(adminUser, payload) {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may create commerce products.");
  const data = await base44.entities.CommerceProduct.create({
    product_type: payload.product_type || "book",
    reference_id: payload.reference_id || "",
    name: payload.name || "",
    description: payload.description || "",
    price: Number(payload.price) || 0,
    currency: payload.currency || "USD",
    status: payload.status || "draft",
    organization_id: payload.organization_id || "",
  });
  await logAudit({ user: adminUser, action: "commerce.product.create", resource: "CommerceProduct", resource_id: data.id });
  return data;
}

export async function updateProduct(adminUser, id, payload) {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may update commerce products.");
  const data = await base44.entities.CommerceProduct.update(id, payload);
  await logAudit({ user: adminUser, action: "commerce.product.update", resource: "CommerceProduct", resource_id: id });
  return data;
}

// --- Orders (admin: all orders) ----------------------------------------------
export async function listAllOrders({ status, limit = 200 } = {}) {
  const q = {};
  if (status) q.status = status;
  try {
    const res = await base44.entities.Order.filter(q, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function getOrder(id) {
  return base44.entities.Order.get(id);
}

export async function listOrderItemsForOrder(orderId) {
  if (!orderId) return [];
  try {
    const res = await base44.entities.OrderItem.filter({ order_id: orderId }, { sort: "created_date", limit: 100 });
    return res?.items || [];
  } catch {
    return [];
  }
}

// --- Payment intents / transactions (admin ledger) ---------------------------
export async function listAllPaymentIntents({ status, limit = 200 } = {}) {
  const q = {};
  if (status) q.status = status;
  try {
    const res = await base44.entities.PaymentIntent.filter(q, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function listAllTransactions({ status, limit = 200 } = {}) {
  const q = {};
  if (status) q.status = status;
  try {
    const res = await base44.entities.PaymentTransaction.filter(q, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

// --- Entitlements (admin) ----------------------------------------------------
export async function listAllEntitlements({ status, limit = 200 } = {}) {
  const q = {};
  if (status) q.status = status;
  try {
    const res = await base44.entities.Entitlement.filter(q, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

// --- Revenue (server-side aggregate — never computed in JS) ------------------
// Sums succeeded transaction amounts grouped by currency. Pending / failed /
// refunded are excluded so the dashboard never shows fabricated revenue.
export async function revenueTotals() {
  try {
    const res = await base44.entities.PaymentTransaction.aggregate({
      query: { status: "succeeded" },
      groupBy: "currency",
      sum: "amount",
      sort: "-sum_amount",
    });
    return res?.rows || [];
  } catch {
    return [];
  }
}

export async function orderCountByStatus() {
  try {
    const res = await base44.entities.Order.aggregate({
      groupBy: "status",
    });
    return res?.rows || [];
  } catch {
    return [];
  }
}