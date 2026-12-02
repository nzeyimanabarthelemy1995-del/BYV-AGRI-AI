import React from "react";
import { Button } from "@/components/ui/button";
import StatCard from "./StatCard";
import { PawPrint, Sprout, ListChecks, CloudSun, AlertTriangle, Plus } from "lucide-react";

export default function HeroStage({ user, stats, loading, onQuickRecord }) {
  const firstName = user?.full_name?.split(" ")[0] || "Operator";
  return (
    <section className="rounded-2xl border border-border bg-gradient-to-br from-card to-background p-6 md:p-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">BYV AGRI OPERATING SYSTEM</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
            Welcome back, {firstName}.
          </h1>
          <p className="mt-2 max-w-lg text-sm text-muted-foreground">
            Your farm command center — monitor crops, livestock, health and operations in real time, with AI decision support.
          </p>
        </div>
        <Button onClick={onQuickRecord} className="self-start md:self-auto">
          <Plus className="mr-1.5 h-4 w-4" /> Quick Field Record
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Total Livestock" value={loading ? "—" : stats.livestock} unit="head" icon={PawPrint} accent="primary" />
        <StatCard label="Active Crop Area" value={loading ? "—" : stats.cropArea} unit="acres" icon={Sprout} accent="primary" />
        <StatCard label="Open Tasks" value={loading ? "—" : stats.openTasks} icon={ListChecks} accent="warning" />
        <StatCard label="Weather" value={loading ? "—" : stats.weather} icon={CloudSun} accent="muted" hint="Forecast pending" />
        <StatCard label="Health Alerts" value={loading ? "—" : stats.healthAlerts} icon={AlertTriangle} accent={stats.healthAlerts > 0 ? "destructive" : "muted"} />
      </div>
    </section>
  );
}