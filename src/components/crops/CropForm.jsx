import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { GROWTH_STAGES, CROP_STATUS, LAND_UNITS } from "@/lib/constants";
import { Loader2 } from "lucide-react";

const empty = {
  crop_name: "", variety: "", farm_id: "", field_id: "",
  planting_date: "", expected_harvest: "", harvest_date: "",
  area: "", area_unit: "acres", seed_quantity: "", seed_unit: "kg",
  growth_stage: "planning", expected_yield: "", yield_unit: "kg",
  irrigation_method: "", fertilizer: "", pest_management: "",
  disease_observations: "", status: "active", notes: "",
};

const num = (v) => (v === "" || v == null ? undefined : Number(v));

export default function CropForm({ open, onOpenChange, onSubmit, farms, fields, initial, submitLabel = "Create" }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setForm({ ...empty, ...(initial || {}) });
      setError("");
    }
  }, [open, initial]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const farmFields = fields.filter((f) => !form.farm_id || f.farm_id === form.farm_id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.crop_name.trim()) return setError("Crop name is required.");
    if (!form.farm_id) return setError("Please select a farm.");
    setSaving(true);
    setError("");
    try {
      await onSubmit({
        ...form,
        crop_name: form.crop_name.trim(),
        area: num(form.area),
        seed_quantity: num(form.seed_quantity),
        expected_yield: num(form.expected_yield),
        actual_yield: num(form.actual_yield),
      });
    } catch (err) {
      setError(err?.message || "Could not save crop.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit crop" : "Record a new crop"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Crop name" required>
              <Input value={form.crop_name} onChange={(e) => set("crop_name", e.target.value)} placeholder="Maize" />
            </FormField>
            <FormField label="Variety">
              <Input value={form.variety} onChange={(e) => set("variety", e.target.value)} placeholder="Hybrid 501" />
            </FormField>
            <FormField label="Farm" required>
              <FormSelect value={form.farm_id} onValueChange={(v) => set("farm_id", v)} options={farms.map((f) => ({ value: f.id, label: f.name }))} placeholder="Select farm" />
            </FormField>
            <FormField label="Field">
              <FormSelect value={form.field_id} onValueChange={(v) => set("field_id", v)} options={farmFields.map((f) => ({ value: f.id, label: f.name }))} placeholder="Select field" allowEmpty />
            </FormField>
            <FormField label="Planting date">
              <Input type="date" value={form.planting_date || ""} onChange={(e) => set("planting_date", e.target.value)} />
            </FormField>
            <FormField label="Expected harvest">
              <Input type="date" value={form.expected_harvest || ""} onChange={(e) => set("expected_harvest", e.target.value)} />
            </FormField>
            <FormField label="Area">
              <Input type="number" step="0.01" value={form.area ?? ""} onChange={(e) => set("area", e.target.value)} placeholder="5" />
            </FormField>
            <FormField label="Area unit">
              <FormSelect value={form.area_unit} onValueChange={(v) => set("area_unit", v)} options={LAND_UNITS} />
            </FormField>
            <FormField label="Seed quantity">
              <Input type="number" step="0.01" value={form.seed_quantity ?? ""} onChange={(e) => set("seed_quantity", e.target.value)} placeholder="25" />
            </FormField>
            <FormField label="Growth stage">
              <FormSelect value={form.growth_stage} onValueChange={(v) => set("growth_stage", v)} options={GROWTH_STAGES} />
            </FormField>
            <FormField label="Expected yield">
              <Input type="number" step="0.01" value={form.expected_yield ?? ""} onChange={(e) => set("expected_yield", e.target.value)} placeholder="1200" />
            </FormField>
            <FormField label="Status">
              <FormSelect value={form.status} onValueChange={(v) => set("status", v)} options={CROP_STATUS} />
            </FormField>
          </div>
          <FormField label="Irrigation method">
            <Input value={form.irrigation_method || ""} onChange={(e) => set("irrigation_method", e.target.value)} placeholder="Drip / Rainfed" />
          </FormField>
          <FormField label="Fertilizer">
            <Input value={form.fertilizer || ""} onChange={(e) => set("fertilizer", e.target.value)} placeholder="NPK 17-17-17" />
          </FormField>
          <FormField label="Pest management">
            <Input value={form.pest_management || ""} onChange={(e) => set("pest_management", e.target.value)} placeholder=" scouting + IPM" />
          </FormField>
          <FormField label="Disease observations">
            <Textarea value={form.disease_observations || ""} onChange={(e) => set("disease_observations", e.target.value)} rows={2} placeholder="Observed leaf spots on lower canopy…" />
          </FormField>
          <FormField label="Notes">
            <Textarea value={form.notes || ""} onChange={(e) => set("notes", e.target.value)} rows={2} />
          </FormField>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {initial ? "Save changes" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}