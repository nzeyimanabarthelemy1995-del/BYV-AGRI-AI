import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import {
  listMyProgress, listBookmarkedBooks,
} from "@/lib/readingService";
import { listMyBooks, getBook } from "@/lib/bookService";
import BookCard from "@/components/books/BookCard";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { BookOpen, Library, BookMarked, CheckCircle2, History, ChevronRight, PenLine } from "lucide-react";

// Hydrate a list of book ids into BookCards (parallel, best-effort).
async function hydrateBooks(ids) {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  const results = await Promise.all(unique.map((id) => getBook(id).catch(() => null)));
  return results.filter(Boolean);
}

export default function MyLibrary() {
  const { user } = useAuth();
  const [progress, setProgress] = useState([]);
  const [continueBooks, setContinueBooks] = useState([]);
  const [completedBooks, setCompletedBooks] = useState([]);
  const [myBooks, setMyBooks] = useState([]);
  const [bookmarkIds, setBookmarkIds] = useState([]);
  const [bookmarkedBooks, setBookmarkedBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!user?.id) return;
      try {
        const [prog, mine, marks] = await Promise.all([
          listMyProgress(user), listMyBooks(user), listBookmarkedBooks(user),
        ]);
        if (!active) return;
        setProgress(prog || []);
        setMyBooks(mine || []);
        setBookmarkIds((marks || []).map((m) => m.book_id));
        const cont = (prog || []).filter((p) => !p.completed && (p.progress_percent || 0) > 0);
        const done = (prog || []).filter((p) => p.completed);
        setContinueBooks(await hydrateBooks(cont.map((p) => p.book_id)));
        setCompletedBooks(await hydrateBooks(done.map((p) => p.book_id)));
        setBookmarkedBooks(await hydrateBooks((marks || []).map((m) => m.book_id)));
      } catch {
        // non-fatal
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [user?.id]);

  const recentlyRead = [...progress]
    .sort((a, b) => new Date(b.last_read_at || 0) - new Date(a.last_read_at || 0))
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "My Library" }]} />
      <PageHeader title="My Library" subtitle="Continue reading, your books, bookmarks and completed reads." />

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <>
          <Section title="Continue reading" icon={History} empty="No books in progress yet.">
            {continueBooks.length > 0 && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {continueBooks.map((b) => (
                  <Link key={b.id} to={`/agriculture/books/${b.id}/read`} className="rounded-xl border border-border bg-card p-3 hover:border-primary/50">
                    <p className="font-display font-bold text-foreground line-clamp-1">{b.title}</p>
                    <p className="text-[11px] text-muted-foreground">{b.author_name || "Unknown"}</p>
                    <div className="mt-2 flex items-center gap-1 text-xs text-primary">Continue <ChevronRight className="h-3 w-3" /></div>
                  </Link>
                ))}
              </div>
            )}
          </Section>

          <Section title="My books" icon={PenLine} empty="You haven't authored any books yet. Create one from the Books library.">
            {myBooks.length > 0 && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {myBooks.map((b) => <BookCard key={b.id} book={b} />)}
              </div>
            )}
          </Section>

          <Section title="Bookmarked books" icon={BookMarked} empty="No bookmarks yet. Bookmark a chapter while reading.">
            {bookmarkedBooks.length > 0 && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {bookmarkedBooks.map((b) => <BookCard key={b.id} book={b} />)}
              </div>
            )}
          </Section>

          <Section title="Recently read" icon={BookOpen} empty="No reading activity yet.">
            {recentlyRead.length > 0 && (
              <ul className="space-y-1.5">
                {recentlyRead.map((p) => (
                  <li key={p.id}>
                    <Link to={`/agriculture/books/${p.book_id}`} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm hover:bg-accent/30">
                      <span className="truncate text-foreground">{p.book_id}</span>
                      <span className="text-[11px] text-muted-foreground">{p.progress_percent || 0}%</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Completed books" icon={CheckCircle2} empty="No completed books yet.">
            {completedBooks.length > 0 && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {completedBooks.map((b) => <BookCard key={b.id} book={b} />)}
              </div>
            )}
          </Section>

          {continueBooks.length === 0 && myBooks.length === 0 && bookmarkedBooks.length === 0 && completedBooks.length === 0 && (
            <EmptyState
              icon={Library}
              title="Your library is empty"
              description="Start reading from the books library, or author your own book. No books are generated automatically."
              action={<Link to="/agriculture/books" className="text-sm text-primary hover:underline">Browse books</Link>}
            />
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, icon: Icon, empty, children }) {
  const hasContent = children && children.props && (Array.isArray(children.props.children) ? children.props.children.length : true);
  return (
    <section className="space-y-2">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
        <Icon className="h-5 w-5 text-primary" /> {title}
      </h2>
      {hasContent ? children : <p className="rounded-lg border border-dashed border-border bg-card/50 p-4 text-xs text-muted-foreground">{empty}</p>}
    </section>
  );
}