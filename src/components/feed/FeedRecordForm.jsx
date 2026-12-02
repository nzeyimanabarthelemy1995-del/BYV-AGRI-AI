import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { speciesLabel } from "@/lib/constants";
import { Loader2 } from "lucide-react";

const empty = { farm_id: "", livestock_id: "", animal_group: "", feed_type_id: "", feed_name: "", quantity: "", unit: "kg", feeding_date: "", notes: "" };
const num = (v) => (v === "" || v == null ? undefined : Number(v));

export default function FeedRecordForm({ open, onOpenChange, onSubmit, farms, animals, feedTypes, initial }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) { setForm({ ...empty, feeding_date: new Date().toISOString().slice(0, 10), ...(initial || {}) }); setError(""); }
  }, [open, initial]);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const farmAnimals = animals.filter((a) => !form.farm_id || a.farm_id === form.farm_id);

  const handleTypeChange = (v) => {
    const t = feedTypes.find((f) => f.id === v);
    setForm((p) => ({ ...p, feed_type_id: v, feed_name: t?.name || p.feed_name, unit: t?.unit || p.unit }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.farm_id) return setError("Please select a farm.");
    if (!form.feeding_date) return setError("Feeding date is required.");
    if (!form.quantity && form.quantity !== 0) return setError("Quantity is required.");
    setSaving(true); setError("");
    try { await onSubmit({ ...form, quantity: num(form.quantity) }); }
    catch (err) { setError(err?.message || "Could not save feeding record."); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-card sm:max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit feeding record" : "Log feeding"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Farm" required>
              <FormSelect value={form.farm_id} onValueChange={(v) => set("farm_id", v)} options={farms.map((f) => ({ value: f.id, label: f.name }))} placeholder="Select farm" />
            </FormField>
            <FormField label="Animal / group">
              <FormSelect value={form.livestock_id} onValueChange={(v) => set("livestock_id", v)} options={farmAnimals.map((a) => ({ value: a.id, label: a.is_group ? (a.group_name || "Group") : (a.animal_id || speciesLabel(a.species)) }))} placeholder="Select" allowEmpty />
            </FormField>
          </div>
          <FormField label="Feed type" required>
            <FormSelect value={form.feed_type_id} onValueChange={handleTypeChange} options={feedTypes.map((t) => ({ value: t.id, label: t.name }))} placeholder="Select feed type" />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Quantity" required><Input type="number" step="0.01" value={form.quantity ?? ""} onChange={(e) => set("quantity", e.target.value)} placeholder="50" /></FormField>
            <FormField label="Unit"><Input value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="kg" /></FormField>
          </div>
          <FormField label="Feeding date" required><Input type="date" value={form.feeding_date || ""} onChange={(e) => set("feeding_date", e.target.value)} /></FormField>
          <FormField label="Notes"><Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} /></FormField>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {initial ? "Save" : "Log feeding"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}