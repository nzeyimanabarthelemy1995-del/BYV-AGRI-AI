import React from "react";
import { ExternalLink } from "lucide-react";

// Displays the source attribution for a knowledge record or book. Never
// invents URLs — only renders source_url when one was actually entered.
export default function KnowledgeSourcePanel({ source, sourceUrl, reviewedBy, reviewedAt, lastReviewed }) {
  const hasAny = source || sourceUrl || reviewedBy || reviewedAt || lastReviewed;
  if (!hasAny) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card/50 p-3 text-xs text-muted-foreground">
        No source attribution yet. A source citation is required before publishing.
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-border bg-card/50 p-3 text-xs space-y-1">
      {source && (
        <p className="text-foreground">
          <span className="font-semibold text-muted-foreground">Source:</span> {source}
        </p>
      )}
      {sourceUrl && (
        <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
          View source <ExternalLink className="h-3 w-3" />
        </a>
      )}
      {reviewedBy && (
        <p className="text-muted-foreground">Reviewed by {reviewedBy}{reviewedAt ? ` · ${new Date(reviewedAt).toLocaleDateString()}` : ""}</p>
      )}
      {lastReviewed && (
        <p className="text-muted-foreground">Last reviewed: {lastReviewed}</p>
      )}
    </div>
  );
}