import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useFarms } from "@/hooks/useFarms";
import { logAudit } from "@/lib/audit";
import {
  ACTIVITY_TYPES, ACTIVITY_STATUS, listActivities, createActivity, deleteActivity,
} from "@/lib/agriculture";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Activity, Plus, Loader2, Trash2, Check, SkipForward } from "lucide-react";
import { FarmPicker } from "@/pages/farm/Seasons";

const empty = { activity_type: "land_preparation", title: "", description: "", date: "", performed_by: "", status: "planned", cost: "", notes: "" };
const typeLabel = (v) => ACTIVITY_TYPES.find((o) => o.value === v)?.label || v;

export default function FarmActivities() {
  const { user } = useAuth();
  const { farms } = useFarms();
  const [farmId, setFarmId] = useState("");
  const [items, setItems] = useState([]);
  const [cycles, setCycles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => { if (farms.length && !farmId) setFarmId(farms[0].id); }, [farms]);

  const load = async () => {
    if (!farmId) { setItems([]); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const [a, c] = await Promise.all([
        listActivities(farmId),
        base44.entities.CropCycle.filter({ farm_id: farmId }, "-created_date", 50).catch(() => []),
      ]);
      setItems(a); setCycles(c || []);
    } catch (e) {
      setError(e?.message || "Could not load activities.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [farmId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !farmId) return;
    setSaving(true);
    try {
      const rec = await createActivity(user, {
        ...form, farm_id: farmId, date: form.date || new Date().toISOString().slice(0, 10),
        cost: form.cost ? Number(form.cost) : undefined,
      });
      await logAudit({ user, action: "activity.create", resource: "FarmActivity", resource_id: rec.id });
      setOpen(false); setForm(empty); await load();
    } catch (err) {
      setError(err?.message || "Could not create activity.");
    } finally {
      setSaving(false);
    }
  };

  const markStatus = async (a, status) => {
    try {
      await base44.entities.FarmActivity.update(a.id, { status });
      await logAudit({ user, action: "activity.update", resource: "FarmActivity", resource_id: a.id, meta: { status } });
      await load();
    } catch (e) { setError(e?.message || "Update failed."); }
  };

  const remove = async () => {
    await deleteActivity(toDelete.id);
    await logAudit({ user, action: "activity.delete", resource: "FarmActivity", resource_id: toDelete.id });
    setToDelete(null); await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <PageHeader title="Farm Activities" subtitle="Log every field operation — from land prep to harvest.">
        <Button onClick={() => setOpen(true)} disabled={!farmId}><Plus className="mr-1.5 h-4 w-4" /> Log activity</Button>
      </PageHeader>

      <FarmPicker farms={farms} value={farmId} onChange={setFarmId} />

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={Activity} title="No activities logged" description="Record land preparation, planting, irrigation, fertilization and other field operations." action={farmId ? <Button onClick={() => setOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Log activity</Button> : undefined} />
      ) : (
        <div className="space-y-2">
          {items.map((a) => (
            <div key={a.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary"><Activity className="h-4 w-4" /></div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">{a.title}</p>
                <p className="text-[11px] text-muted-foreground">{typeLabel(a.activity_type)} · {a.date || "—"} {a.cost ? `· ${a.cost}` : ""}</p>
              </div>
              <Badge variant="secondary" className="capitalize">{a.status}</Badge>
              {a.status === "planned" && (
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" title="Mark completed" onClick={() => markStatus(a, "completed")}><Check className="h-4 w-4 text-primary" /></Button>
                  <Button size="icon" variant="ghost" title="Skip" onClick={() => markStatus(a, "skipped")}><SkipForward className="h-4 w-4 text-muted-foreground" /></Button>
                </div>
              )}
              <Button size="icon" variant="ghost" onClick={() => setToDelete(a)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-border bg-card">
          <DialogHeader><DialogTitle>Log activity</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Activity type" required>
                <FormSelect value={form.activity_type} onValueChange={(v) => setForm({ ...form, activity_type: v })} options={ACTIVITY_TYPES} />
              </FormField>
              <FormField label="Status"><FormSelect value={form.status} onValueChange={(v) => setForm({ ...form, status: v })} options={ACTIVITY_STATUS} /></FormField>
            </div>
            <FormField label="Title" required><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Maize fertilization — top dress" required /></FormField>
            <FormField label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Date"><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></FormField>
              <FormField label="Performed by"><Input value={form.performed_by} onChange={(e) => setForm({ ...form, performed_by: e.target.value })} /></FormField>
            </div>
            <FormField label="Cost"><Input type="number" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></FormField>
            <FormField label="Notes"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Delete activity" description="This permanently removes the activity record." confirmLabel="Delete" destructive onConfirm={remove} />
    </div>
  );
}