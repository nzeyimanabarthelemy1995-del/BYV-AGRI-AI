// Reading service (Phase 3.3) — progress, bookmarks and access resolution.
//
// Access model:
//   free          → immediately readable.
//   subscription  → readable only when the existing subscription is active and
//                   the plan grants access (reuses src/lib/subscription.js — no
//                   second subscription system).
//   purchase      → requires a BookAccess record with access_type "purchased".
//                   NO payment provider is connected, so purchase is never
//                   marked successful here; the UI shows "payment pending".
//
// Progress and bookmarks are strictly per-user (RLS: data.user_id == user.id).

import { base44 } from "@/api/base44Client";
import { getCurrentSubscription, hasActiveSubscription } from "@/lib/subscription";

// --- Access ------------------------------------------------------------------
// Returns { canRead, reason, accessType }.
export async function resolveAccess(user, book) {
  if (!book) return { canRead: false, reason: "not_found", accessType: null };

  // Authors and admins can always read their own / any book.
  if (user?.role === "admin" || book.author_id === user?.id || book.created_by_id === user?.id) {
    return { canRead: true, reason: "owner", accessType: "granted" };
  }

  const visibility = book.visibility || "free";
  if (visibility === "free") return { canRead: true, reason: "free", accessType: "free" };

  // Check an explicit BookAccess grant first (admin-granted or purchased).
  if (user?.id) {
    try {
      const res = await base44.entities.BookAccess.filter(
        { user_id: user.id, book_id: book.id, status: "active" },
        { limit: 10 }
      );
      const grants = res?.items || [];
      const purchased = grants.find((g) => g.access_type === "purchased");
      if (purchased) return { canRead: true, reason: "purchased", accessType: "purchased" };
      const granted = grants.find((g) => g.access_type === "granted");
      if (granted) return { canRead: true, reason: "granted", accessType: "granted" };
      const subGrant = grants.find((g) => g.access_type === "subscription");
      if (subGrant) return { canRead: true, reason: "subscription", accessType: "subscription" };
    } catch {
      // fall through to subscription check
    }
  }

  if (visibility === "subscription") {
    if (!user) return { canRead: false, reason: "subscription_required", accessType: "subscription" };
    const sub = await getCurrentSubscription(user);
    if (hasActiveSubscription(sub)) {
      return { canRead: true, reason: "subscription", accessType: "subscription" };
    }
    return { canRead: false, reason: "subscription_required", accessType: "subscription" };
  }

  if (visibility === "purchase") {
    // No payment provider is connected — purchases cannot be confirmed.
    return { canRead: false, reason: "purchase_pending", accessType: "purchased" };
  }

  return { canRead: false, reason: "unknown", accessType: null };
}

export const ACCESS_REASON_LABEL = {
  owner: "Author / owner access",
  free: "Free content",
  subscription: "Included with your subscription",
  granted: "Access granted by an administrator",
  purchased: "Purchased",
  subscription_required: "An active subscription is required to read this book.",
  purchase_pending: "Purchase unavailable — payment integration pending.",
  not_found: "This book is not available.",
  unknown: "Access could not be determined.",
};

// --- Progress ----------------------------------------------------------------
export async function getProgress(user, bookId) {
  if (!user?.id || !bookId) return null;
  try {
    const res = await base44.entities.ReadingProgress.filter(
      { user_id: user.id, book_id: bookId },
      { limit: 5 }
    );
    return (res?.items || [])[0] || null;
  } catch {
    return null;
  }
}

export async function listMyProgress(user, { limit = 100 } = {}) {
  if (!user?.id) return [];
  try {
    const res = await base44.entities.ReadingProgress.filter(
      { user_id: user.id },
      { sort: "-last_read_at", limit }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function upsertProgress(user, bookId, { chapter_id, progress_percent, last_position, completed } = {}) {
  if (!user?.id || !bookId) throw new Error("Missing user or book.");
  const existing = await getProgress(user, bookId);
  const now = new Date().toISOString();
  const patch = {
    user_id: user.id,
    book_id: bookId,
    chapter_id: chapter_id ?? existing?.chapter_id ?? "",
    progress_percent: progress_percent ?? existing?.progress_percent ?? 0,
    last_position: last_position ?? existing?.last_position ?? "",
    completed: completed ?? existing?.completed ?? false,
    last_read_at: now,
  };
  if (existing) {
    return base44.entities.ReadingProgress.update(existing.id, patch);
  }
  return base44.entities.ReadingProgress.create(patch);
}

// --- Bookmarks ---------------------------------------------------------------
export async function listBookmarks(user, { bookId, limit = 200 } = {}) {
  if (!user?.id) return [];
  const q = { user_id: user.id };
  if (bookId) q.book_id = bookId;
  try {
    const res = await base44.entities.Bookmark.filter(q, { sort: "-created_date", limit });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function addBookmark(user, { book_id, chapter_id, note = "" }) {
  if (!user?.id) throw new Error("Missing user.");
  return base44.entities.Bookmark.create({ user_id: user.id, book_id, chapter_id, note });
}

export async function removeBookmark(user, bookmarkId) {
  return base44.entities.Bookmark.delete(bookmarkId);
}

// Bookmarked books grouped for the My Library page.
export async function listBookmarkedBooks(user) {
  if (!user?.id) return [];
  const marks = await listBookmarks(user);
  // Unique book ids; the page hydrates book details.
  const seen = new Map();
  for (const m of marks) {
    if (m.book_id && !seen.has(m.book_id)) seen.set(m.book_id, m);
  }
  return Array.from(seen.values());
}