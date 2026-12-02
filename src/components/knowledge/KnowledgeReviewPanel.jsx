import React from "react";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Eye, SendHorizontal, Archive } from "lucide-react";

// Review/publish action panel. Shown to authorized reviewers/admins only —
// the page gates visibility. Each action is audited by the service layer.
export default function KnowledgeReviewPanel({
  record, canReview, canPublish,
  onSubmitReview, onApprove, onPublish, onArchive, busy,
}) {
  if (!canReview && !canPublish) return null;
  const status = record?.status;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <ShieldCheck className="h-4 w-4 text-primary" /> Publishing workflow
      </div>
      <div className="flex flex-wrap gap-2">
        {status === "draft" && canReview && (
          <Button size="sm" variant="outline" disabled={busy} onClick={onSubmitReview}>
            <SendHorizontal className="mr-1.5 h-4 w-4" /> Submit for review
          </Button>
        )}
        {status === "review" && canPublish && (
          <>
            <Button size="sm" variant="outline" disabled={busy} onClick={onApprove}>
              <Eye className="mr-1.5 h-4 w-4" /> Mark reviewed
            </Button>
            <Button size="sm" disabled={busy} onClick={onPublish}>
              <ShieldCheck className="mr-1.5 h-4 w-4" /> Publish
            </Button>
          </>
        )}
        {status === "published" && canPublish && (
          <Button size="sm" variant="outline" disabled={busy} onClick={onArchive}>
            <Archive className="mr-1.5 h-4 w-4" /> Archive
          </Button>
        )}
      </div>
      {status === "published" && (
        <p className="text-[11px] text-muted-foreground">
          This record is publicly visible. Archive to remove it from discovery without deleting it.
        </p>
      )}
    </div>
  );
}