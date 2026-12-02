import React from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { bookVisibilityLabel } from "@/lib/knowledgeCategories";
import { BookOpen, Lock } from "lucide-react";

// Small access requirement badge for library cards and book detail.
export default function BookAccessBadge({ visibility }) {
  const label = bookVisibilityLabel(visibility);
  const tone =
    visibility === "free" ? "bg-primary/15 text-primary"
    : visibility === "subscription" ? "bg-chart-4/15 text-chart-4"
    : "bg-warning/15 text-warning";
  return (
    <Badge className={tone}>
      {visibility === "free" ? <BookOpen className="mr-1 h-3 w-3" /> : <Lock className="mr-1 h-3 w-3" />}
      {label}
    </Badge>
  );
}