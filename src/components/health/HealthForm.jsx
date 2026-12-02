import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { HEALTH_STATUS, APPETITE, BEHAVIOR, speciesLabel } from "@/lib/constants";
import { Loader2 } from "lucide-react";

const empty = {
  farm_id: "", livestock_id: "", animal_group: "", observation_date: "",
  symptoms: "", observations: "", weight: "", weight_unit: "kg", temperature: "",
  appetite: "normal", behavior: "normal", health_status: "observation",
  treatment_notes: "", vaccination: false, vaccination_name: "", deworming: false,
  follow_up_date: "", professional_review: false, professional_notes: "",
};

const num = (v) => (v === "" || v == null ? undefined : Number(v));

export default function HealthForm({ open, onOpenChange, onSubmit, farms, animals, initial, submitLabel = "Create" }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) { setForm({ ...empty, observation_date: new Date().toISOString().slice(0, 10), ...(initial || {}) }); setError(""); }
  }, [open, initial]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const farmAnimals = animals.filter((a) => !form.farm_id || a.farm_id === form.farm_id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.farm_id) return setError("Please select a farm.");
    if (!form.observation_date) return setError("Observation date is required.");
    setSaving(true);
    setError("");
    try {
      await onSubmit({
        ...form,
        weight: num(form.weight),
        temperature: num(form.temperature),
      });
    } catch (err) {
      setError(err?.message || "Could not save health record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit health record" : "Record health observation"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Farm" required>
              <FormSelect value={form.farm_id} onValueChange={(v) => set("farm_id", v)} options={farms.map((f) => ({ value: f.id, label: f.name }))} placeholder="Select farm" />
            </FormField>
            <FormField label="Animal / group">
              <FormSelect value={form.livestock_id} onValueChange={(v) => set("livestock_id", v)} options={farmAnimals.map((a) => ({ value: a.id, label: a.is_group ? (a.group_name || "Group") : (a.animal_id || speciesLabel(a.species)) }))} placeholder="Select animal" allowEmpty />
            </FormField>
          </div>
          <FormField label="Observation date" required>
            <Input type="date" value={form.observation_date || ""} onChange={(e) => set("observation_date", e.target.value)} />
          </FormField>
          <FormField label="Symptoms" hint="What you observed — not a diagnosis.">
            <Input value={form.symptoms} onChange={(e) => set("symptoms", e.target.value)} placeholder="Coughing, reduced appetite…" />
          </FormField>
          <FormField label="Observations">
            <Textarea value={form.observations} onChange={(e) => set("observations", e.target.value)} rows={3} placeholder="Behaviour, environment, duration…" />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Weight">
              <Input type="number" step="0.1" value={form.weight ?? ""} onChange={(e) => set("weight", e.target.value)} placeholder="420" />
            </FormField>
            <FormField label="Temperature (°C)">
              <Input type="number" step="0.1" value={form.temperature ?? ""} onChange={(e) => set("temperature", e.target.value)} placeholder="39.0" />
            </FormField>
            <FormField label="Appetite">
              <FormSelect value={form.appetite} onValueChange={(v) => set("appetite", v)} options={APPETITE} />
            </FormField>
            <FormField label="Behavior">
              <FormSelect value={form.behavior} onValueChange={(v) => set("behavior", v)} options={BEHAVIOR} />
            </FormField>
            <FormField label="Health status">
              <FormSelect value={form.health_status} onValueChange={(v) => set("health_status", v)} options={HEALTH_STATUS} />
            </FormField>
            <FormField label="Follow-up date">
              <Input type="date" value={form.follow_up_date || ""} onChange={(e) => set("follow_up_date", e.target.value)} />
            </FormField>
          </div>
          <FormField label="Treatment notes">
            <Textarea value={form.treatment_notes} onChange={(e) => set("treatment_notes", e.target.value)} rows={2} placeholder="Action taken, products used as directed by a professional…" />
          </FormField>
          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-background/40 p-3 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!form.vaccination} onChange={(e) => set("vaccination", e.target.checked)} /> Vaccination</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!form.deworming} onChange={(e) => set("deworming", e.target.checked)} /> Deworming</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!form.professional_review} onChange={(e) => set("professional_review", e.target.checked)} /> Professional review requested</label>
          </div>
          {form.vaccination && (
            <FormField label="Vaccination name">
              <Input value={form.vaccination_name} onChange={(e) => set("vaccination_name", e.target.value)} placeholder="FMD booster" />
            </FormField>
          )}
          <FormField label="Professional / vet notes">
            <Textarea value={form.professional_notes} onChange={(e) => set("professional_notes", e.target.value)} rows={2} placeholder="To be completed by a qualified professional." />
          </FormField>
          <p className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning-foreground/90">
            BYV AGRI AI does not provide autonomous diagnoses or prescriptions. Use records for observation and professional review.
          </p>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {initial ? "Save changes" : submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}