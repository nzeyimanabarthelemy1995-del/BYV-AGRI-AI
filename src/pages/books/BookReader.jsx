import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { getBook, listChapters } from "@/lib/bookService";
import { resolveAccess, ACCESS_REASON_LABEL, getProgress } from "@/lib/readingService";
import { canAccessContent, ACCESS_REASON_LABEL as COMMERCE_ACCESS_LABEL } from "@/lib/accessService";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Loader2, Play, BookOpen, Lock } from "lucide-react";

// /:id/read — resolves access and routes the reader to the right chapter
// (continue-reading chapter if any, else the first published chapter). If the
// user lacks access, shows the access gate instead of the content.
export default function BookReader() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [progress, setProgress] = useState(null);
  const [access, setAccess] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const b = await getBook(id);
        const ch = await listChapters(id, { onlyPublished: true });
        const acc = await canAccessContent(user, "book", id, { book: b }).catch(() => resolveAccess(user, b));
        const pr = user?.id ? await getProgress(user, id) : null;
        if (!active) return;
        setBook(b); setChapters(ch); setAccess(acc); setProgress(pr);

        if (acc.canRead && ch.length > 0) {
          const next = pr?.chapter_id && ch.find((c) => c.id === pr.chapter_id)
            ? pr.chapter_id
            : ch[0].id;
          navigate(`/agriculture/books/${id}/chapter/${next}`, { replace: true });
        }
      } catch {
        // handled by access gate
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  if (!access?.canRead) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
        <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Books", to: "/agriculture/books" }, { label: book?.title || "Book" }]} />
        <PageHeader title={book?.title || "Book"} />
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-warning/15 text-warning"><Lock className="h-7 w-7" /></div>
          <p className="text-sm text-foreground">{COMMERCE_ACCESS_LABEL[access?.reason] || ACCESS_REASON_LABEL[access?.reason] || "Access required."}</p>
          {book?.visibility === "purchase" && (
            <p className="text-xs text-muted-foreground">
              {access?.reason === "purchase_required" ? "Purchase is required to read this book." : "Purchase unavailable — payment integration pending."}
            </p>
          )}
          <Button variant="outline" asChild>
            <Link to={`/agriculture/books/${id}`}>Back to book</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (chapters.length === 0) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
        <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Books", to: "/agriculture/books" }, { label: book?.title || "Book" }]} />
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center">
          <BookOpen className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No published chapters yet. Check back later.</p>
          <Button variant="outline" asChild><Link to={`/agriculture/books/${id}`}>Back to book</Link></Button>
        </div>
      </div>
    );
  }

  // Redirect normally handled above; this is a fallback.
  return (
    <div className="flex items-center justify-center py-20 text-muted-foreground">
      <Button onClick={() => navigate(`/agriculture/books/${id}/chapter/${chapters[0].id}`)}>
        <Play className="mr-1.5 h-4 w-4" /> Start reading
      </Button>
    </div>
  );
}