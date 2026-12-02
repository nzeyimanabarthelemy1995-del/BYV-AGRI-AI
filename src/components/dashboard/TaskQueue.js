import React from "react";
import { cn } from "@/lib/utils";
import { ListChecks, CheckCircle2, Circle } from "lucide-react";

const priorityStyles = {
  low: "text-muted-foreground",
  medium: "text-primary",
  high: "text-warning",
  critical: "text-destructive",
};

export default function TaskQueue({ tasks, loading, onToggle }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <ListChecks className="h-4.5 w-4.5" />
          </div>
          <h2 className="font-display text-sm font-bold text-foreground">Task Execution Queue</h2>
        </div>
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{loading ? "…" : `${tasks.length} tasks`}</span>
      </div>
      <div className="mt-4 space-y-2">
        {loading && <p className="py-4 text-center text-xs text-muted-foreground">Loading tasks…</p>}
        {!loading && tasks.length === 0 && (
          <p className="py-4 text-center text-xs text-muted-foreground">No tasks yet. Create one from the Tasks module.</p>
        )}
        {!loading && tasks.slice(0, 6).map((t) => {
          const done = t.status === "completed" || t.status === "verified";
          return (
            <button
              key={t.id}
              onClick={() => onToggle?.(t)}
              className="flex w-full items-center gap-3 rounded-lg border border-border bg-background/50 px-3 py-2.5 text-left hover:border-primary/40"
            >
              {done ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
              ) : (
                <Circle className={cn("h-5 w-5 shrink-0", priorityStyles[t.priority] || "text-muted-foreground")} />
              )}
              <div className="min-w-0 flex-1">
                <p className={cn("truncate text-sm font-medium", done && "text-muted-foreground line-through")}>{t.title}</p>
                {t.due_date && <p className="text-[11px] text-muted-foreground">Due {t.due_date}</p>}
              </div>
              <span className={cn("shrink-0 text-[10px] font-bold uppercase tracking-wide", priorityStyles[t.priority])}>
                {t.priority}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}