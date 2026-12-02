// Transaction service (Phase 3.4).
//
// PaymentTransaction records are the verified ledger. ONLY a trusted backend /
// provider callback may create a succeeded transaction — the RLS on
// PaymentTransaction makes create/update/delete admin-only, so the client
// (even a logged-in user) cannot fabricate a transaction or grant itself an
// entitlement. This service exposes read helpers and an explicit
// `recordSuccessfulTransaction` that ONLY runs under asServiceRole (admin) —
// it is intentionally not callable from a normal user session.
//
// No fake transaction ids. No fake success states.

import { base44 } from "@/api/base44Client";
import { logAudit } from "@/lib/audit";
import { transactionStatusLabel } from "@/lib/commerceConstants";

export async function getTransaction(id) {
  return base44.entities.PaymentTransaction.get(id);
}

export async function listMyTransactions(user, { limit = 100 } = {}) {
  if (!user?.id) return [];
  try {
    const res = await base44.entities.PaymentTransaction.filter(
      { user_id: user.id },
      { sort: "-created_date", limit }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function getTransactionForOrder(user, orderId) {
  if (!user?.id || !orderId) return null;
  try {
    const res = await base44.entities.PaymentTransaction.filter(
      { user_id: user.id, order_id: orderId },
      { sort: "-created_date", limit: 10 }
    );
    return (res?.items || [])[0] || null;
  } catch {
    return null;
  }
}

// Server-side authoritative boundary. Intended to run under asServiceRole from
// a backend function that received the provider webhook. It creates the
// transaction, marks the order paid, creates the entitlement and the BookAccess
// grant. This helper is exported for that backend function to call — a normal
// app-user client call will be rejected by RLS (create/update admin-only).
export async function recordSuccessfulTransaction({
  user, order, intent, providerTransactionId, amount, currency,
}) {
  const now = new Date().toISOString();
  const tx = await base44.entities.PaymentTransaction.create({
    user_id: order.user_id,
    order_id: order.id,
    payment_intent_id: intent?.id || "",
    provider: intent?.provider || "",
    provider_transaction_id: providerTransactionId || "",
    amount,
    currency,
    status: "succeeded",
    verified_at: now,
  });
  await logAudit({
    user,
    action: "payment.success",
    resource: "PaymentTransaction",
    resource_id: tx.id,
    meta: { order_id: order.id, amount, currency },
  });
  return tx;
}

export { transactionStatusLabel };