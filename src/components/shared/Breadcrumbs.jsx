import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

// Lightweight breadcrumb trail. `items` = [{ label, to? }] — last item is the
// current page (rendered as plain text). Pass `items` from the page.
export default function Breadcrumbs({ items, className }) {
  if (!items?.length) return null;
  return (
    <nav aria-label="Breadcrumb" className={cn("flex flex-wrap items-center gap-1 text-xs text-muted-foreground", className)}>
      {items.map((it, i) => {
        const last = i === items.length - 1;
        return (
          <React.Fragment key={i}>
            {i > 0 && <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground/60" />}
            {last || !it.to ? (
              <span className={cn(last && "font-medium text-foreground")}>{it.label}</span>
            ) : (
              <Link to={it.to} className="transition-colors hover:text-foreground">
                {it.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}