import React from "react";
import { cn } from "@/lib/utils";
import { Sprout } from "lucide-react";

const stageLabels = {
  land_preparation: "Preparation",
  planted: "Planted",
  vegetative: "Vegetative",
  flowering: "Flowering",
  maturation: "Maturation",
  harvested: "Harvested",
};

const riskDot = { low: "bg-primary", medium: "bg-warning", high: "bg-destructive", critical: "bg-destructive" };
const irrigationLabel = { scheduled: "Scheduled", irrigating: "Active", idle: "Idle", overdue: "Overdue" };

export default function CropMonitoring({ crops, loading }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Sprout className="h-4.5 w-4.5" />
          </div>
          <h2 className="font-display text-sm font-bold text-foreground">Crop & Field Monitoring</h2>
        </div>
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{loading ? "Loading…" : `${crops.length} active`}</span>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="pb-2 font-semibold">Crop</th>
              <th className="pb-2 font-semibold">Stage</th>
              <th className="pb-2 font-semibold">Irrigation</th>
              <th className="pb-2 font-semibold">Disease Risk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading && (
              <tr><td colSpan={4} className="py-6 text-center text-xs text-muted-foreground">Loading crops…</td></tr>
            )}
            {!loading && crops.length === 0 && (
              <tr><td colSpan={4} className="py-6 text-center text-xs text-muted-foreground">No active crops yet. Add one from My Farm.</td></tr>
            )}
            {!loading && crops.map((c) => (
              <tr key={c.id} className="text-foreground">
                <td className="py-3 pr-4">
                  <p className="font-semibold">{c.crop_name}</p>
                  {c.variety && <p className="text-[11px] text-muted-foreground">{c.variety}</p>}
                </td>
                <td className="py-3 pr-4 text-xs">{stageLabels[c.growth_stage] || c.growth_stage}</td>
                <td className="py-3 pr-4 text-xs">{irrigationLabel[c.irrigation_schedule] || c.irrigation_schedule || "—"}</td>
                <td className="py-3">
                  <span className="inline-flex items-center gap-1.5 text-xs">
                    <span className={cn("h-2 w-2 rounded-full", riskDot[c.disease_risk] || "bg-muted-foreground")} />
                    <span className="capitalize text-muted-foreground">{c.disease_risk || "low"}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}