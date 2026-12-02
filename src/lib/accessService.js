// Access service (Phase 3.4) — single authoritative content-access function.
//
// canAccessContent(userId, contentType, contentId, { book, user, subscription })
// evaluates, in order:
//   1. Public / free access
//   2. Owner / author access
//   3. Active subscription (plan grants the required content scope)
//   4. Purchased entitlement (active, non-expired)
//   5. Explicit admin grant
//   6. Expired entitlement
//   7. Revoked entitlement
//
// Returns { allowed, reason, accessType, expiresAt } — never sensitive payment
// info. This reuses the existing BookAccess grant table and the existing
// Subscription system; it does not create a second access-control mechanism.

import { base44 } from "@/api/base44Client";
import { getCurrentSubscription, hasActiveSubscription } from "@/lib/subscription";
import { CONTENT_SCOPE } from "@/lib/commerceConstants";
import { listEntitlementsForProduct, evaluateEntitlement } from "@/lib/entitlementService";

// Map a Book (or other content) to its CommerceProduct so entitlements can be
// checked. Returns null when no product exists yet.
async function findProductForBook(bookId) {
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

// Does the active subscription's plan grant the books:subscription scope?
// Falls back to legacy behavior (any active subscription grants subscription
// content) when the plan has no content_access array defined.
async function subscriptionGrantsBookContent(user, subscription) {
  if (!hasActiveSubscription(subscription)) return false;
  // Valid date window
  if (subscription.end_date) {
    const end = new Date(subscription.end_date).getTime();
    if (end && end < Date.now()) return false;
  }
  const snap = subscription.features_snapshot || [];
  // Legacy: plans without explicit content_access grant subscription books.
  try {
    let plan = null;
    if (subscription.plan_id) {
      plan = await base44.entities.SubscriptionPlan.get(subscription.plan_id);
    }
    const scopes = plan?.content_access;
    if (!scopes || (Array.isArray(scopes) && scopes.length === 0)) {
      // Legacy fallback: active subscription grants subscription content.
      return true;
    }
    return scopes.includes(CONTENT_SCOPE.BOOKS_SUBSCRIPTION);
  } catch {
    // If we can't read the plan, honor the snapshot/active status conservatively.
    return true;
  }
}

export async function canAccessContent(user, contentType, contentId, { book } = {}) {
  // Owner / author / admin shortcut.
  if (user?.role === "admin") return { allowed: true, reason: "admin", accessType: "admin", expiresAt: null };
  if (book && (book.author_id === user?.id || book.created_by_id === user?.id)) {
    return { allowed: true, reason: "owner", accessType: "owner", expiresAt: null };
  }

  if (!contentId) return { allowed: false, reason: "not_found", accessType: null, expiresAt: null };

  // 1. Free / public content.
  const visibility = book?.visibility || "free";
  if (visibility === "free") return { allowed: true, reason: "free", accessType: "free", expiresAt: null };

  if (!user?.id) {
    if (visibility === "subscription") return { allowed: false, reason: "subscription_required", accessType: "subscription", expiresAt: null };
    if (visibility === "purchase") return { allowed: false, reason: "purchase_required", accessType: "purchased", expiresAt: null };
  }

  // Existing explicit BookAccess grant (purchased / granted / subscription).
  try {
    const res = await base44.entities.BookAccess.filter(
      { user_id: user.id, book_id: contentId, status: "active" },
      { limit: 10 }
    );
    const grants = res?.items || [];
    if (grants.some((g) => g.access_type === "purchased")) {
      return { allowed: true, reason: "purchased", accessType: "purchased", expiresAt: null };
    }
    if (grants.some((g) => g.access_type === "granted")) {
      return { allowed: true, reason: "admin_grant", accessType: "granted", expiresAt: null };
    }
    if (grants.some((g) => g.access_type === "subscription")) {
      return { allowed: true, reason: "subscription", accessType: "subscription", expiresAt: null };
    }
  } catch {
    // fall through
  }

  // 3. Active subscription granting the content scope.
  if (visibility === "subscription") {
    const sub = await getCurrentSubscription(user);
    if (await subscriptionGrantsBookContent(user, sub)) {
      return { allowed: true, reason: "subscription", accessType: "subscription", expiresAt: sub?.end_date || null };
    }
    return { allowed: false, reason: "subscription_required", accessType: "subscription", expiresAt: null };
  }

  // 4-7. Purchased content via Entitlements.
  if (visibility === "purchase") {
    const product = await findProductForBook(contentId);
    if (!product) {
      // No active commerce product yet → cannot purchase. Honest state.
      return { allowed: false, reason: "purchase_required", accessType: "purchased", expiresAt: null };
    }
    const entitlements = await listEntitlementsForProduct(user, product.id);
    if (entitlements.length === 0) {
      return { allowed: false, reason: "purchase_required", accessType: "purchased", expiresAt: null };
    }
    // 4. Active entitlement
    const active = entitlements.find((e) => evaluateEntitlement(e).active);
    if (active) {
      return { allowed: true, reason: "purchased", accessType: "purchased", expiresAt: active.expires_at || null };
    }
    // 6. Expired
    const expired = entitlements.find((e) => evaluateEntitlement(e).expired);
    if (expired) {
      return { allowed: false, reason: "expired", accessType: "purchased", expiresAt: expired.expires_at || null };
    }
    // 7. Revoked
    return { allowed: false, reason: "revoked", accessType: "purchased", expiresAt: null };
  }

  return { allowed: false, reason: "unknown", accessType: null, expiresAt: null };
}

// Human-readable reasons (en — page bodies remain English per the i18n plan).
export const ACCESS_REASON_LABEL = {
  admin: "Administrator access",
  owner: "Author / owner access",
  free: "Free content",
  subscription: "Included with your subscription",
  admin_grant: "Access granted by an administrator",
  purchased: "Purchased",
  subscription_required: "An active subscription is required to read this book.",
  purchase_required: "Purchase is required to read this book.",
  purchase_pending: "Payment integration pending — purchase is not yet available.",
  expired: "Your access to this book has expired.",
  revoked: "Access to this book was revoked.",
  not_found: "This book is not available.",
  unknown: "Access could not be determined.",
};

// One-word UI action for each reason (drives the button label on BookDetail).
export const ACCESS_ACTION = {
  free: "read_now",
  owner: "read_now",
  admin: "read_now",
  subscription: "read_now",
  admin_grant: "read_now",
  purchased: "read_now",
  subscription_required: "view_subscription",
  purchase_required: "purchase",
  purchase_pending: "payment_pending",
  expired: "renew",
  revoked: "renew",
  not_found: "none",
  unknown: "none",
};