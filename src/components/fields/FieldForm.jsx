import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { GROWTH_STAGES, LAND_UNITS } from "@/lib/constants";
import { Loader2 } from "lucide-react";

const IRRIGATION_STATUS = [
  { value: "scheduled", label: "Scheduled" },
  { value: "irrigating", label: "Irrigating" },
  { value: "idle", label: "Idle" },
  { value: "overdue", label: "Overdue" },
];
const DISEASE_RISK = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const empty = {
  name: "", farm_id: "", size: "", unit: "acres",
  current_crop: "", growth_stage: "land_preparation",
  irrigation_status: "idle", disease_risk: "low",
  soil_type: "", notes: "",
};

const num = (v) => (v === "" || v == null ? undefined : Number(v));

export default function FieldForm({ open, onOpenChange, onSubmit, farms, initial, submitLabel = "Create" }) {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Field name is required.");
    if (!form.farm_id) return setError("Please select a farm.");
    setSaving(true);
    setError("");
    try {
      await onSubmit({
        ...form,
        name: form.name.trim(),
        size: num(form.size),
      });
    } catch (err) {
      setError(err?.message || "Could not save field.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit field" : "Record a new field"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Field name" required>
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="North field" />
            </FormField>
            <FormField label="Farm" required>
              <FormSelect
                value={form.farm_id}
                onValueChange={(v) => set("farm_id", v)}
                options={farms.map((f) => ({ value: f.id, label: f.name }))}
                placeholder="Select farm"
              />
            </FormField>
            <FormField label="Size">
              <Input type="number" step="0.01" value={form.size ?? ""} onChange={(e) => set("size", e.target.value)} placeholder="5" />
            </FormField>
            <FormField label="Unit">
              <FormSelect value={form.unit} onValueChange={(v) => set("unit", v)} options={LAND_UNITS} />
            </FormField>
            <FormField label="Current crop">
              <Input value={form.current_crop || ""} onChange={(e) => set("current_crop", e.target.value)} placeholder="Maize" />
            </FormField>
            <FormField label="Growth stage">
              <FormSelect value={form.growth_stage} onValueChange={(v) => set("growth_stage", v)} options={GROWTH_STAGES} />
            </FormField>
            <FormField label="Irrigation status">
              <FormSelect value={form.irrigation_status} onValueChange={(v) => set("irrigation_status", v)} options={IRRIGATION_STATUS} />
            </FormField>
            <FormField label="Disease risk">
              <FormSelect value={form.disease_risk} onValueChange={(v) => set("disease_risk", v)} options={DISEASE_RISK} />
            </FormField>
            <FormField label="Soil type">
              <Input value={form.soil_type || ""} onChange={(e) => set("soil_type", e.target.value)} placeholder="Loam / Clay" />
            </FormField>
          </div>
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