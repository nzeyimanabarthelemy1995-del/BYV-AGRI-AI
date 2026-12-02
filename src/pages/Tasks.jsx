import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { withOrg } from "@/lib/org";
import { useFarms, farmName } from "@/hooks/useFarms";
import { TASK_PRIORITY, TASK_STATUS, TASK_MODULES, labelOf } from "@/lib/constants";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import TaskForm from "@/components/tasks/TaskForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ListChecks, Plus, Loader2, CheckCircle2, Circle, Trash2 } from "lucide-react";

const priorityColor = { low: "text-muted-foreground", medium: "text-foreground", high: "text-warning", critical: "text-destructive" };
const doneStatus = (s) => s === "completed" || s === "verified";

export default function Tasks() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { farms } = useFarms();
  const [tasks, setTasks] = useState([]);
  const [crops, setCrops] = useState([]);
  const [animals, setAnimals] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("open");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    setLoading(true); setError("");
    try {
      const [t, c, a, i] = await Promise.all([
        base44.entities.Task.list("-due_date", 200),
        base44.entities.Crop.list("-created_date", 200).catch(() => []),
        base44.entities.Livestock.list("-created_date", 200).catch(() => []),
        base44.entities.InventoryItem.list("-created_date", 200).catch(() => []),
      ]);
      setTasks(t || []); setCrops(c || []); setAnimals(a || []); setItems(i || []);
    } catch (err) { setError(err?.message || "Could not load tasks."); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (moduleFilter !== "all" && t.module !== moduleFilter) return false;
      if (status === "open") return !doneStatus(t.status) && t.status !== "cancelled";
      if (status === "done") return doneStatus(t.status);
      if (status === "cancelled") return t.status === "cancelled";
      return true;
    });
  }, [tasks, status, moduleFilter]);

  const toggle = async (t) => {
    const next = doneStatus(t.status) ? "pending" : "completed";
    setTasks((p) => p.map((x) => (x.id === t.id ? { ...x, status: next } : x)));
    try { await base44.entities.Task.update(t.id, { status: next }); }
    catch { setTasks((p) => p.map((x) => (x.id === t.id ? { ...x, status: t.status } : x))); }
  };

  const handleCreate = async (data) => { await base44.entities.Task.create(withOrg(user, data)); setCreateOpen(false); await load(); };
  const handleEdit = async (data) => { await base44.entities.Task.update(editTask.id, data); setEditTask(null); await load(); };
  const handleDelete = async () => { await base44.entities.Task.delete(toDelete.id); setToDelete(null); await load(); };

  const relatedLink = (t) => {
    if (t.module === "crops" && t.related_crop_id) return { label: "Crop", to: `/crops/${t.related_crop_id}` };
    if ((t.module === "livestock" || t.module === "health") && t.related_livestock_id) return { label: "Livestock", to: `/livestock/${t.related_livestock_id}` };
    return null;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <PageHeader title="Tasks" subtitle="Operational work orders linked to crops, livestock, health, feed and inventory.">
        <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Create task</Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniStat label="Open" value={tasks.filter((t) => !doneStatus(t.status) && t.status !== "cancelled").length} />
        <MiniStat label="Completed" value={tasks.filter((t) => doneStatus(t.status)).length} />
        <MiniStat label="Critical" value={tasks.filter((t) => t.priority === "critical" && !doneStatus(t.status)).length} />
        <MiniStat label="Overdue" value={tasks.filter((t) => t.due_date && new Date(t.due_date) < new Date(new Date().toDateString()) && !doneStatus(t.status)).length} />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : tasks.length === 0 ? (
        <EmptyState icon={ListChecks} title="No tasks yet" description="Create work orders and link them to specific crops, animals or inventory." action={<Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Create task</Button>} />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              {[{ v: "open", l: "Open" }, { v: "done", l: "Completed" }, { v: "cancelled", l: "Cancelled" }, { v: "all", l: "All" }].map((s) => (
                <button key={s.v} onClick={() => setStatus(s.v)} className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${status === s.v ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>{s.l}</button>
              ))}
            </div>
            <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
              <option value="all">All modules</option>
              {TASK_MODULES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            {filtered.map((t) => {
              const done = doneStatus(t.status);
              const link = relatedLink(t);
              return (
                <div key={t.id} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
                  <button onClick={() => toggle(t)} className="mt-0.5 text-primary hover:opacity-80">
                    {done ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`font-medium ${done ? "text-muted-foreground line-through" : "text-foreground"}`}>{t.title}</p>
                    {t.description && <p className="text-xs text-muted-foreground line-clamp-2">{t.description}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span>{farmName(farms, t.farm_id)}</span>
                      {t.due_date && <span>· Due {t.due_date}</span>}
                      {t.assigned_to && <span>· {t.assigned_to}</span>}
                      <span className={`font-semibold capitalize ${priorityColor[t.priority]}`}>{labelOf(TASK_PRIORITY, t.priority)}</span>
                      {t.module !== "general" && <Badge variant="outline" className="capitalize">{labelOf(TASK_MODULES, t.module)}</Badge>}
                      {link && <button onClick={() => navigate(link.to)} className="text-primary hover:underline">View {link.label}</button>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditTask(t)}>Edit</Button>
                    <Button variant="ghost" size="sm" onClick={() => setToDelete(t)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && <p className="py-8 text-center text-xs text-muted-foreground">No tasks in this view.</p>}
          </div>
        </>
      )}

      <TaskForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} farms={farms} crops={crops} animals={animals} items={items} />
      <TaskForm open={!!editTask} onOpenChange={(o) => !o && setEditTask(null)} onSubmit={handleEdit} farms={farms} crops={crops} animals={animals} items={items} initial={editTask} />
      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Delete task" description="This permanently removes the task." confirmLabel="Delete" destructive onConfirm={handleDelete} />
    </div>
  );
}

function MiniStat({ label, value }) {
  return (<div className="rounded-xl border border-border bg-card p-4"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1 text-xl font-bold tabular-nums text-foreground">{value}</p></div>);
}