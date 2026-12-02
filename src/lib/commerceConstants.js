// Commerce & entitlement constants (Phase 3.4).
//
// Labels and enums shared across commerceService, paymentService,
// transactionService, entitlementService and accessService. No secrets, no
// provider-specific values here — the provider boundary lives in paymentService.

export const PRODUCT_TYPES = [
  { value: "book", label: "Book" },
  { value: "course", label: "Course" },
  { value: "subscription", label: "Subscription" },
  { value: "future", label: "Future" },
  { value: "marketplace", label: "Marketplace" },
];

export const PRODUCT_STATUS = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export const ORDER_STATUS = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

export const PAYMENT_INTENT_STATUS = [
  { value: "created", label: "Created" },
  { value: "pending", label: "Pending" },
  { value: "succeeded", label: "Succeeded" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

export const TRANSACTION_STATUS = [
  { value: "pending", label: "Pending" },
  { value: "succeeded", label: "Succeeded" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

export const ENTITLEMENT_SOURCE = [
  { value: "purchase", label: "Purchase" },
  { value: "subscription", label: "Subscription" },
  { value: "admin_grant", label: "Admin grant" },
];

export const ENTITLEMENT_STATUS = [
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "revoked", label: "Revoked" },
];

// Content access scope codes used by SubscriptionPlan.content_access.
// "books:subscription" → grants access to subscription-visibility books.
export const CONTENT_SCOPE = {
  BOOKS_SUBSCRIPTION: "books:subscription",
};

export const productTypeLabel = (v) => PRODUCT_TYPES.find((x) => x.value === v)?.label || v || "—";
export const orderStatusLabel = (v) => ORDER_STATUS.find((x) => x.value === v)?.label || v || "—";
export const intentStatusLabel = (v) => PAYMENT_INTENT_STATUS.find((x) => x.value === v)?.label || v || "—";
export const transactionStatusLabel = (v) => TRANSACTION_STATUS.find((x) => x.value === v)?.label || v || "—";
export const entitlementSourceLabel = (v) => ENTITLEMENT_SOURCE.find((x) => x.value === v)?.label || v || "—";
export const entitlementStatusLabel = (v) => ENTITLEMENT_STATUS.find((x) => x.value === v)?.label || v || "—";

// Honest payment-provider boundary. The frontend never holds provider secrets
// and never invents a provider id — this sentinel is returned when no real
// provider callback is configured.
export const PAYMENT_PROVIDER_NOT_CONFIGURED = "PAYMENT_PROVIDER_NOT_CONFIGURED";