import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { listPublishedBooks, createBook } from "@/lib/bookService";
import BookCard from "@/components/books/BookCard";
import BookFilters from "@/components/books/BookFilters";
import BookForm from "@/components/books/BookForm";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { BookOpen, Plus, Loader2 } from "lucide-react";

export default function BooksLibrary() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [language, setLanguage] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await listPublishedBooks({ category, language, limit: 100 });
      setBooks(res);
    } catch {
      setBooks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [category, language]);

  const filtered = search.trim()
    ? books.filter((b) => `${b.title} ${b.subtitle || ""} ${b.author_name || ""}`.toLowerCase().includes(search.toLowerCase()))
    : books;

  const handleCreate = async (data) => {
    const created = await createBook(user, data);
    setCreateOpen(false);
    navigate(`/agriculture/books/${created.id}`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Books" }]} />
      <PageHeader title="Agricultural Books" subtitle="Read published agricultural books. Free books are open to all; subscription and purchase books respect your access.">
        <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New book</Button>
      </PageHeader>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : books.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No published books yet"
          description="Published agricultural books will appear here. Authors can create drafts and submit them for review. No fictional books are generated automatically."
          action={<Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New book</Button>}
        />
      ) : (
        <>
          <BookFilters
            search={search} onSearch={setSearch}
            category={category} onCategory={setCategory}
            language={language} onLanguage={setLanguage}
          />
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">No books match your filters.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filtered.map((b) => <BookCard key={b.id} book={b} />)}
            </div>
          )}
        </>
      )}

      <BookForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} />
    </div>
  );
}