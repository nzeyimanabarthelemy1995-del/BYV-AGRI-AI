import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { logAudit } from "@/lib/audit";
import { isPlatformAdmin } from "@/lib/access";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import KnowledgeForm, { CATEGORIES, REVIEW_STATUS } from "@/components/agriculture/KnowledgeForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Pencil, Trash2, Loader2, ShieldAlert } from "lucide-react";

const CAT_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]));
const STATUS_LABEL = Object.fromEntries(REVIEW_STATUS.map((s) => [s.value, s.label]));
const STATUS_TONE = {
  draft: "bg-muted text-muted-foreground",
  pending_review: "bg-warning/15 text-warning",
  reviewed: "bg-chart-4/15 text-chart-4",
  published: "bg-primary/15 text-primary",
};

export default function AgricultureKnowledge() {
  const { user } = useAuth();
  const admin = isPlatformAdmin(user);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await base44.entities.AgricultureKnowledge.list("-created_date", 300);
      setRecords(res || []);
    } catch (err) {
      setError(err?.message || "Could not load knowledge records.");
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (category !== "all" && r.category !== category) return false;
      if (!q) return true;
      return [r.title, r.crop, r.description].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
  }, [records, search, category]);

  const handleCreate = async (data) => {
    const created = await base44.entities.AgricultureKnowledge.create(data);
    await logAudit({ user, action: "knowledge.create", resource: "AgricultureKnowledge", resource_id: created.id });
    setCreateOpen(false);
    await load();
  };
  const handleUpdate = async (data) => {
    const updated = await base44.entities.AgricultureKnowledge.update(editTarget.id, data);
    await logAudit({ user, action: "knowledge.update", resource: "AgricultureKnowledge", resource_id: updated.id });
    setEditTarget(null);
    await load();
  };
  const handleDelete = async () => {
    await base44.entities.AgricultureKnowledge.delete(toDelete.id);
    await logAudit({ user, action: "knowledge.delete", resource: "AgricultureKnowledge", resource_id: toDelete.id });
    setToDelete(null);
    await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Crop Knowledge" }]} />
      <PageHeader title="Crop Knowledge" subtitle="Reviewed agricultural practices and crop-specific guidance. Every record is clearly labelled by review status and source.">
        {admin && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New record</Button>}
      </PageHeader>

      {!admin && (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
          <ShieldAlert className="h-4 w-4 text-warning" />
          Only platform administrators can author knowledge records. You can browse and search.
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : records.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No knowledge records yet"
          description="Agricultural knowledge will be authored by administrators and reviewed experts. No fabricated claims are shown. Check back once records are published."
          action={admin && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New record</Button>}
        />
      ) : (
        <>
          <SearchFilterBar search={search} onSearch={setSearch} searchPlaceholder="Search knowledge…">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              aria-label="Category"
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </SearchFilterBar>

          <div className="space-y-3">
            {filtered.map((r) => (
              <article key={r.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-foreground">{r.title}</h3>
                    <p className="text-[11px] text-muted-foreground">
                      {r.crop ? `${r.crop} · ` : ""}{CAT_LABEL[r.category] || r.category}
                      {r.country ? ` · ${r.country}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={STATUS_TONE[r.review_status] || "bg-muted text-muted-foreground"}>
                      {STATUS_LABEL[r.review_status] || r.review_status}
                    </Badge>
                    {admin && (
                      <>
                        <Button size="icon" variant="ghost" onClick={() => setEditTarget(r)} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => setToDelete(r)} aria-label="Delete"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </>
                    )}
                  </div>
                </div>
                {r.description && <p className="mt-2 text-sm text-muted-foreground">{r.description}</p>}
                {(r.steps?.length > 0 || r.requirements?.length > 0 || r.risks?.length > 0) && (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {r.steps?.length > 0 && <ListBlock title="Steps" items={r.steps} />}
                    {r.requirements?.length > 0 && <ListBlock title="Requirements" items={r.requirements} />}
                    {r.risks?.length > 0 && <ListBlock title="Risks" items={r.risks} />}
                  </div>
                )}
                {r.source && (
                  <p className="mt-3 text-[11px] text-muted-foreground">
                    Source: {r.source}
                    {r.last_reviewed ? ` · Last reviewed ${r.last_reviewed}` : ""}
                  </p>
                )}
              </article>
            ))}
            {filtered.length === 0 && <p className="py-8 text-center text-xs text-muted-foreground">No records match your filters.</p>}
          </div>
        </>
      )}

      <KnowledgeForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} />
      {editTarget && (
        <KnowledgeForm open={!!editTarget} onOpenChange={(o) => !o && setEditTarget(null)} onSubmit={handleUpdate} initial={editTarget} />
      )}
      <ConfirmDialog
        open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete knowledge record" description="This permanently removes the record. This action cannot be undone."
        confirmLabel="Delete" destructive onConfirm={handleDelete}
      />
    </div>
  );
}

function ListBlock({ title, items }) {
  return (
    <div className="rounded-lg border border-border bg-background/50 p-3">
      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      <ul className="list-disc space-y-0.5 pl-4 text-xs text-foreground">
        {items.map((s, i) => <li key={i}>{s}</li>)}
      </ul>
    </div>
  );
}