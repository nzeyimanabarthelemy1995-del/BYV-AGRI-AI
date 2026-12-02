import React from "react";
import { AlertTriangle, HeartPulse, Boxes, ListChecks, Bell } from "lucide-react";
import { cn } from "@/lib/utils";

const SEVERITY = {
  critical: "border-destructive/40 bg-destructive/10 text-destructive",
  high: "border-warning/40 bg-warning/10 text-warning",
  medium: "border-border bg-card text-foreground",
};

// Executive Alert Center — derived ONLY from real database records. No fake AI.
export default function ExecutiveAlerts({ alerts }) {
  const groups = [
    { type: "Critical", icon: AlertTriangle, items: alerts.filter((a) => a.kind === "critical") },
    { type: "Health", icon: HeartPulse, items: alerts.filter((a) => a.kind === "health") },
    { type: "Inventory", icon: Boxes, items: alerts.filter((a) => a.kind === "inventory") },
    { type: "Task overdue", icon: ListChecks, items: alerts.filter((a) => a.kind === "task_overdue") },
  ];
  const total = groups.reduce((s, g) => s + g.items.length, 0);

  return (
    <section>
      <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
        Section 9 · Executive Alert Center
      </h2>
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-2 text-sm">
          <Bell className="h-4 w-4 text-muted-foreground" />
          <span className="font-semibold text-foreground">{total} active alert{total === 1 ? "" : "s"}</span>
          <span className="text-xs text-muted-foreground">· derived from real records</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {groups.map((g) => (
            <div key={g.type} className="rounded-lg border border-border bg-background p-3">
              <div className="mb-2 flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                <g.icon className="h-3.5 w-3.5" /> {g.type} · {g.items.length}
              </div>
              {g.items.length === 0 ? (
                <p className="text-xs text-muted-foreground">No active alerts.</p>
              ) : (
                <ul className="space-y-2">
                  {g.items.slice(0, 5).map((a, i) => (
                    <li key={i} className={cn("rounded-md border px-3 py-2 text-xs", SEVERITY[a.severity] || SEVERITY.medium)}>
                      <p className="font-medium">{a.message}</p>
                      {a.context && <p className="mt-0.5 text-[10px] opacity-80">{a.context}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-muted-foreground">
          AI Alerts and System Alerts require a connected AI / monitoring backend — integration pending. No alerts are fabricated.
        </p>
      </div>
    </section>
  );
}