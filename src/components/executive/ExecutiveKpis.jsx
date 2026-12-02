import React from "react";
import { cn } from "@/lib/utils";

const toneClass = {
  default: "text-foreground",
  primary: "text-primary",
  warning: "text-warning",
  destructive: "text-destructive",
};

export default function ExecutiveKpis({ items }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
        Section 1 · Executive KPI Overview
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {items.map((k) => (
          <div key={k.label} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
              {k.icon && <k.icon className="h-3.5 w-3.5" />} {k.label}
            </div>
            <p className={cn("mt-1 text-2xl font-bold tabular-nums", toneClass[k.tone] || toneClass.default)}>
              {k.pending ? "—" : k.value}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              {k.pending ? "Data integration pending" : k.sub || "\u00A0"}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}