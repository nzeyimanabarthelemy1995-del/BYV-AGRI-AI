import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useFarms } from "@/hooks/useFarms";
import { logAudit } from "@/lib/audit";
import {
  CROP_CYCLE_STATUS, listCropCycles, createCropCycle, deleteCropCycle, listSeasons,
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
import { Repeat, Plus, Loader2, Trash2 } from "lucide-react";
import { FarmPicker } from "@/pages/farm/Seasons";

const empty = { crop_name: "", variety: "", field_id: "", season_id: "", planting_date: "", expected_harvest_date: "", area: "", area_unit: "acres", seed_quantity: "", seed_unit: "kg", status: "planned", notes: "" };

export default function CropCycles() {
  const { user } = useAuth();
  const { farms } = useFarms();
  const [farmId, setFarmId] = useState("");
  const [items, setItems] = useState([]);
  const [fields, setFields] = useState([]);
  const [seasons, setSeasons] = useState([]);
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
      const [c, f, s] = await Promise.all([
        listCropCycles(farmId),
        base44.entities.Field.filter({ farm_id: farmId }, "-created_date", 50).catch(() => []),
        listSeasons(farmId),
      ]);
      setItems(c); setFields(f || []); setSeasons(s || []);
    } catch (e) {
      setError(e?.message || "Could not load crop cycles.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [farmId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.crop_name.trim() || !farmId) return;
    setSaving(true);
    try {
      const rec = await createCropCycle(user, {
        ...form, farm_id: farmId,
        area: form.area ? Number(form.area) : undefined,
        seed_quantity: form.seed_quantity ? Number(form.seed_quantity) : undefined,
      });
      await logAudit({ user, action: "crop_cycle.create", resource: "CropCycle", resource_id: rec.id });
      setOpen(false); setForm(empty); await load();
    } catch (err) {
      setError(err?.message || "Could not create crop cycle.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    await deleteCropCycle(toDelete.id);
    await logAudit({ user, action: "crop_cycle.delete", resource: "CropCycle", resource_id: toDelete.id });
    setToDelete(null); await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <PageHeader title="Crop Cycles" subtitle="Track each planting from sowing to harvest.">
        <Button onClick={() => setOpen(true)} disabled={!farmId}><Plus className="mr-1.5 h-4 w-4" /> New cycle</Button>
      </PageHeader>

      <FarmPicker farms={farms} value={farmId} onChange={setFarmId} />

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={Repeat} title="No crop cycles yet" description="Record a crop cycle to plan planting, track growth stages and capture harvest." action={farmId ? <Button onClick={() => setOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New cycle</Button> : undefined} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Crop</th>
                  <th className="px-4 py-3 font-semibold">Planted</th>
                  <th className="px-4 py-3 font-semibold">Exp. harvest</th>
                  <th className="px-4 py-3 font-semibold">Area</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-accent/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">{c.crop_name}</p>
                      {c.variety && <p className="text-[11px] text-muted-foreground">{c.variety}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{c.planting_date || "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{c.expected_harvest_date || "—"}</td>
                    <td className="px-4 py-3 text-xs tabular-nums">{c.area ? `${c.area} ${c.area_unit}` : "—"}</td>
                    <td className="px-4 py-3"><Badge variant="secondary" className="capitalize">{c.status?.replace(/_/g, " ")}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      <Button size="icon" variant="ghost" onClick={() => setToDelete(c)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-border bg-card">
          <DialogHeader><DialogTitle>New crop cycle</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Crop name" required><Input value={form.crop_name} onChange={(e) => setForm({ ...form, crop_name: e.target.value })} required /></FormField>
              <FormField label="Variety"><Input value={form.variety} onChange={(e) => setForm({ ...form, variety: e.target.value })} /></FormField>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Field">
                <FormSelect value={form.field_id} onValueChange={(v) => setForm({ ...form, field_id: v })} options={fields.map((f) => ({ value: f.id, label: f.name }))} placeholder="Select field…" allowEmpty />
              </FormField>
              <FormField label="Season">
                <FormSelect value={form.season_id} onValueChange={(v) => setForm({ ...form, season_id: v })} options={seasons.map((s) => ({ value: s.id, label: s.name }))} placeholder="Select season…" allowEmpty />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Planting date"><Input type="date" value={form.planting_date} onChange={(e) => setForm({ ...form, planting_date: e.target.value })} /></FormField>
              <FormField label="Expected harvest"><Input type="date" value={form.expected_harvest_date} onChange={(e) => setForm({ ...form, expected_harvest_date: e.target.value })} /></FormField>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <FormField label="Area"><Input type="number" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></FormField>
              <FormField label="Unit"><FormSelect value={form.area_unit} onValueChange={(v) => setForm({ ...form, area_unit: v })} options={[{ value: "acres", label: "Acres" }, { value: "hectares", label: "Hectares" }, { value: "square_meters", label: "m²" }]} /></FormField>
              <FormField label="Seed qty"><Input type="number" value={form.seed_quantity} onChange={(e) => setForm({ ...form, seed_quantity: e.target.value })} /></FormField>
            </div>
            <FormField label="Status"><FormSelect value={form.status} onValueChange={(v) => setForm({ ...form, status: v })} options={CROP_CYCLE_STATUS} /></FormField>
            <FormField label="Notes"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Create</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Delete crop cycle" description="This permanently removes the crop cycle record." confirmLabel="Delete" destructive onConfirm={remove} />
    </div>
  );
}