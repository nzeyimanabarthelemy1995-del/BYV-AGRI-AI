import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useFarms, farmName } from "@/hooks/useFarms";
import { withOrg } from "@/lib/org";
import { logAudit } from "@/lib/audit";
import {
  SEASON_STATUS, listSeasons, createSeason, updateSeason, deleteSeason,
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
import { CalendarRange, Plus, Loader2, Trash2 } from "lucide-react";

const empty = { name: "", year: new Date().getFullYear(), start_date: "", end_date: "", status: "planned", notes: "" };

export default function Seasons() {
  const { user } = useAuth();
  const { farms } = useFarms();
  const [farmId, setFarmId] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    if (farms.length && !farmId) setFarmId(farms[0].id);
  }, [farms]);

  const load = async () => {
    if (!farmId) { setItems([]); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      setItems(await listSeasons(farmId));
    } catch (e) {
      setError(e?.message || "Could not load seasons.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [farmId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !farmId) return;
    setSaving(true);
    try {
      const rec = await createSeason(user, { ...form, farm_id: farmId, year: Number(form.year) || undefined });
      await logAudit({ user, action: "season.create", resource: "FarmSeason", resource_id: rec.id, organization_id: form.organization_id || undefined });
      setOpen(false); setForm(empty); await load();
    } catch (err) {
      setError(err?.message || "Could not create season.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (s) => {
    const order = SEASON_STATUS.map((o) => o.value);
    const next = order[(order.indexOf(s.status) + 1) % order.length];
    try {
      await updateSeason(s.id, { status: next });
      await logAudit({ user, action: "season.update", resource: "FarmSeason", resource_id: s.id, meta: { status: next } });
      await load();
    } catch (e) { setError(e?.message || "Update failed."); }
  };

  const remove = async () => {
    await deleteSeason(toDelete.id);
    await logAudit({ user, action: "season.delete", resource: "FarmSeason", resource_id: toDelete.id });
    setToDelete(null); await load();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 md:p-6">
      <PageHeader title="Farm Seasons" subtitle="Plan and track seasonal cycles across your farm.">
        <Button onClick={() => setOpen(true)} disabled={!farmId}><Plus className="mr-1.5 h-4 w-4" /> New season</Button>
      </PageHeader>

      <FarmPicker farms={farms} value={farmId} onChange={setFarmId} />

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={CalendarRange} title="No seasons yet" description="Create a season to organize your crop cycles, activities and harvest." action={farmId ? <Button onClick={() => setOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New season</Button> : undefined} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((s) => (
            <div key={s.id} className="flex flex-col rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary"><CalendarRange className="h-5 w-5" /></div>
                <Badge variant="secondary" className="capitalize">{s.status}</Badge>
              </div>
              <h3 className="mt-3 font-display text-lg font-bold text-foreground">{s.name}</h3>
              <p className="text-xs text-muted-foreground">{s.year ? `${s.year} · ` : ""}{s.start_date || "—"} → {s.end_date || "—"}</p>
              {s.notes && <p className="mt-2 flex-1 text-xs text-muted-foreground">{s.notes}</p>}
              <div className="mt-3 flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => toggleStatus(s)}>Advance</Button>
                <Button size="icon" variant="ghost" onClick={() => setToDelete(s)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-border bg-card">
          <DialogHeader><DialogTitle>New season</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <FormField label="Season name" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. 2026 Season A" required />
            </FormField>
            <div className="grid grid-cols-3 gap-3">
              <FormField label="Year"><Input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} /></FormField>
              <FormField label="Start date"><Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></FormField>
              <FormField label="End date"><Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></FormField>
            </div>
            <FormField label="Status">
              <FormSelect value={form.status} onValueChange={(v) => setForm({ ...form, status: v })} options={SEASON_STATUS} />
            </FormField>
            <FormField label="Notes"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Create</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Delete season" description="This permanently removes the season record." confirmLabel="Delete" destructive onConfirm={remove} />
    </div>
  );
}

export function FarmPicker({ farms, value, onChange, label = "Farm", allowAll = false }) {
  const options = useMemo(() => farms.map((f) => ({ value: f.id, label: f.name })), [farms]);
  return (
    <div className="max-w-xs">
      <FormField label={label}>
        <FormSelect value={value} onValueChange={onChange} options={options} placeholder={farms.length ? "Select farm…" : "No farms yet"} allowEmpty={allowAll} />
      </FormField>
    </div>
  );
}