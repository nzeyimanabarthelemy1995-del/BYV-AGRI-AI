// Commerce service (Phase 3.4) — products, orders and the checkout flow.
//
// Flow:
//   Book → CommerceProduct → beginCheckout → Order (pending) + PaymentIntent
//   → payment provider (none connected) → verified callback (backend-only)
//   → PaymentTransaction succeeded → fulfillOrder → Entitlement + BookAccess
//
// beginCheckout is the ONLY client-callable step that creates money-related
// records: it creates an Order in "pending" and a PaymentIntent. It NEVER
// marks anything paid and NEVER creates an entitlement or a BookAccess grant.
// fulfillOrder is exported for the backend provider-callback function to call
// under asServiceRole — RLS blocks a normal user from fulfilling their own
// order (Order/Entitlement/BookAccess writes are admin-only).

import { base44 } from "@/api/base44Client";
import { logAudit } from "@/lib/audit";
import { createPaymentIntent, isProviderConfigured } from "@/lib/paymentService";
import { recordSuccessfulTransaction } from "@/lib/transactionService";
import { PAYMENT_PROVIDER_NOT_CONFIGURED } from "@/lib/commerceConstants";

// --- Products ----------------------------------------------------------------
export async function getProduct(id) {
  return base44.entities.CommerceProduct.get(id);
}

export async function getProductForBook(bookId) {
  if (!bookId) return null;
  try {
    const res = await base44.entities.CommerceProduct.filter(
      { product_type: "book", reference_id: bookId, status: "active" },
      { limit: 5 }
    );
    return (res?.items || [])[0] || null;
  } catch {
    return null;
  }
}

export async function listActiveProducts({ product_type, limit = 100 } = {}) {
  const q = { status: "active" };
  if (product_type) q.product_type = product_type;
  try {
    const res = await base44.entities.CommerceProduct.filter(q, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

// Admin-only: create or update a product for a book. Authors do NOT get this.
export async function createProduct(adminUser, payload) {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may create commerce products.");
  const data = await base44.entities.CommerceProduct.create({
    product_type: payload.product_type || "book",
    reference_id: payload.reference_id || "",
    name: payload.name || "",
    description: payload.description || "",
    price: payload.price ?? 0,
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

// --- Orders ------------------------------------------------------------------
export async function getOrder(id) {
  return base44.entities.Order.get(id);
}

export async function listMyOrders(user, { limit = 100 } = {}) {
  if (!user?.id) return [];
  try {
    const res = await base44.entities.Order.filter(
      { user_id: user.id },
      { sort: "-created_date", limit }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function listOrderItems(user, orderId) {
  if (!user?.id || !orderId) return [];
  try {
    const res = await base44.entities.OrderItem.filter(
      { user_id: user.id, order_id: orderId },
      { sort: "created_date", limit: 100 }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

// --- Checkout ----------------------------------------------------------------
// beginCheckout: creates a pending Order + OrderItem + PaymentIntent. Without
// a payment provider, the intent stays "pending" and the function returns
// { providerStatus: PAYMENT_PROVIDER_NOT_CONFIGURED }. The order remains
// "pending". No entitlement, no BookAccess, no success state.
export async function beginCheckout({ user, product, quantity = 1 }) {
  if (!user?.id) throw new Error("You must be signed in to checkout.");
  if (!product?.id) throw new Error("Missing product.");
  if (product.status !== "active") throw new Error("This product is not available for purchase.");

  const unit = Number(product.price) || 0;
  const subtotal = unit * (quantity || 1);
  const currency = product.currency || "USD";

  const order = await base44.entities.Order.create({
    user_id: user.id,
    status: "pending",
    subtotal,
    total: subtotal,
    currency,
    payment_transaction_id: "",
  });
  await logAudit({ user, action: "order.create", resource: "Order", resource_id: order.id, meta: { product_id: product.id, total: subtotal, currency } });

  await base44.entities.OrderItem.create({
    order_id: order.id,
    user_id: user.id,
    product_id: product.id,
    reference_type: product.product_type,
    reference_id: product.reference_id,
    quantity,
    unit_price: unit,
    currency,
  });

  const { intent, status: providerStatus } = await createPaymentIntent({
    user,
    order,
    amount: subtotal,
    currency,
  });

  return { order, intent, providerStatus };
}

// Cancel a still-pending order (user may cancel an unpaid order).
export async function cancelOrder(user, order) {
  if (!order?.id) throw new Error("No order to cancel.");
  if (order.user_id !== user?.id && user?.role !== "admin") throw new Error("Not allowed.");
  if (order.status !== "pending") throw new Error("Only pending orders can be cancelled.");
  const data = await base44.entities.Order.update(order.id, { status: "cancelled" });
  await logAudit({ user, action: "order.cancel", resource: "Order", resource_id: order.id });
  return data;
}

// --- Fulfillment (backend-only) ----------------------------------------------
// Called by the provider-callback backend function AFTER it verified the
// payment with the provider. Must run under asServiceRole so the admin-only
// RLS on PaymentTransaction / Entitlement / BookAccess lets the writes through.
// It: records the succeeded transaction, marks the order paid, creates the
// Entitlement (purchase) and the BookAccess "purchased" grant for a book.
export async function fulfillOrder({ user, order, intent, providerTransactionId, amount, currency }) {
  const tx = await recordSuccessfulTransaction({
    user, order, intent, providerTransactionId, amount, currency,
  });

  await base44.entities.Order.update(order.id, {
    status: "paid",
    payment_transaction_id: tx.id,
    paid_at: new Date().toISOString(),
  });

  // Resolve the product to create an entitlement + BookAccess grant.
  const items = await base44.entities.OrderItem.filter({ order_id: order.id }, { limit: 50 });
  for (const item of items?.items || []) {
    const product = await base44.entities.CommerceProduct.get(item.product_id).catch(() => null);
    if (!product) continue;

    await base44.entities.Entitlement.create({
      user_id: order.user_id,
      product_id: product.id,
      source: "purchase",
      status: "active",
      starts_at: new Date().toISOString(),
      expires_at: "",
      source_reference: order.id,
    });
    await logAudit({ user, action: "entitlement.create", resource: "Entitlement", resource_id: item.product_id, meta: { order_id: order.id, source: "purchase" } });

    if (product.product_type === "book" && product.reference_id) {
      await base44.entities.BookAccess.create({
        user_id: order.user_id,
        book_id: product.reference_id,
        access_type: "purchased",
        status: "active",
        granted_at: new Date().toISOString(),
        expires_at: "",
      }).catch(() => {});
      await logAudit({ user, action: "book.purchase", resource: "Book", resource_id: product.reference_id, meta: { order_id: order.id } });
    }
  }
  return tx;
}

export { isProviderConfigured, PAYMENT_PROVIDER_NOT_CONFIGURED };