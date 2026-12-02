import React from "react";
import { useFarms } from "@/hooks/useFarms";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import EmptyState from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { CloudSun, CloudOff, MapPin } from "lucide-react";

// Weather Intelligence shell. A weather data provider (connector) is not yet
// connected to this app, so no forecast or live conditions are fabricated.
// The page shows a clear "service pending" state and lists farm locations so
// per-farm weather can be wired once a provider is available.
export default function Weather() {
  const { farms, loading } = useFarms();

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Farm Operations", to: "/farm" }, { label: "Weather" }]} />
      <PageHeader title="Weather" subtitle="Location-aware conditions and forecasts for your farms." />

      <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-warning/15 text-warning">
          <CloudOff className="h-7 w-7" />
        </div>
        <h2 className="mt-4 font-display text-xl font-bold text-foreground">Weather service pending</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          A weather data provider is not yet connected. Live conditions and forecasts will appear here once an
          integration is configured. No forecast data is shown until a verified source is available.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground">
          <CloudSun className="h-4 w-4" />
          Status: <span className="font-medium text-warning">Configuration required</span>
        </div>
      </div>

      <div>
        <h3 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Farm locations awaiting weather
        </h3>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading farms…</p>
        ) : farms.length === 0 ? (
          <EmptyState icon={MapPin} title="No farms yet" description="Create a farm with a location to see its weather here once a provider is connected." />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {farms.map((f) => (
              <div key={f.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display font-bold text-foreground">{f.name}</p>
                  <Badge variant="secondary" className="capitalize">{f.country || f.country_code || "—"}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {f.locality || f.admin_level_3 || f.admin_level_2 || f.region || "No location set"}
                </p>
                <p className="mt-3 text-[11px] uppercase tracking-wider text-muted-foreground/70">
                  Weather: pending provider
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}