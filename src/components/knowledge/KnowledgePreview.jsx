import React from "react";
import ReactMarkdown from "react-markdown";
import KnowledgeStatusBadge from "./KnowledgeStatusBadge";
import KnowledgeSourcePanel from "./KnowledgeSourcePanel";
import { categoryLabel } from "@/lib/knowledgeCategories";

// Read-only preview of a knowledge record exactly as a reader would see it.
export default function KnowledgePreview({ record }) {
  if (!record) return null;
  return (
    <article className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <KnowledgeStatusBadge status={record.status} />
          {record.featured && <span className="text-[11px] font-semibold text-primary">Featured</span>}
        </div>
        <h1 className="font-display text-2xl font-extrabold text-foreground">{record.title || "Untitled"}</h1>
        {record.summary && <p className="text-sm text-muted-foreground">{record.summary}</p>}
        <p className="text-[11px] text-muted-foreground">
          {categoryLabel(record.category)}
          {record.crop ? ` · ${record.crop}` : ""}
          {record.livestock ? ` · ${record.livestock}` : ""}
          {record.language ? ` · ${record.language.toUpperCase()}` : ""}
        </p>
      </header>

      {record.content ? (
        <div className="prose prose-sm max-w-none text-foreground prose-headings:font-display prose-headings:text-foreground prose-a:text-primary prose-strong:text-foreground">
          <ReactMarkdown>{record.content}</ReactMarkdown>
        </div>
      ) : record.description ? (
        <p className="text-sm text-foreground">{record.description}</p>
      ) : (
        <p className="text-sm italic text-muted-foreground">No content yet.</p>
      )}

      {record.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {record.tags.map((t) => (
            <span key={t} className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">#{t}</span>
          ))}
        </div>
      )}

      <KnowledgeSourcePanel
        source={record.source}
        sourceUrl={record.source_url}
        reviewedBy={record.reviewed_by}
        reviewedAt={record.reviewed_at}
        lastReviewed={record.last_reviewed}
      />
    </article>
  );
}