// Payment provider abstraction (Phase 3.4).
//
// This is a provider-NEUTRAL adapter. The frontend never holds API keys and
// never invents provider references. Real payment confirmation must come from
// a trusted backend / provider webhook (a Builder+ backend function) which is
// the only code allowed to mark a PaymentTransaction "succeeded" and create an
// Entitlement — RLS blocks the client from doing so.
//
// Until a provider is wired (none is), every intent returns
// PAYMENT_PROVIDER_NOT_CONFIGURED and orders stay "pending". Nothing is ever
// marked paid.

import { base44 } from "@/api/base44Client";
import { logAudit } from "@/lib/audit";
import { PAYMENT_PROVIDER_NOT_CONFIGURED } from "@/lib/commerceConstants";

// The configured provider name. "" means none. A real provider is registered
// by a backend function (Builder+) — the frontend never reads secrets.
let configuredProvider = "";

export function setConfiguredProvider(name) {
  configuredProvider = name || "";
}

export function getConfiguredProvider() {
  return configuredProvider;
}

export function isProviderConfigured() {
  return !!configuredProvider;
}

export { PAYMENT_PROVIDER_NOT_CONFIGURED };

// PaymentProvider interface — the shape a concrete provider adapter implements.
//   createPaymentIntent({ user, order, amount, currency }) → { providerReference, status }
//   verifyPayment({ providerReference }) → { verified, providerTransactionId, status }
//   getPaymentStatus({ providerReference }) → { status }
//   refundPayment({ providerReference, amount }) → { refunded, status }
//
// No concrete adapter is registered yet, so resolveProvider() returns null.
export function resolveProvider() {
  return null;
}

// createPaymentIntent — records a PaymentIntent for an order. Without a
// provider, the intent is created with status "created" and an empty
// provider_reference, and the function returns the not-configured sentinel.
// This NEVER marks anything as succeeded.
export async function createPaymentIntent({ user, order, amount, currency }) {
  if (!user?.id) throw new Error("Missing user.");
  if (!order?.id) throw new Error("Missing order.");

  const provider = getConfiguredProvider();
  const providerAdapter = resolveProvider();

  let providerReference = "";
  let status = "created";

  if (provider && providerAdapter?.createPaymentIntent) {
    const res = await providerAdapter.createPaymentIntent({ user, order, amount, currency });
    providerReference = res?.providerReference || "";
    status = res?.status || "pending";
  } else {
    // No provider configured — honest pending state.
    status = "pending";
  }

  const intent = await base44.entities.PaymentIntent.create({
    user_id: user.id,
    order_id: order.id,
    amount,
    currency: currency || order.currency || "USD",
    provider,
    provider_reference: providerReference,
    status,
  });

  await logAudit({
    user,
    action: "payment.intent.create",
    resource: "PaymentIntent",
    resource_id: intent.id,
    meta: { order_id: order.id, amount, currency, provider, provider_configured: !!provider },
  });

  if (!provider) {
    return { intent, status: PAYMENT_PROVIDER_NOT_CONFIGURED };
  }
  return { intent, status };
}

// verifyPayment — would call the provider to confirm. With no provider this
// always returns { verified: false, reason: PAYMENT_PROVIDER_NOT_CONFIGURED }.
// The authoritative success path is the provider webhook (backend function).
export async function verifyPayment({ user, intent }) {
  const provider = getConfiguredProvider();
  const providerAdapter = resolveProvider();
  if (!provider || !providerAdapter?.verifyPayment) {
    return { verified: false, reason: PAYMENT_PROVIDER_NOT_CONFIGURED };
  }
  return providerAdapter.verifyPayment({ user, intent });
}

// getPaymentStatus — reads the live status from the provider. Without a
// provider, the stored intent status is returned unchanged.
export async function getPaymentStatus({ intent }) {
  const provider = getConfiguredProvider();
  const providerAdapter = resolveProvider();
  if (!provider || !providerAdapter?.getPaymentStatus) {
    return { status: intent?.status || "pending" };
  }
  return providerAdapter.getPaymentStatus({ intent });
}

// refundPayment — only meaningful with a real provider. Without one, returns
// the not-configured sentinel. The frontend cannot create a refund record or
// change a transaction status; that is backend-only (RLS-protected).
export async function refundPayment({ user, transaction }) {
  const provider = getConfiguredProvider();
  const providerAdapter = resolveProvider();
  if (!provider || !providerAdapter?.refundPayment) {
    return { refunded: false, reason: PAYMENT_PROVIDER_NOT_CONFIGURED };
  }
  return providerAdapter.refundPayment({ user, transaction });
}