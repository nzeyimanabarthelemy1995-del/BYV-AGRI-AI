import React from "react";
import { Badge } from "@/components/ui/badge";
import { KNOWLEDGE_STATUS, BOOK_STATUS } from "@/lib/knowledgeCategories";

const KNOWLEDGE_TONE = {
  draft: "bg-muted text-muted-foreground",
  review: "bg-warning/15 text-warning",
  published: "bg-primary/15 text-primary",
  archived: "bg-muted text-muted-foreground",
};

const BOOK_TONE = {
  draft: "bg-muted text-muted-foreground",
  review: "bg-warning/15 text-warning",
  approved: "bg-chart-4/15 text-chart-4",
  published: "bg-primary/15 text-primary",
  archived: "bg-muted text-muted-foreground",
};

// Renders a publishing-workflow status badge for either knowledge or books.
export default function KnowledgeStatusBadge({ status, kind = "knowledge" }) {
  const list = kind === "book" ? BOOK_STATUS : KNOWLEDGE_STATUS;
  const tone = kind === "book" ? BOOK_TONE : KNOWLEDGE_TONE;
  const label = list.find((s) => s.value === status)?.label || status || "—";
  return <Badge className={tone[status] || "bg-muted text-muted-foreground"}>{label}</Badge>;
}