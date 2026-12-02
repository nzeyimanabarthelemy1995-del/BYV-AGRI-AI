import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { isPlatformAdmin } from "@/lib/access";
import {
  getBook, listChapters, createChapter, updateChapter, deleteChapter,
  updateBook, submitBookForReview, approveBook, publishBook, archiveBook,
} from "@/lib/bookService";
import { resolveAccess, ACCESS_REASON_LABEL, getProgress } from "@/lib/readingService";
import { canAccessContent, ACCESS_REASON_LABEL as COMMERCE_ACCESS_LABEL } from "@/lib/accessService";
import AccessStatus from "@/components/commerce/AccessStatus";
import BookAccessBadge from "@/components/books/BookAccessBadge";
import BookTableOfContents from "@/components/books/BookTableOfContents";
import BookForm from "@/components/books/BookForm";
import ChapterForm from "@/components/books/ChapterForm";
import KnowledgeStatusBadge from "@/components/knowledge/KnowledgeStatusBadge";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import {
  Loader2, BookOpen, Pencil, Plus, SendHorizontal, ShieldCheck,
  Archive, Trash2, BookMarked, Play,
} from "lucide-react";

export default function BookDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [progress, setProgress] = useState(null);
  const [access, setAccess] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editBook, setEditBook] = useState(false);
  const [chapterForm, setChapterForm] = useState(null);
  const [toDeleteChapter, setToDeleteChapter] = useState(null);

  const admin = isPlatformAdmin(user);
  const isAuthor = book && (book.author_id === user?.id || book.created_by_id === user?.id);
  const canManage = admin || isAuthor;

  const load = async () => {
    setLoading(true); setError("");
    try {
      const b = await getBook(id);
      setBook(b);
      const ch = await listChapters(id, { onlyPublished: !canManage });
      setChapters(ch);
      // Authoritative access from the commerce access service (subscription /
      // purchase / entitlement / grants). Falls back to readingService for the
      // legacy owner/free short-circuit.
      const acc = await canAccessContent(user, "book", id, { book: b }).catch(() => resolveAccess(user, b));
      setAccess(acc);
      if (user?.id) setProgress(await getProgress(user, id));
    } catch (err) {
      setError(err?.message || "Could not load book.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const run = async (fn, label) => {
    setBusy(true); setError("");
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err?.message || `${label} failed.`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveChapter = async (data) => {
    if (chapterForm?.id) {
      await updateChapter(user, id, chapterForm.id, data);
    } else {
      await createChapter(user, id, data);
    }
    setChapterForm(null);
    await load();
  };

  const handleDeleteChapter = async () => {
    await deleteChapter(user, id, toDeleteChapter.id);
    setToDeleteChapter(null);
    await load();
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }
  if (error && !book) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-4 md:p-6">
        <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Books", to: "/agriculture/books" }]} />
        <p className="text-sm text-destructive">{error}</p>
        <Link to="/agriculture/books" className="text-sm text-primary hover:underline">Back to library</Link>
      </div>
    );
  }

  const startChapter = progress?.chapter_id || (chapters[0]?.id);
  const canRead = access?.canRead;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Books", to: "/agriculture/books" }, { label: book?.title || "Book" }]} />
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="mx-auto w-40 shrink-0 sm:mx-0">
          <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-border bg-muted">
            {book.cover_image ? (
              <Image src={book.cover_image} fittingType="fill" className="h-full w-full" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted-foreground"><BookOpen className="h-10 w-10" /></div>
            )}
          </div>
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <KnowledgeStatusBadge status={book.status} kind="book" />
            <BookAccessBadge visibility={book.visibility} />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-foreground">{book.title}</h1>
          {book.subtitle && <p className="text-sm text-muted-foreground">{book.subtitle}</p>}
          <p className="text-xs text-muted-foreground">By {book.author_name || "Unknown author"} · {book.language?.toUpperCase()}</p>
          {book.description && <p className="pt-1 text-sm text-foreground">{book.description}</p>}
          {book.estimated_reading_time && <p className="text-[11px] text-muted-foreground">Estimated reading time: {book.estimated_reading_time}</p>}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {canRead ? (
              <Button onClick={() => navigate(`/agriculture/books/${id}/read`)}>
                <Play className="mr-1.5 h-4 w-4" /> {progress?.chapter_id ? "Continue reading" : "Start reading"}
              </Button>
            ) : (
              <>
                <AccessStatus access={access} bookId={id} />
                <span className="text-xs text-muted-foreground">
                  {COMMERCE_ACCESS_LABEL[access?.reason] || ACCESS_REASON_LABEL[access?.reason] || "Access required."}
                </span>
              </>
            )}
            {canManage && (
              <>
                <Button variant="outline" onClick={() => setEditBook(true)}><Pencil className="mr-1.5 h-4 w-4" /> Edit book</Button>
                {book.status === "draft" && <Button variant="outline" disabled={busy} onClick={() => run(() => submitBookForReview(user, id), "Submit")}><SendHorizontal className="mr-1.5 h-4 w-4" /> Submit for review</Button>}
                {book.status === "review" && admin && <Button variant="outline" disabled={busy} onClick={() => run(() => approveBook(user, id), "Approve")}><ShieldCheck className="mr-1.5 h-4 w-4" /> Approve</Button>}
                {book.status === "approved" && admin && <Button disabled={busy} onClick={() => run(() => publishBook(user, id), "Publish")}><ShieldCheck className="mr-1.5 h-4 w-4" /> Publish</Button>}
                {book.status === "published" && admin && <Button variant="outline" disabled={busy} onClick={() => run(() => archiveBook(user, id), "Archive")}><Archive className="mr-1.5 h-4 w-4" /> Archive</Button>}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-foreground">Table of contents</h2>
          {canManage && (
            <Button size="sm" variant="outline" onClick={() => setChapterForm({})}><Plus className="mr-1.5 h-4 w-4" /> New chapter</Button>
          )}
        </div>
        <BookTableOfContents bookId={id} chapters={chapters} canRead={canRead} startChapterId={startChapter} />
        {canManage && chapters.map((ch) => (
          <div key={ch.id} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm">
            <span className="truncate text-foreground">Ch. {ch.chapter_number}: {ch.title} <span className="text-[11px] text-muted-foreground">({ch.status})</span></span>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" onClick={() => setChapterForm(ch)}><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => setToDeleteChapter(ch)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          </div>
        ))}
      </div>

      <BookForm open={editBook} onOpenChange={setEditBook} initial={book} onSubmit={async (data) => { await updateBook(user, id, data); setEditBook(false); await load(); }} />
      <ChapterForm
        open={!!chapterForm} onOpenChange={(o) => !o && setChapterForm(null)}
        onSubmit={handleSaveChapter} initial={chapterForm?.id ? chapterForm : null}
        submitLabel={chapterForm?.id ? "Save" : "Create"}
      />
      <ConfirmDialog
        open={!!toDeleteChapter} onOpenChange={(o) => !o && setToDeleteChapter(null)}
        title="Delete chapter" description="This permanently removes the chapter."
        confirmLabel="Delete" destructive onConfirm={handleDeleteChapter}
      />
    </div>
  );
}