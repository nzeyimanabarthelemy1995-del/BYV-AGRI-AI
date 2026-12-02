// Agricultural books service (Phase 3.3).
//
// Publishing workflow: draft → review → approved → published → archived.
// Chapters belong to a book and have their own draft/published status. The
// service denormalizes `total_chapters` on the book when chapters change.
//
// Access (free / subscription / purchase) is resolved in readingService — this
// module only manages content and workflow. No fabricated books or ISBNs.

import { base44 } from "@/api/base44Client";
import { logAudit } from "@/lib/audit";
import { BOOK_WORKFLOW } from "@/lib/knowledgeCategories";

// --- Library -----------------------------------------------------------------
export async function listPublishedBooks({ category, language, limit = 100 } = {}) {
  const q = { status: "published" };
  if (category && category !== "all") q.category = category;
  if (language && language !== "all") q.language = language;
  try {
    const res = await base44.entities.Book.filter(q, {
      sort: "-published_at",
      limit,
      fields: ["title", "subtitle", "description", "cover_image", "category", "language", "author_name", "visibility", "price", "currency", "featured", "published_at", "total_chapters", "estimated_reading_time"],
    });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function listFeaturedBooks(limit = 6) {
  try {
    const res = await base44.entities.Book.filter(
      { status: "published", featured: true },
      { sort: "-published_at", limit, fields: ["title", "subtitle", "cover_image", "category", "author_name", "visibility"] }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function listMyBooks(user, { limit = 100 } = {}) {
  if (!user?.id) return [];
  try {
    const res = await base44.entities.Book.filter(
      { author_id: user.id },
      { sort: "-created_date", limit }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function getBook(id) {
  return base44.entities.Book.get(id);
}

// --- Authoring + workflow ----------------------------------------------------
export async function createBook(user, payload) {
  const data = await base44.entities.Book.create({
    ...payload,
    author_id: user.id,
    author_name: user.full_name || "",
    status: payload.status || "draft",
  });
  await logAudit({ user, action: "book.create", resource: "Book", resource_id: data.id });
  return data;
}

export async function updateBook(user, id, payload) {
  const data = await base44.entities.Book.update(id, payload);
  await logAudit({ user, action: "book.update", resource: "Book", resource_id: id });
  return data;
}

export function canAdvanceStatus(current, next) {
  const ci = BOOK_WORKFLOW.indexOf(current);
  const ni = BOOK_WORKFLOW.indexOf(next);
  return ci >= 0 && ni >= 0 && ni > ci;
}

export async function submitBookForReview(user, id) {
  const data = await base44.entities.Book.update(id, { status: "review" });
  await logAudit({ user, action: "book.submit_review", resource: "Book", resource_id: id });
  return data;
}

export async function approveBook(user, id) {
  const data = await base44.entities.Book.update(id, { status: "approved" });
  await logAudit({ user, action: "book.approve", resource: "Book", resource_id: id });
  return data;
}

export async function publishBook(user, id) {
  const rec = await base44.entities.Book.get(id);
  if (!rec) throw new Error("Book not found.");
  const now = new Date().toISOString();
  const data = await base44.entities.Book.update(id, {
    status: "published",
    published_at: rec.published_at || now,
  });
  await logAudit({ user, action: "book.publish", resource: "Book", resource_id: id });
  return data;
}

export async function archiveBook(user, id) {
  const data = await base44.entities.Book.update(id, { status: "archived" });
  await logAudit({ user, action: "book.archive", resource: "Book", resource_id: id });
  return data;
}

// --- Chapters ----------------------------------------------------------------
export async function listChapters(bookId, { onlyPublished = false } = {}) {
  if (!bookId) return [];
  const q = onlyPublished ? { book_id: bookId, status: "published" } : { book_id: bookId };
  try {
    const res = await base44.entities.BookChapter.filter(q, { sort: "chapter_number", limit: 500 });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function createChapter(user, bookId, payload) {
  const data = await base44.entities.BookChapter.create({ ...payload, book_id: bookId, updated_by: user.id });
  await logAudit({ user, action: "chapter.create", resource: "BookChapter", resource_id: data.id, meta: { book_id: bookId } });
  await refreshChapterCount(bookId);
  return data;
}

export async function updateChapter(user, bookId, chapterId, payload) {
  const data = await base44.entities.BookChapter.update(chapterId, { ...payload, updated_by: user.id });
  await logAudit({ user, action: "chapter.update", resource: "BookChapter", resource_id: chapterId, meta: { book_id: bookId } });
  await refreshChapterCount(bookId);
  return data;
}

export async function deleteChapter(user, bookId, chapterId) {
  await base44.entities.BookChapter.delete(chapterId);
  await logAudit({ user, action: "chapter.delete", resource: "BookChapter", resource_id: chapterId, meta: { book_id: bookId } });
  await refreshChapterCount(bookId);
}

export async function getChapter(id) {
  return base44.entities.BookChapter.get(id);
}

// Denormalize the published chapter count onto the book (one aggregate call).
export async function refreshChapterCount(bookId) {
  if (!bookId) return;
  try {
    const res = await base44.entities.BookChapter.count({ book_id: bookId, status: "published" });
    await base44.entities.Book.update(bookId, { total_chapters: res || 0 });
  } catch {
    // non-fatal
  }
}

// --- Authors -----------------------------------------------------------------
export async function listBookAuthors(bookId) {
  if (!bookId) return [];
  try {
    const res = await base44.entities.BookAuthor.filter({ book_id: bookId }, { sort: "created_date", limit: 50 });
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function addBookAuthor(user, bookId, { user_id, user_name, author_role = "author" }) {
  const data = await base44.entities.BookAuthor.create({ book_id: bookId, user_id, user_name, author_role });
  await logAudit({ user, action: "book.author.add", resource: "BookAuthor", resource_id: data.id, meta: { book_id: bookId } });
  return data;
}

// --- Search ------------------------------------------------------------------
export async function searchBooks(term, { limit = 30 } = {}) {
  const q = term.trim();
  if (!q) return [];
  try {
    const res = await base44.entities.Book.filter(
      { status: "published", title: { $regex: q, $options: "i" } },
      { sort: "-published_at", limit, fields: ["title", "subtitle", "category", "author_name", "visibility", "total_chapters"] }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}

export async function searchChapters(term, { limit = 30 } = {}) {
  const q = term.trim();
  if (!q) return [];
  try {
    const res = await base44.entities.BookChapter.filter(
      { status: "published", title: { $regex: q, $options: "i" } },
      { sort: "chapter_number", limit, fields: ["book_id", "title", "summary", "chapter_number"] }
    );
    return res?.items || [];
  } catch {
    return [];
  }
}