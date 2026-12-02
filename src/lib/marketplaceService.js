// Marketplace service (Phase 3.5 — INCREMENT A).
//
// Reuses the existing Commerce checkout pipeline: when a listing is approved,
// a CommerceProduct (product_type="marketplace") is created and linked to the
// listing. Buyers then checkout through the existing beginCheckout → Order →
// PaymentIntent flow. No duplicate Product/Order entities are created.
//
// RLS is authoritative:
// - MarketplaceListing: read published | own | admin; create/own-seller; update/delete own-or-admin.
// - SellerProfile: read open; create owner; update owner-or-admin; delete owner-or-admin.
// - SellerVerification: read owner-or-admin; create/update/delete ADMIN-ONLY (a seller
//   cannot self-verify — the verification state is admin-controlled).
// - ProductReview: read published | own | admin; create owner; update/delete admin-only.
// - MarketplaceCategory: read open; create/update/delete admin-only.
// Service-layer guards mirror RLS and add field-level intent (e.g. status defaults).
// Full field-level server enforcement awaits Builder+ backend functions.

import { base44 } from "@/api/base44Client";
import { logAudit } from "@/lib/audit";

// --- Listings (public) -------------------------------------------------------
export async function listPublishedListings({ category, country, search, limit = 100 } = {}) {
  const q = { status: "published" };
  if (category) q.category = category;
  if (country) q.country = country;
  if (search) q.title = { $regex: search, $options: "i" };
  try {
    const res = await base44.entities.MarketplaceListing.filter(q, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function getListing(id) {
  return base44.entities.MarketplaceListing.get(id);
}

export async function myListings(user, { limit = 200 } = {}) {
  if (!user?.id) return [];
  try {
    const res = await base44.entities.MarketplaceListing.filter(
      { seller_id: user.id },
      { sort: "-created_date", limit }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function listingsBySeller(sellerId, { limit = 100 } = {}) {
  if (!sellerId) return [];
  try {
    const res = await base44.entities.MarketplaceListing.filter(
      { seller_id: sellerId, status: "published" },
      { sort: "-created_date", limit }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function createListing(user, payload) {
  if (!user?.id) throw new Error("You must be signed in to create a listing.");
  const data = await base44.entities.MarketplaceListing.create({
    seller_id: user.id,
    seller_name: user.full_name || user.email || "",
    organization_id: user.data?.organization_id || "",
    title: payload.title || "",
    description: payload.description || "",
    category: payload.category || "general",
    subcategory: payload.subcategory || "",
    price: Number(payload.price) || 0,
    currency: payload.currency || "USD",
    quantity_available: Number(payload.quantity_available) || 1,
    unit: payload.unit || "piece",
    condition: payload.condition || "fresh",
    images: payload.images || [],
    country: payload.country || user.data?.country || "",
    country_code: payload.country_code || user.data?.country_code || "",
    region: payload.region || "",
    locality: payload.locality || "",
    gps_lat: payload.gps_lat || null,
    gps_lng: payload.gps_lng || null,
    status: "draft",
    tags: payload.tags || [],
  });
  await logAudit({ user, action: "listing.create", resource: "MarketplaceListing", resource_id: data.id });
  return data;
}

export async function updateListing(user, id, payload) {
  const existing = await base44.entities.MarketplaceListing.get(id);
  if (!existing) throw new Error("Listing not found.");
  if (existing.seller_id !== user?.id && user?.role !== "admin") throw new Error("Not allowed.");
  // Sellers cannot self-publish or self-approve — status transitions are admin-gated
  // except submitForReview. Strip status from seller edits.
  const update = { ...payload };
  if (user?.role !== "admin") {
    delete update.status;
    delete update.product_id;
    delete update.reviewed_at;
    delete update.reviewed_by;
    delete update.rejection_reason;
  }
  const data = await base44.entities.MarketplaceListing.update(id, update);
  await logAudit({ user, action: "listing.update", resource: "MarketplaceListing", resource_id: id });
  return data;
}

export async function deleteListing(user, id) {
  const existing = await base44.entities.MarketplaceListing.get(id);
  if (!existing) throw new Error("Listing not found.");
  if (existing.seller_id !== user?.id && user?.role !== "admin") throw new Error("Not allowed.");
  await base44.entities.MarketplaceListing.delete(id);
  await logAudit({ user, action: "listing.delete", resource: "MarketplaceListing", resource_id: id });
  return { id };
}

// Seller submits a draft for admin review.
export async function submitListingForReview(user, id) {
  const existing = await base44.entities.MarketplaceListing.get(id);
  if (!existing) throw new Error("Listing not found.");
  if (existing.seller_id !== user?.id && user?.role !== "admin") throw new Error("Not allowed.");
  if (existing.status !== "draft" && existing.status !== "rejected") {
    throw new Error("Only draft or rejected listings can be submitted for review.");
  }
  const data = await base44.entities.MarketplaceListing.update(id, {
    status: "pending_review",
    submitted_at: new Date().toISOString(),
    rejection_reason: "",
  });
  await logAudit({ user, action: "listing.submit", resource: "MarketplaceListing", resource_id: id });
  return data;
}

// --- Listings (admin) --------------------------------------------------------
export async function adminListAllListings({ status, limit = 300 } = {}) {
  const q = {};
  if (status) q.status = status;
  try {
    const res = await base44.entities.MarketplaceListing.filter(q, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function approveListing(adminUser, id) {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may approve listings.");
  const listing = await base44.entities.MarketplaceListing.get(id);
  if (!listing) throw new Error("Listing not found.");

  // Reuse Commerce: create (or reactivate) a CommerceProduct so the existing
  // checkout pipeline (beginCheckout → Order → PaymentIntent) works unchanged.
  let product = null;
  if (listing.product_id) {
    product = await base44.entities.CommerceProduct.get(listing.product_id).catch(() => null);
  }
  if (!product) {
    product = await base44.entities.CommerceProduct.create({
      product_type: "marketplace",
      reference_id: listing.id,
      name: listing.title,
      description: listing.description || "",
      price: Number(listing.price) || 0,
      currency: listing.currency || "USD",
      status: "active",
      organization_id: listing.organization_id || "",
    });
  } else {
    product = await base44.entities.CommerceProduct.update(product.id, { status: "active", name: listing.title, price: Number(listing.price) || 0, currency: listing.currency || "USD" });
  }

  const data = await base44.entities.MarketplaceListing.update(id, {
    status: "published",
    product_id: product.id,
    reviewed_at: new Date().toISOString(),
    reviewed_by: adminUser.id,
    rejection_reason: "",
  });
  await logAudit({ user: adminUser, action: "listing.approve", resource: "MarketplaceListing", resource_id: id });
  return data;
}

export async function rejectListing(adminUser, id, reason = "") {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may reject listings.");
  // Deactivate the linked commerce product so it cannot be purchased.
  const listing = await base44.entities.MarketplaceListing.get(id);
  if (listing?.product_id) {
    await base44.entities.CommerceProduct.update(listing.product_id, { status: "inactive" }).catch(() => {});
  }
  const data = await base44.entities.MarketplaceListing.update(id, {
    status: "rejected",
    rejection_reason: reason || "",
    reviewed_at: new Date().toISOString(),
    reviewed_by: adminUser.id,
  });
  await logAudit({ user: adminUser, action: "listing.reject", resource: "MarketplaceListing", resource_id: id, meta: { reason } });
  return data;
}

// --- Seller profiles ---------------------------------------------------------
export async function getMySellerProfile(user) {
  if (!user?.id) return null;
  try {
    const res = await base44.entities.SellerProfile.filter({ user_id: user.id }, { limit: 5 });
    return (res?.items || [])[0] || null;
  } catch {
    return null;
  }
}

export async function getSellerProfileByUser(userId) {
  if (!userId) return null;
  try {
    const res = await base44.entities.SellerProfile.filter({ user_id: userId }, { limit: 5 });
    return (res?.items || [])[0] || null;
  } catch {
    return null;
  }
}

export async function createSellerProfile(user, payload) {
  if (!user?.id) throw new Error("You must be signed in.");
  // A seller may have only one profile.
  const existing = await getMySellerProfile(user);
  if (existing) throw new Error("You already have a seller profile.");
  const data = await base44.entities.SellerProfile.create({
    user_id: user.id,
    organization_id: user.data?.organization_id || "",
    business_name: payload.business_name || "",
    contact_email: payload.contact_email || user.email || "",
    contact_phone: payload.contact_phone || "",
    country: payload.country || user.data?.country || "",
    country_code: payload.country_code || user.data?.country_code || "",
    region: payload.region || "",
    locality: payload.locality || "",
    description: payload.description || "",
    applied_at: new Date().toISOString(),
  });
  await logAudit({ user, action: "seller.apply", resource: "SellerProfile", resource_id: data.id });
  return data;
}

export async function updateSellerProfile(user, id, payload) {
  const existing = await base44.entities.SellerProfile.get(id);
  if (!existing) throw new Error("Seller profile not found.");
  if (existing.user_id !== user?.id && user?.role !== "admin") throw new Error("Not allowed.");
  const data = await base44.entities.SellerProfile.update(id, payload);
  await logAudit({ user, action: "seller.profile.update", resource: "SellerProfile", resource_id: id });
  return data;
}

// --- Seller verification (admin-controlled state) ----------------------------
export async function getVerification(userId) {
  if (!userId) return null;
  try {
    const res = await base44.entities.SellerVerification.filter({ user_id: userId }, { limit: 5 });
    return (res?.items || [])[0] || null;
  } catch {
    return null;
  }
}

export async function adminVerifySeller(adminUser, sellerUserId) {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may verify sellers.");
  const existing = await getVerification(sellerUserId);
  let data;
  if (existing) {
    data = await base44.entities.SellerVerification.update(existing.id, {
      status: "verified",
      verified_at: new Date().toISOString(),
      verified_by: adminUser.id,
    });
  } else {
    data = await base44.entities.SellerVerification.create({
      user_id: sellerUserId,
      status: "verified",
      verified_at: new Date().toISOString(),
      verified_by: adminUser.id,
      notes: "",
    });
  }
  await logAudit({ user: adminUser, action: "seller.approve", resource: "SellerVerification", resource_id: data.id, meta: { seller: sellerUserId } });
  return data;
}

export async function adminRejectSeller(adminUser, sellerUserId, notes = "") {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may reject sellers.");
  const existing = await getVerification(sellerUserId);
  let data;
  if (existing) {
    data = await base44.entities.SellerVerification.update(existing.id, {
      status: "rejected",
      verified_at: new Date().toISOString(),
      verified_by: adminUser.id,
      notes,
    });
  } else {
    data = await base44.entities.SellerVerification.create({
      user_id: sellerUserId,
      status: "rejected",
      verified_at: new Date().toISOString(),
      verified_by: adminUser.id,
      notes,
    });
  }
  await logAudit({ user: adminUser, action: "seller.reject", resource: "SellerVerification", resource_id: data.id, meta: { seller: sellerUserId } });
  return data;
}

// All seller profiles + their verification (admin view)
export async function adminListSellers({ limit = 300 } = {}) {
  try {
    const res = await base44.entities.SellerProfile.filter({}, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function adminListAllVerifications({ limit = 300 } = {}) {
  try {
    const res = await base44.entities.SellerVerification.filter({}, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

// --- Reviews ------------------------------------------------------------------
export async function listReviewsForListing(listingId, { limit = 100 } = {}) {
  if (!listingId) return [];
  try {
    const res = await base44.entities.ProductReview.filter(
      { listing_id: listingId, status: "published" },
      { sort: "-created_date", limit }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function createReview(user, listingId, { rating, comment }) {
  if (!user?.id) throw new Error("You must be signed in to leave a review.");
  const r = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
  const data = await base44.entities.ProductReview.create({
    listing_id: listingId,
    user_id: user.id,
    user_name: user.full_name || user.email || "",
    rating: r,
    comment: comment || "",
    status: "published",
  });
  await logAudit({ user, action: "review.create", resource: "ProductReview", resource_id: data.id, meta: { listing: listingId, rating: r } });
  return data;
}

export async function adminListAllReviews({ status, limit = 300 } = {}) {
  const q = {};
  if (status) q.status = status;
  try {
    const res = await base44.entities.ProductReview.filter(q, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function adminRemoveReview(adminUser, id, notes = "") {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may remove reviews.");
  const data = await base44.entities.ProductReview.update(id, { status: "removed", admin_notes: notes });
  await logAudit({ user: adminUser, action: "review.moderate", resource: "ProductReview", resource_id: id, meta: { notes } });
  return data;
}

// --- Categories ---------------------------------------------------------------
export async function listCategories({ limit = 200 } = {}) {
  try {
    const res = await base44.entities.MarketplaceCategory.filter({ active: true }, { sort: "sort_order", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function adminListAllCategories({ limit = 200 } = {}) {
  try {
    const res = await base44.entities.MarketplaceCategory.filter({}, { sort: "sort_order", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function createCategory(adminUser, payload) {
  if (adminUser?.role !== "admin") throw new Error("Only administrators may create categories.");
  const data = await base44.entities.MarketplaceCategory.create({
    name: payload.name || "",
    slug: payload.slug || "",
    description: payload.description || "",
    icon: payload.icon || "",
    parent_id: payload.parent_id || "",
    sort_order: Number(payload.sort_order) || 0,
    active: payload.active !== false,
  });
  await logAudit({ user: adminUser, action: "marketplace.category.create", resource: "MarketplaceCategory", resource_id: data.id });
  return data;
}

// --- Stats --------------------------------------------------------------------
export async function marketplaceStats() {
  try {
    const [listings, sellers, pending] = await Promise.all([
      base44.entities.MarketplaceListing.count({ status: "published" }),
      base44.entities.SellerProfile.count({}),
      base44.entities.MarketplaceListing.count({ status: "pending_review" }),
    ]);
    return { publishedListings: listings, sellers, pendingReview: pending };
  } catch {
    return { publishedListings: 0, sellers: 0, pendingReview: 0 };
  }
}

export async function adminMarketplaceStats() {
  try {
    const [total, published, pending, rejected, sellers, verified, reviews] = await Promise.all([
      base44.entities.MarketplaceListing.count({}),
      base44.entities.MarketplaceListing.count({ status: "published" }),
      base44.entities.MarketplaceListing.count({ status: "pending_review" }),
      base44.entities.MarketplaceListing.count({ status: "rejected" }),
      base44.entities.SellerProfile.count({}),
      base44.entities.SellerVerification.count({ status: "verified" }),
      base44.entities.ProductReview.count({ status: "published" }),
    ]);
    return { total, published, pending, rejected, sellers, verified, reviews };
  } catch {
    return { total: 0, published: 0, pending: 0, rejected: 0, sellers: 0, verified: 0, reviews: 0 };
  }
}