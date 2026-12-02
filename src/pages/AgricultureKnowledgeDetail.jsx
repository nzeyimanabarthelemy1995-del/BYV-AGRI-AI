import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, ArrowLeft, Loader2, ShieldAlert } from "lucide-react";
import { CATEGORIES, REVIEW_STATUS } from "@/components/agriculture/KnowledgeForm";

const CAT_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]));
const STATUS_LABEL = Object.fromEntries(REVIEW_STATUS.map((s) => [s.value, s.label]));
const STATUS_TONE = {
  draft: "bg-muted text-muted-foreground",
  pending_review: "bg-warning/15 text-warning",
  reviewed: "bg-chart-4/15 text-chart-4",
  published: "bg-primary/15 text-primary",
};

export default function AgricultureKnowledgeDetail() {
  const { id } = useParams();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const r = await base44.entities.AgricultureKnowledge.get(id);
        if (active) setRecord(r);
      } catch (e) {
        if (active) setError(e?.message || "Record not found.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="flex items-center justify-center py-24 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (error || !record) return (
    <div className="mx-auto max-w-2xl space-y-4 p-6">
      <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Crop Knowledge", to: "/agriculture/knowledge" }]} />
      <p className="text-sm text-destructive">{error || "Record not found."}</p>
      <Button variant="outline" asChild><Link to="/agriculture/knowledge"><ArrowLeft className="mr-1.5 h-4 w-4" /> Back to knowledge</Link></Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Crop Knowledge", to: "/agriculture/knowledge" }, { label: record.title }]} />

      <Button variant="ghost" size="sm" asChild className="mb-1"><Link to="/agriculture/knowledge"><ArrowLeft className="mr-1.5 h-4 w-4" /> Back</Link></Button>

      <article className="rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-foreground">{record.title}</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {record.crop ? `${record.crop} · ` : ""}{CAT_LABEL[record.category] || record.category}
              {record.country ? ` · ${record.country}` : ""}
              {record.language ? ` · ${record.language.toUpperCase()}` : ""}
            </p>
          </div>
          <Badge className={STATUS_TONE[record.review_status] || "bg-muted text-muted-foreground"}>
            {STATUS_LABEL[record.review_status] || record.review_status}
          </Badge>
        </div>

        {record.description && <p className="mt-4 text-sm text-foreground">{record.description}</p>}

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Season" value={record.season} />
          <Field label="Soil" value={record.soil} />
          <Field label="Water" value={record.water} />
          <Field label="Fertilizer" value={record.fertilizer} />
          <Field label="Pests" value={record.pests} />
          <Field label="Diseases" value={record.diseases} />
          <Field label="Prevention" value={record.prevention} />
          <Field label="Harvest" value={record.harvest} />
          <Field label="Post-harvest" value={record.post_harvest} />
        </div>

        {record.steps?.length > 0 && <ListBlock title="Steps" items={record.steps} />}
        {record.requirements?.length > 0 && <ListBlock title="Requirements" items={record.requirements} />}
        {record.risks?.length > 0 && <ListBlock title="Risks" items={record.risks} />}

        <div className="mt-5 rounded-lg border border-border bg-background/50 p-3 text-xs text-muted-foreground">
          <p><span className="font-semibold text-foreground">Source:</span> {record.source || "Source not provided"}</p>
          {record.last_reviewed && <p className="mt-1">Last reviewed: {record.last_reviewed}</p>}
          {!record.source && (
            <p className="mt-2 flex items-center gap-1.5 text-warning"><ShieldAlert className="h-3.5 w-3.5" /> No source attribution is available for this record.</p>
          )}
        </div>
      </article>
    </div>
  );
}

function Field({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm text-foreground">{value}</p>
    </div>
  );
}

function ListBlock({ title, items }) {
  return (
    <div className="mt-4 rounded-lg border border-border bg-background/50 p-3">
      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      <ul className="list-disc space-y-0.5 pl-4 text-xs text-foreground">
        {items.map((s, i) => <li key={i}>{s}</li>)}
      </ul>
    </div>
  );
}