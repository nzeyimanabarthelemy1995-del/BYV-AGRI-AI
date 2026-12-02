import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { searchBooks, searchChapters } from "@/lib/bookService";
import { searchKnowledge } from "@/lib/knowledgeService";
import { KNOWLEDGE_CATEGORIES, categoryLabel } from "@/lib/knowledgeCategories";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Input } from "@/components/ui/input";
import { Search, Loader2, BookOpen, Sprout, FileText, Layers } from "lucide-react";

// Global agriculture search across real records only: knowledge, books,
// chapters, crops and livestock. No fabricated results.
export default function AgricultureSearch() {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const run = async (q) => {
    const query = q.trim();
    if (!query) { setResults(null); return; }
    setLoading(true);
    try {
      const [knowledge, books, chapters, crops, livestock] = await Promise.all([
        searchKnowledge(query), searchBooks(query), searchChapters(query),
        base44.entities.Crop.filter({ crop_name: { $regex: query, $options: "i" }, status: "active" }, { limit: 10, fields: ["crop_name", "variety", "growth_stage"] }).then((r) => r?.items || []).catch(() => []),
        base44.entities.Livestock.filter({ species: { $regex: query, $options: "i" }, status: "active" }, { limit: 10, fields: ["species", "breed", "group_name"] }).then((r) => r?.items || []).catch(() => []),
      ]);
      setResults({ knowledge, books, chapters, crops, livestock });
    } catch {
      setResults({ knowledge: [], books: [], chapters: [], crops: [], livestock: [] });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { run(term); }, [term]);

  const total = results ? (results.knowledge.length + results.books.length + results.chapters.length + results.crops.length + results.livestock.length) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Search" }]} />
      <PageHeader title="Agriculture Search" subtitle="Search knowledge, books, chapters, crops and livestock across real records." />

      <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search…" className="h-7 border-0 bg-transparent px-0 focus-visible:ring-0" autoFocus />
      </div>

      {!term.trim() ? (
        <EmptyState icon={Search} title="Search agricultural content" description="Type to search knowledge articles, books, chapters, crops and livestock. Results use real database records only." />
      ) : loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : total === 0 ? (
        <EmptyState icon={Search} title="No results" description={`No records matched "${term}".`} />
      ) : (
        <div className="space-y-6">
          {results.knowledge.length > 0 && (
            <Group icon={Sprout} title="Knowledge">
              {results.knowledge.map((k) => (
                <Link key={k.id} to={`/agriculture/knowledge/${k.id}/edit`} className="block rounded-lg border border-border bg-card px-3 py-2 hover:bg-accent/30">
                  <p className="text-sm font-medium text-foreground">{k.title}</p>
                  <p className="text-[11px] text-muted-foreground">{categoryLabel(k.category)}{k.crop ? ` · ${k.crop}` : ""}</p>
                  {k.summary && <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{k.summary}</p>}
                </Link>
              ))}
            </Group>
          )}
          {results.books.length > 0 && (
            <Group icon={BookOpen} title="Books">
              {results.books.map((b) => (
                <Link key={b.id} to={`/agriculture/books/${b.id}`} className="block rounded-lg border border-border bg-card px-3 py-2 hover:bg-accent/30">
                  <p className="text-sm font-medium text-foreground">{b.title}{b.subtitle ? ` — ${b.subtitle}` : ""}</p>
                  <p className="text-[11px] text-muted-foreground">{b.author_name || "Unknown"} · {categoryLabel(b.category)}</p>
                </Link>
              ))}
            </Group>
          )}
          {results.chapters.length > 0 && (
            <Group icon={FileText} title="Chapters">
              {results.chapters.map((c) => (
                <Link key={c.id} to={`/agriculture/books/${c.book_id}/chapter/${c.id}`} className="block rounded-lg border border-border bg-card px-3 py-2 hover:bg-accent/30">
                  <p className="text-sm font-medium text-foreground">Ch. {c.chapter_number}: {c.title}</p>
                  {c.summary && <p className="text-[11px] text-muted-foreground line-clamp-1">{c.summary}</p>}
                </Link>
              ))}
            </Group>
          )}
          {results.crops.length > 0 && (
            <Group icon={Sprout} title="Crops">
              {results.crops.map((c) => (
                <Link key={c.id} to="/crops" className="block rounded-lg border border-border bg-card px-3 py-2 hover:bg-accent/30">
                  <p className="text-sm font-medium text-foreground">{c.crop_name}{c.variety ? ` (${c.variety})` : ""}</p>
                  <p className="text-[11px] text-muted-foreground">Stage: {c.growth_stage || "—"}</p>
                </Link>
              ))}
            </Group>
          )}
          {results.livestock.length > 0 && (
            <Group icon={Layers} title="Livestock">
              {results.livestock.map((l) => (
                <Link key={l.id} to="/livestock" className="block rounded-lg border border-border bg-card px-3 py-2 hover:bg-accent/30">
                  <p className="text-sm font-medium text-foreground">{l.species}{l.breed ? ` · ${l.breed}` : ""}</p>
                  {l.group_name && <p className="text-[11px] text-muted-foreground">{l.group_name}</p>}
                </Link>
              ))}
            </Group>
          )}
        </div>
      )}
    </div>
  );
}

function Group({ icon: Icon, title, children }) {
  return (
    <section className="space-y-1.5">
      <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
        <Icon className="h-4 w-4 text-primary" /> {title}
      </h2>
      <div className="space-y-1.5">{children}</div>
    </section>
  );
}