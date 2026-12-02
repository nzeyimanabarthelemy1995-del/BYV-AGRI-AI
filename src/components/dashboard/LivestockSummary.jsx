import React from "react";
import { cn } from "@/lib/utils";
import { PawPrint, Syringe, Wheat } from "lucide-react";

const healthDot = { healthy: "bg-primary", observation: "bg-warning", treatment: "bg-warning", critical: "bg-destructive" };

export default function LivestockSummary({ livestock, loading }) {
  const vaccinationDue = livestock.filter((a) => a.vaccination_due).length;
  const totalHead = livestock.reduce((sum, a) => sum + (a.count || 1), 0);

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <PawPrint className="h-4.5 w-4.5" />
          </div>
          <h2 className="font-display text-sm font-bold text-foreground">Livestock Health & Production</h2>
        </div>
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{loading ? "…" : `${totalHead} head`}</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-background/50 p-3">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Syringe className="h-4 w-4" />
            <span className="text-[11px] uppercase tracking-wider">Vaccination due</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-foreground">{loading ? "—" : vaccinationDue}</p>
        </div>
        <div className="rounded-xl border border-border bg-background/50 p-3">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Wheat className="h-4 w-4" />
            <span className="text-[11px] uppercase tracking-wider">Feed level</span>
          </div>
          <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-foreground">—</p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {loading && <p className="py-4 text-center text-xs text-muted-foreground">Loading herds…</p>}
        {!loading && livestock.length === 0 && (
          <p className="py-4 text-center text-xs text-muted-foreground">No livestock recorded yet.</p>
        )}
        {!loading && livestock.slice(0, 4).map((a) => (
          <div key={a.id} className="flex items-center justify-between rounded-lg border border-border bg-background/50 px-3 py-2">
            <div className="flex items-center gap-2">
              <span className={cn("h-2 w-2 rounded-full", healthDot[a.health_status] || "bg-muted-foreground")} />
              <span className="text-sm font-medium capitalize text-foreground">{a.species}</span>
              {a.breed && <span className="text-[11px] text-muted-foreground">· {a.breed}</span>}
            </div>
            <span className="text-xs tabular-nums text-muted-foreground">{a.count || 1} head</span>
          </div>
        ))}
      </div>
    </section>
  );
}