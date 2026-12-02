import React from "react";
import { Badge } from "@/components/ui/badge";
import { Building2, Loader2 } from "lucide-react";

// Organizations section with real per-org aggregates. No fabricated organizations.
export default function OrganizationOverview({ organizations, aggregates, loading }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
        Section 3 · Organizations
      </h2>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3 font-semibold">Organization</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Members</th>
              <th className="px-4 py-3 font-semibold text-right">Farms</th>
              <th className="px-4 py-3 font-semibold text-right">Crops</th>
              <th className="px-4 py-3 font-semibold text-right">Livestock</th>
              <th className="px-4 py-3 font-semibold text-right">Health</th>
              <th className="px-4 py-3 font-semibold text-right">Open tasks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
            )}
            {!loading && organizations.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-xs text-muted-foreground">No organizations visible to your account.</td></tr>
            )}
            {!loading && organizations.map((o) => {
              const a = aggregates[o.id] || {};
              return (
                <tr key={o.id} className="hover:bg-accent/20">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary"><Building2 className="h-3.5 w-3.5" /></div>
                      <span className="font-medium text-foreground">{o.name}</span>
                    </div>
                    {o.country && <span className="ml-9 text-[10px] text-muted-foreground">{o.country}</span>}
                  </td>
                  <td className="px-4 py-3"><Badge variant={o.status === "active" ? "secondary" : "outline"} className="capitalize">{o.status || "active"}</Badge></td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.members ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.farms ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.crops ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.livestock ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.health ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.openTasks ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}