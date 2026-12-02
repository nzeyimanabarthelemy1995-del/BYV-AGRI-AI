import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useFarms } from "@/hooks/useFarms";
import { listSeasons, listCropCycles, listActivities } from "@/lib/agriculture";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { FarmPicker } from "@/pages/farm/Seasons";
import { Badge } from "@/components/ui/badge";
import { Loader2, CalendarRange, Repeat, Activity as ActivityIcon, ListChecks, Wheat, Wallet, Bot } from "lucide-react";

const PLANNERS = [
  { label: "Seasons", to: "/agriculture/seasons", icon: CalendarRange, desc: "Plan seasonal cycles and dates." },
  { label: "Crop Cycles", to: "/agriculture/cycles", icon: Repeat, desc: "Plan plantings and expected harvest." },
  { label: "Activities", to: "/agriculture/activities", icon: ActivityIcon, desc: "Schedule field operations." },
  { label: "Tasks", to: "/tasks", icon: ListChecks, desc: "Assign and track to-dos." },
  { label: "Harvest", to: "/agriculture/harvest", icon: Wheat, desc: "Record yield and quality." },
  { label: "Finance", to: "/agriculture/finance", icon: Wallet, desc: "Plan expenses and income." },
];

export default function FarmPlanning() {
  const { farms } = useFarms();
  const [farmId, setFarmId] = useState("");
  const [seasons, setSeasons] = useState([]);
  const [cycles, setCycles] = useState([]);
  const [activities, setActivities] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (farms.length && !farmId) setFarmId(farms[0].id); }, [farms]);

  useEffect(() => {
    if (!farmId) { setLoading(false); return; }
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [s, c, a, t] = await Promise.all([
          listSeasons(farmId), listCropCycles(farmId), listActivities(farmId),
          base44.entities.Task.filter({ status: { $in: ["pending", "assigned", "in_progress"] } }, "due_date", 20).catch(() => []),
        ]);
        if (!active) return;
        setSeasons(s || []); setCycles(c || []); setActivities(a || []); setTasks(t || []);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [farmId]);

  const upcoming = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return [
      ...activities.map((a) => ({ id: a.id, date: a.date, title: a.title, kind: "Activity" })),
      ...tasks.map((t) => ({ id: t.id, date: t.due_date, title: t.title, kind: "Task" })),
    ].filter((x) => x.date && x.date >= today).sort((a, b) => (a.date || "").localeCompare(b.date || "")).slice(0, 6);
  }, [activities, tasks]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <PageHeader title="Farm Planning" subtitle="Plan your season, fields, crops, activities and tasks in one place." />

      <FarmPicker farms={farms} value={farmId} onChange={setFarmId} />

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !farmId ? (
        <EmptyState icon={CalendarRange} title="No farm selected" description="Create a farm first, then plan its seasons and cycles." />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="Active seasons" value={seasons.filter((s) => s.status === "active").length} />
            <Stat label="Planned cycles" value={cycles.filter((c) => c.status === "planned").length} />
            <Stat label="Planned activities" value={activities.filter((a) => a.status === "planned").length} />
            <Stat label="Open tasks" value={tasks.length} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PLANNERS.map((p) => {
              const Icon = p.icon;
              return (
                <Link key={p.label} to={p.to} className="group flex h-full flex-col rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/30">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
                  <h3 className="mt-3 font-display font-bold text-foreground">{p.label}</h3>
                  <p className="mt-1 flex-1 text-xs text-muted-foreground">{p.desc}</p>
                  <span className="mt-3 text-xs font-medium text-primary">Open →</span>
                </Link>
              );
            })}
          </div>

          <section>
            <h2 className="mb-3 font-display text-base font-bold text-foreground">Upcoming</h2>
            {upcoming.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-card/50 p-6 text-center text-sm text-muted-foreground">No upcoming activities or tasks scheduled.</p>
            ) : (
              <div className="space-y-2">
                {upcoming.map((x) => (
                  <div key={x.kind + x.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                    <Badge variant="secondary">{x.kind}</Badge>
                    <span className="text-xs tabular-nums text-muted-foreground">{x.date}</span>
                    <span className="flex-1 truncate text-sm font-medium text-foreground">{x.title}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <Link to="/agriculture/ai" className="flex items-center gap-3 rounded-2xl border border-primary/40 bg-primary/5 p-4 transition-colors hover:bg-primary/10">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary"><Bot className="h-5 w-5" /></div>
            <div className="flex-1">
              <p className="font-display font-bold text-foreground">Ask the AI Farmer Assistant</p>
              <p className="text-xs text-muted-foreground">Get planning guidance based on your real farm records.</p>
            </div>
            <span className="text-sm font-medium text-primary">Open →</span>
          </Link>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{value}</p>
    </div>
  );
}