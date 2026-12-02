import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { hasActiveOrg } from "@/lib/org";
import OrgGate from "@/components/shared/OrgGate";
import HeroStage from "@/components/dashboard/HeroStage";
import AIRecommendationStage from "@/components/dashboard/AIRecommendationStage";
import CropMonitoring from "@/components/dashboard/CropMonitoring";
import LivestockSummary from "@/components/dashboard/LivestockSummary";
import FinancePerformance from "@/components/dashboard/FinancePerformance";
import TaskQueue from "@/components/dashboard/TaskQueue";
import { Sprout, Layers, PawPrint, HeartPulse, Wheat, Boxes, ListChecks, Loader2 } from "lucide-react";

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [crops, setCrops] = useState([]);
  const [fields, setFields] = useState([]);
  const [livestock, setLivestock] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [health, setHealth] = useState([]);
  const [inventory, setInventory] = useState([]);

  useEffect(() => {
    if (!hasActiveOrg(user)) { setLoading(false); return; }
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [cropRes, fieldRes, livestockRes, taskRes, healthRes, invRes] = await Promise.all([
          base44.entities.Crop.filter({ status: "active" }, "-created_date", 50).catch(() => []),
          base44.entities.Field.list("-created_date", 100).catch(() => []),
          base44.entities.Livestock.list("-created_date", 100).catch(() => []),
          base44.entities.Task.filter({ status: { $in: ["pending", "assigned", "in_progress"] } }, "-created_date", 20).catch(() => []),
          base44.entities.HealthRecord.filter({ health_status: { $in: ["treatment", "critical"] } }, "-observation_date", 20).catch(() => []),
          base44.entities.InventoryItem.list("-created_date", 200).catch(() => []),
        ]);
        if (!active) return;
        setCrops(cropRes || []);
        setFields(fieldRes || []);
        setLivestock(livestockRes || []);
        setTasks(taskRes || []);
        setHealth(healthRes || []);
        setInventory(invRes || []);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [user?.data?.organization_id]);

  const lowInventory = inventory.filter((i) => i.status === "low_stock" || i.status === "out_of_stock");
  const lowFeed = lowInventory.filter((i) => i.category === "feed");
  const livestockAlerts = livestock.filter((a) => a.health_status === "critical" || a.health_status === "treatment").length;

  const stats = {
    livestock: livestock.reduce((s, a) => s + (a.count || 1), 0),
    cropArea: crops.reduce((s, c) => s + (c.area || 0), 0).toFixed(1),
    openTasks: tasks.length,
    weather: "—",
    healthAlerts: livestockAlerts + health.length,
  };

  const handleToggleTask = async (task) => {
    const done = task.status === "completed" || task.status === "verified";
    const next = done ? "pending" : "completed";
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)));
    try {
      await base44.entities.Task.update(task.id, { status: next });
    } catch {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t)));
    }
  };

  return (
    <OrgGate>
      <div className="mx-auto max-w-7xl space-y-4 p-4 md:p-6">
        {loading && (
          <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
        )}

        {!loading && (
          <>
            {/* Stat grid — real operational data */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
              <StatTile icon={Sprout} label="Total crops" value={crops.length} to="/crops" />
              <StatTile icon={Layers} label="Active fields" value={fields.length} to="/crops" />
              <StatTile icon={PawPrint} label="Livestock" value={stats.livestock} to="/livestock" />
              <StatTile icon={HeartPulse} label="Health alerts" value={stats.healthAlerts} to="/health" tone={stats.healthAlerts ? "warning" : "default"} />
              <StatTile icon={Wheat} label="Low feed" value={lowFeed.length} to="/inventory" tone={lowFeed.length ? "warning" : "default"} />
              <StatTile icon={Boxes} label="Low stock" value={lowInventory.length} to="/inventory" tone={lowInventory.length ? "warning" : "default"} />
              <StatTile icon={ListChecks} label="Open tasks" value={stats.openTasks} to="/tasks" tone={stats.openTasks ? "primary" : "default"} />
            </div>

            {/* Hero + AI stage */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <HeroStage user={user} stats={stats} loading={loading} onQuickRecord={() => navigate("/farm")} />
              </div>
              <div className="lg:col-span-4">
                <AIRecommendationStage />
              </div>
            </div>

            {/* Mid stage: crops + livestock */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <CropMonitoring crops={crops} loading={loading} />
              <LivestockSummary livestock={livestock} loading={loading} />
            </div>

            {/* Lower stage: finance + tasks */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <FinancePerformance />
              <TaskQueue tasks={tasks} loading={loading} onToggle={handleToggleTask} />
            </div>
          </>
        )}
      </div>
    </OrgGate>
  );
}

function StatTile({ icon: Icon, label, value, to, tone = "default" }) {
  const toneClass = {
    default: "text-foreground",
    primary: "text-primary",
    warning: "text-warning",
  }[tone];
  return (
    <Link to={to} className="block rounded-xl border border-border bg-card p-3 text-left transition-colors hover:bg-accent/30">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${toneClass}`}>{value}</p>
    </Link>
  );
}