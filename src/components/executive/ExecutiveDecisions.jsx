import React from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { ListChecks, Clock, AlertTriangle } from "lucide-react";

// Executive decision view — prepared UI/data model. Decisions are surfaced from
// real critical / overdue / open tasks. No artificial approval engine is added.
export default function ExecutiveDecisions({ decisions }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
        Section 7 · Tasks / Decisions
      </h2>
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center gap-2 text-sm">
          <ListChecks className="h-4 w-4 text-muted-foreground" />
          <span className="font-semibold text-foreground">{decisions.length} item{decisions.length === 1 ? "" : "s"} requiring attention</span>
        </div>
        {decisions.length === 0 ? (
          <p className="text-xs text-muted-foreground">No critical or overdue tasks. Operational flow is on track.</p>
        ) : (
          <ul className="space-y-2">
            {decisions.slice(0, 8).map((d) => (
              <li key={d.id} className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{d.title}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {d.reason} · {d.module || "general"}{d.due_date ? ` · due ${d.due_date}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {d.overdue && <AlertTriangle className="h-4 w-4 text-warning" />}
                  <Badge variant={d.priority === "critical" ? "destructive" : "warning"} className="capitalize">{d.priority}</Badge>
                  <Link to="/tasks" className="text-xs text-primary hover:underline">Open</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-[11px] text-muted-foreground">
          A formal approvals / follow-up engine is prepared, not yet implemented — decisions here are real critical or overdue tasks.
        </p>
      </div>
    </section>
  );
}