import React from "react";
import { Badge } from "@/components/ui/badge";

const TONE = {
  draft: "secondary",
  pending_review: "warning",
  published: "default",
  rejected: "destructive",
  archived: "secondary",
  sold_out: "secondary",
};

export default function ListingStatusBadge({ status }) {
  return <Badge variant={TONE[status] || "secondary"}>{status?.replace("_", " ") || "—"}</Badge>;
}