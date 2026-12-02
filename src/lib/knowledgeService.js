// Agriculture knowledge service (Phase 3.3).
//
// Publishing workflow: draft → review → published → archived.
//   - Any authenticated user may create a draft (RLS: created_by_id).
//   - Only the author or an admin may update/archive.
//   - Publishing requires a source citation (enforced here + audited). The UI
//     also gates publishing to admins/reviewers; RLS remains authoritative.
//
// No fabricated data: search hits real records only; missing fields stay empty.

import { base44 } from "@/api/base44Client";
import { logAudit } from "@/lib/audit";

// --- Lists -------------------------------------------------------------------
// Published knowledge is readable by everyone (RLS). Drafts/private are only
// visible to their author (and admins) — the server enforces that, so we can
// pass an inclusive query and trust RLS to filter.
export async function listPublishedKnowledge({ category, language, limit = 100 } = {}) {
  const q = { status: "published" };
  if (category && category !== "all") q.category = category;
  if (language && language !== "all") q.language = language;
  try {
    const res = await base44.entities.AgricultureKnowledge.filter(q, { sort: "-published_at", limit, fields: ["title", "slug", "summary", "category", "crop", "livestock", "language", "featured", "published_at", "source", "tags"] });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function listFeaturedKnowledge(limit = 6) {
  try {
    const res = await base44.entities.AgricultureKnowledge.filter(
      { status: "published", featured: true },
      { sort: "-published_at", limit, fields: ["title", "slug", "summary", "category", "crop", "language", "published_at"] }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function listMyKnowledge(user, { limit = 100 } = {}) {
  if (!user?.id) return [];
  try {
    const res = await base44.entities.AgricultureKnowledge.filter(
      { author_id: user.id },
      { sort: "-created_date", limit }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function getKnowledge(id) {
  return base44.entities.AgricultureKnowledge.get(id);
}

// --- Authoring + workflow ----------------------------------------------------
export async function createKnowledge(user, payload) {
  const data = await base44.entities.AgricultureKnowledge.create({
    ...payload,
    author_id: user.id,
    status: payload.status || "draft",
    review_status: payload.review_status || "draft",
  });
  await logAudit({ user, action: "knowledge.create", resource: "AgricultureKnowledge", resource_id: data.id });
  return data;
}

export async function updateKnowledge(user, id, payload) {
  const data = await base44.entities.AgricultureKnowledge.update(id, {
    ...payload,
    updated_by: user.id,
  });
  await logAudit({ user, action: "knowledge.update", resource: "AgricultureKnowledge", resource_id: id });
  return data;
}

export async function submitForReview(user, id) {
  const data = await base44.entities.AgricultureKnowledge.update(id, {
    status: "review",
    review_status: "pending_review",
    updated_by: user.id,
  });
  await logAudit({ user, action: "knowledge.submit_review", resource: "AgricultureKnowledge", resource_id: id });
  return data;
}

// Review records the reviewer and timestamp but keeps status "review" until publish.
export async function reviewKnowledge(user, id, { approved = false } = {}) {
  const now = new Date().toISOString();
  const data = await base44.entities.AgricultureKnowledge.update(id, {
    reviewed_by: user.id,
    reviewed_at: now,
    last_reviewed: now.slice(0, 10),
    // Legacy field mirrors the new status for the existing knowledge page.
    review_status: approved ? "reviewed" : "pending_review",
    updated_by: user.id,
  });
  await logAudit({ user, action: "knowledge.review", resource: "AgricultureKnowledge", resource_id: id, meta: { approved } });
  return data;
}

export async function publishKnowledge(user, id, { reviewerNote = "" } = {}) {
  // Publishing requires a source — refuse unsourced claims.
  const rec = await base44.entities.AgricultureKnowledge.get(id);
  if (!rec) throw new Error("Knowledge record not found.");
  if (!rec.source || !String(rec.source).trim()) {
    throw new Error("Cannot publish: a source citation is required. Do not publish unsourced claims.");
  }
  const now = new Date().toISOString();
  const data = await base44.entities.AgricultureKnowledge.update(id, {
    status: "published",
    review_status: "published",
    published_at: rec.published_at || now,
    reviewed_by: user.id,
    reviewed_at: rec.reviewed_at || now,
    updated_by: user.id,
  });
  await logAudit({ user, action: "knowledge.publish", resource: "AgricultureKnowledge", resource_id: id, meta: { reviewerNote } });
  return data;
}

export async function archiveKnowledge(user, id) {
  const data = await base44.entities.AgricultureKnowledge.update(id, {
    status: "archived",
    review_status: "draft",
    updated_by: user.id,
  });
  await logAudit({ user, action: "knowledge.archive", resource: "AgricultureKnowledge", resource_id: id });
  return data;
}

// --- Search (server-side $regex) --------------------------------------------
export async function searchKnowledge(term, { limit = 30 } = {}) {
  const q = term.trim();
  if (!q) return [];
  try {
    const res = await base44.entities.AgricultureKnowledge.filter(
      { status: "published", title: { $regex: q, $options: "i" } },
      { sort: "-published_at", limit, fields: ["title", "slug", "summary", "category", "crop", "language", "published_at"] }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

// --- Slug helper -------------------------------------------------------------
export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}