import React from "react";
import { useLocation } from "react-router-dom";
import { findNavByPath, getBreadcrumbsForPath } from "@/lib/navigation";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Construction, Sparkles } from "lucide-react";

// Generic placeholder shell for not-yet-built modules. Resolves the friendly
// module label + navigation path from the centralized navigation config.
// Shows "Coming Soon" status — no fake business data, no fake CRUD.
export default function ModulePlaceholder() {
  const location = useLocation();
  const item = findNavByPath(location.pathname);
  const label = item?.label || "Module";
  const crumbs = getBreadcrumbsForPath(location.pathname);

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
      <Breadcrumbs items={crumbs} />
      <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-warning/15 text-warning">
          <Construction className="h-7 w-7" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-foreground">{label}</h1>
        <div className="mt-2 flex items-center justify-center gap-2">
          <Badge variant="secondary" className="bg-warning/15 text-warning">
            <Sparkles className="mr-1 h-3 w-3" /> Coming Soon
          </Badge>
        </div>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
          This module is part of the BYV AGRI AI roadmap and will be implemented in an upcoming phase.
          No functionality is available yet — no demo data is shown here.
        </p>
        <p className="mt-4 text-[11px] text-muted-foreground">
          Status: <span className="font-medium text-muted-foreground/80">Placeholder</span> · Path: <span className="font-mono">{location.pathname}</span>
        </p>
      </div>
    </div>
  );
}