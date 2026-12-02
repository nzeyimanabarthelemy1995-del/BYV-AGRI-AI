import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { SPECIES_OPTIONS, HEALTH_STATUS } from "@/lib/constants";
import { Loader2 } from "lucide-react";

const empty = {
  animal_id: "", is_group: false, group_name: "", species: "cattle",
  breed: "", sex: "mixed", birth_date: "", weight: "", weight_unit: "kg",
  count: 1, health_status: "healthy", vaccination_due: "",
  production_type: "", production_stage: "", location: "", status: "active", notes: "",
};

const num = (v) => (v === "" || v == null ? undefined : Number(v));

export default function LivestockForm({ open, onOpenChange, onSubmit, farms, initial, submitLabel = "Create" }) {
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
    if (!form.farm_id) return setError("Please select a farm.");
    if (!form.species) return setError("Species is required.");
    if (form.is_group && !form.group_name?.trim() && !form.count) return setError("Provide a group name or count for a group record.");
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        species_label: SPECIES_OPTIONS.find((s) => s.value === form.species)?.label || form.species,
        count: form.is_group ? num(form.count) || 1 : 1,
        weight: num(form.weight),
        animal_id: form.is_group ? "" : form.animal_id,
      };
      await onSubmit(payload);
    } catch (err) {
      setError(err?.message || "Could not save livestock record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit livestock" : "Record livestock"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Farm" required>
            <FormSelect value={form.farm_id} onValueChange={(v) => set("farm_id", v)} options={farms.map((f) => ({ value: f.id, label: f.name }))} placeholder="Select farm" />
          </FormField>

          <FormField label="Record type">
            <div className="flex gap-2">
              <Choice active={!form.is_group} onClick={() => set("is_group", false)}>Individual animal</Choice>
              <Choice active={!!form.is_group} onClick={() => set("is_group", true)}>Group / herd / flock</Choice>
            </div>
          </FormField>

          {form.is_group ? (
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Group name">
                <Input value={form.group_name} onChange={(e) => set("group_name", e.target.value)} placeholder="Layer flock A" />
              </FormField>
              <FormField label="Count">
                <Input type="number" value={form.count ?? ""} onChange={(e) => set("count", e.target.value)} placeholder="50" />
              </FormField>
            </div>
          ) : (
            <FormField label="Animal ID / tag">
              <Input value={form.animal_id} onChange={(e) => set("animal_id", e.target.value)} placeholder="C-0142" />
            </FormField>
          )}

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Species *">
              <FormSelect value={form.species} onValueChange={(v) => set("species", v)} options={SPECIES_OPTIONS} />
            </FormField>
            <FormField label="Breed">
              <Input value={form.breed} onChange={(e) => set("breed", e.target.value)} placeholder="Friesian" />
            </FormField>
            <FormField label="Sex">
              <FormSelect value={form.sex} onValueChange={(v) => set("sex", v)} options={[{ value: "male", label: "Male" }, { value: "female", label: "Female" }, { value: "mixed", label: "Mixed" }]} />
            </FormField>
            <FormField label="Birth date">
              <Input type="date" value={form.birth_date || ""} onChange={(e) => set("birth_date", e.target.value)} />
            </FormField>
            <FormField label="Weight">
              <Input type="number" step="0.1" value={form.weight ?? ""} onChange={(e) => set("weight", e.target.value)} placeholder="450" />
            </FormField>
            <FormField label="Health status">
              <FormSelect value={form.health_status} onValueChange={(v) => set("health_status", v)} options={HEALTH_STATUS} />
            </FormField>
            <FormField label="Production type">
              <Input value={form.production_type || ""} onChange={(e) => set("production_type", e.target.value)} placeholder="Dairy / Eggs / Beef" />
            </FormField>
            <FormField label="Vaccination due">
              <Input type="date" value={form.vaccination_due || ""} onChange={(e) => set("vaccination_due", e.target.value)} />
            </FormField>
          </div>
          <FormField label="Location">
            <Input value={form.location || ""} onChange={(e) => set("location", e.target.value)} placeholder="Paddock 2" />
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

function Choice({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick}
      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${active ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}>
      {children}
    </button>
  );
}