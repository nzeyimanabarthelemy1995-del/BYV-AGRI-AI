import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { useAuth } from "@/lib/AuthContext";
import { getBook, getChapter, listChapters } from "@/lib/bookService";
import {
  resolveAccess, ACCESS_REASON_LABEL, upsertProgress,
  listBookmarks, addBookmark, removeBookmark,
} from "@/lib/readingService";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  Loader2, ChevronLeft, ChevronRight, BookMarked, Bookmark,
  Lock, Check, ArrowLeft,
} from "lucide-react";

export default function ChapterReader() {
  const { id, chapterId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [chapter, setChapter] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [access, setAccess] = useState(null);
  const [progress, setProgress] = useState(0);
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bmOpen, setBmOpen] = useState(false);
  const [bmNote, setBmNote] = useState("");

  const idx = useMemo(() => chapters.findIndex((c) => c.id === chapterId), [chapters, chapterId]);
  const prev = idx > 0 ? chapters[idx - 1] : null;
  const next = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null;

  const load = async () => {
    setLoading(true); setError("");
    try {
      const [b, ch] = await Promise.all([getBook(id), getChapter(chapterId)]);
      setBook(b); setChapter(ch);
      const all = await listChapters(id, { onlyPublished: true });
      setChapters(all);
      const acc = await resolveAccess(user, b);
      setAccess(acc);
      if (user?.id) setBookmarks(await listBookmarks(user, { bookId: id }));

      if (!acc.canRead) return;

      // Compute overall progress: (chapters completed up to and including this).
      const completedUpTo = all.findIndex((c) => c.id === chapterId) + 1;
      const pct = all.length ? Math.round((completedUpTo / all.length) * 100) : 0;
      setProgress(pct);
      if (user?.id) {
        const isLast = !next;
        await upsertProgress(user, id, {
          chapter_id: chapterId,
          progress_percent: pct,
          completed: isLast,
        });
      }
    } catch (err) {
      setError(err?.message || "Could not load chapter.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id, chapterId]);

  const isBookmarked = bookmarks.some((b) => b.chapter_id === chapterId);

  const handleBookmark = async () => {
    if (isBookmarked) {
      const bm = bookmarks.find((b) => b.chapter_id === chapterId);
      await removeBookmark(user, bm.id);
    } else {
      await addBookmark(user, { book_id: id, chapter_id: chapterId, note: bmNote });
      setBmOpen(false); setBmNote("");
    }
    if (user?.id) setBookmarks(await listBookmarks(user, { bookId: id }));
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  if (!access?.canRead) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
        <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Books", to: "/agriculture/books" }, { label: book?.title || "Book" }]} />
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
          <Lock className="h-8 w-8 text-warning" />
          <p className="text-sm">{ACCESS_REASON_LABEL[access?.reason] || "Access required."}</p>
          <Button variant="outline" asChild><Link to={`/agriculture/books/${id}`}>Back to book</Link></Button>
        </div>
      </div>
    );
  }

  if (error || !chapter) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
        <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Books", to: "/agriculture/books" }]} />
        <p className="text-sm text-destructive">{error || "Chapter not found."}</p>
        <Button variant="outline" asChild><Link to={`/agriculture/books/${id}`}>Back to book</Link></Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
      <Breadcrumbs items={[
        { label: "Agriculture", to: "/agriculture" },
        { label: "Books", to: "/agriculture/books" },
        { label: book?.title || "Book", to: `/agriculture/books/${id}` },
        { label: `Chapter ${chapter.chapter_number}` },
      ]} />

      <div className="flex items-center justify-between gap-2">
        <Link to={`/agriculture/books/${id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> {book?.title}
        </Link>
        <Button size="sm" variant={isBookmarked ? "default" : "outline"} onClick={() => (isBookmarked ? handleBookmark() : setBmOpen(true))}>
          {isBookmarked ? <Check className="mr-1.5 h-4 w-4" /> : <Bookmark className="mr-1.5 h-4 w-4" />}
          {isBookmarked ? "Bookmarked" : "Bookmark"}
        </Button>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Chapter {chapter.chapter_number} of {chapters.length}</span>
          <span>{progress}%</span>
        </div>
        <Progress value={progress} className="h-1.5" />
      </div>

      <article className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <header className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold text-foreground">{chapter.title}</h1>
          {chapter.summary && <p className="text-sm text-muted-foreground">{chapter.summary}</p>}
          {chapter.estimated_reading_time && <p className="text-[11px] text-muted-foreground">{chapter.estimated_reading_time}</p>}
        </header>
        <div className="prose prose-sm max-w-none text-foreground prose-headings:font-display prose-headings:text-foreground prose-a:text-primary">
          <ReactMarkdown>{chapter.content || "*This chapter has no content yet.*"}</ReactMarkdown>
        </div>
      </article>

      <div className="flex items-center justify-between gap-2">
        {prev ? (
          <Button variant="outline" onClick={() => navigate(`/agriculture/books/${id}/chapter/${prev.id}`)}>
            <ChevronLeft className="mr-1.5 h-4 w-4" /> Ch. {prev.chapter_number}
          </Button>
        ) : <span />}
        {next ? (
          <Button onClick={() => navigate(`/agriculture/books/${id}/chapter/${next.id}`)}>
            Ch. {next.chapter_number} <ChevronRight className="ml-1.5 h-4 w-4" />
          </Button>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">
            <Check className="h-4 w-4" /> You finished this book
          </div>
        )}
      </div>

      <Dialog open={bmOpen} onOpenChange={setBmOpen}>
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader><DialogTitle>Bookmark this chapter</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Add an optional note for this bookmark.</p>
            <Textarea value={bmNote} onChange={(e) => setBmNote(e.target.value)} rows={3} placeholder="Note…" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBmOpen(false)}>Cancel</Button>
            <Button onClick={handleBookmark}><BookMarked className="mr-1.5 h-4 w-4" /> Save bookmark</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}