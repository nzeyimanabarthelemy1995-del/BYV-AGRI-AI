import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useFarms } from "@/hooks/useFarms";
import { logAudit } from "@/lib/audit";
import { QUALITY_GRADES, listHarvest, createHarvest, deleteHarvest } from "@/lib/agriculture";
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
import { Wheat, Plus, Loader2, Trash2 } from "lucide-react";
import { FarmPicker } from "@/pages/farm/Seasons";

const empty = { crop_cycle_id: "", harvest_date: "", quantity: "", unit: "kg", quality_grade: "ungraded", storage_location: "", estimated_value: "", notes: "" };

export default function Harvest() {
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
      const [h, c] = await Promise.all([
        listHarvest(farmId),
        base44.entities.CropCycle.filter({ farm_id: farmId }, "-created_date", 50).catch(() => []),
      ]);
      setItems(h); setCycles(c || []);
    } catch (e) {
      setError(e?.message || "Could not load harvest records.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [farmId]);

  const cycleName = (id) => cycles.find((c) => c.id === id)?.crop_name || "—";

  const submit = async (e) => {
    e.preventDefault();
    if (!form.harvest_date || !farmId) return;
    setSaving(true);
    try {
      const rec = await createHarvest(user, {
        ...form, farm_id: farmId,
        quantity: form.quantity ? Number(form.quantity) : undefined,
        estimated_value: form.estimated_value ? Number(form.estimated_value) : undefined,
      });
      await logAudit({ user, action: "harvest.create", resource: "HarvestRecord", resource_id: rec.id });
      setOpen(false); setForm(empty); await load();
    } catch (err) {
      setError(err?.message || "Could not record harvest.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    await deleteHarvest(toDelete.id);
    await logAudit({ user, action: "harvest.delete", resource: "HarvestRecord", resource_id: toDelete.id });
    setToDelete(null); await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <PageHeader title="Harvest" subtitle="Record quantities, quality grades and storage for every harvest.">
        <Button onClick={() => setOpen(true)} disabled={!farmId}><Plus className="mr-1.5 h-4 w-4" /> Record harvest</Button>
      </PageHeader>

      <FarmPicker farms={farms} value={farmId} onChange={setFarmId} />

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={Wheat} title="No harvest recorded" description="Log each harvest with quantity, quality grade and storage location to track yield over time." action={farmId ? <Button onClick={() => setOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Record harvest</Button> : undefined} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Crop</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Quantity</th>
                  <th className="px-4 py-3 font-semibold">Grade</th>
                  <th className="px-4 py-3 font-semibold">Est. value</th>
                  <th className="px-4 py-3 font-semibold">Storage</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((h) => (
                  <tr key={h.id} className="hover:bg-accent/40">
                    <td className="px-4 py-3 font-medium text-foreground">{cycleName(h.crop_cycle_id)}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{h.harvest_date}</td>
                    <td className="px-4 py-3 text-xs tabular-nums">{h.quantity ? `${h.quantity} ${h.unit}` : "—"}</td>
                    <td className="px-4 py-3"><Badge variant="secondary" className="capitalize">{(h.quality_grade || "").replace(/_/g, " ")}</Badge></td>
                    <td className="px-4 py-3 text-xs tabular-nums">{h.estimated_value || "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{h.storage_location || "—"}</td>
                    <td className="px-4 py-3 text-right"><Button size="icon" variant="ghost" onClick={() => setToDelete(h)}><Trash2 className="h-4 w-4 text-destructive" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-border bg-card">
          <DialogHeader><DialogTitle>Record harvest</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <FormField label="Crop cycle"><FormSelect value={form.crop_cycle_id} onValueChange={(v) => setForm({ ...form, crop_cycle_id: v })} options={cycles.map((c) => ({ value: c.id, label: `${c.crop_name}${c.variety ? ` (${c.variety})` : ""}` }))} placeholder="Select cycle…" allowEmpty /></FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Harvest date" required><Input type="date" value={form.harvest_date} onChange={(e) => setForm({ ...form, harvest_date: e.target.value })} required /></FormField>
              <FormField label="Quality grade"><FormSelect value={form.quality_grade} onValueChange={(v) => setForm({ ...form, quality_grade: v })} options={QUALITY_GRADES} /></FormField>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <FormField label="Quantity"><Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></FormField>
              <FormField label="Unit"><Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></FormField>
              <FormField label="Est. value"><Input type="number" value={form.estimated_value} onChange={(e) => setForm({ ...form, estimated_value: e.target.value })} /></FormField>
            </div>
            <FormField label="Storage location"><Input value={form.storage_location} onChange={(e) => setForm({ ...form, storage_location: e.target.value })} /></FormField>
            <FormField label="Notes"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Delete harvest record" description="This permanently removes the harvest record." confirmLabel="Delete" destructive onConfirm={remove} />
    </div>
  );
}