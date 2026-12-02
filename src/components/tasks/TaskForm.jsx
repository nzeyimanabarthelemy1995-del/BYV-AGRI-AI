import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { TASK_PRIORITY, TASK_STATUS, TASK_MODULES, speciesLabel } from "@/lib/constants";
import { Loader2 } from "lucide-react";

const empty = {
  title: "", description: "", farm_id: "", module: "general",
  related_crop_id: "", related_livestock_id: "", related_inventory_id: "",
  assigned_to: "", due_date: "", priority: "medium", status: "pending",
};

export default function TaskForm({ open, onOpenChange, onSubmit, farms, crops, animals, items, initial }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (open) { setForm({ ...empty, ...(initial || {}) }); setError(""); } }, [open, initial]);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const farmCrops = crops.filter((c) => !form.farm_id || c.farm_id === form.farm_id);
  const farmAnimals = animals.filter((a) => !form.farm_id || a.farm_id === form.farm_id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Title is required.");
    if (!form.farm_id) return setError("Please select a farm.");
    setSaving(true); setError("");
    try {
      const payload = { ...form, title: form.title.trim() };
      // clear unrelated links
      if (form.module !== "crops") payload.related_crop_id = "";
      if (form.module !== "livestock" && form.module !== "health") payload.related_livestock_id = "";
      if (form.module !== "inventory") payload.related_inventory_id = "";
      await onSubmit(payload);
    } catch (err) { setError(err?.message || "Could not save task."); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-lg">
        <DialogHeader><DialogTitle>{initial ? "Edit task" : "Create task"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Title" required><Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Vaccinate 20 goats" /></FormField>
          <FormField label="Description"><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={2} /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Farm" required>
              <FormSelect value={form.farm_id} onValueChange={(v) => set("farm_id", v)} options={farms.map((f) => ({ value: f.id, label: f.name }))} placeholder="Select farm" />
            </FormField>
            <FormField label="Module">
              <FormSelect value={form.module} onValueChange={(v) => set("module", v)} options={TASK_MODULES} />
            </FormField>
            <FormField label="Priority"><FormSelect value={form.priority} onValueChange={(v) => set("priority", v)} options={TASK_PRIORITY} /></FormField>
            <FormField label="Status"><FormSelect value={form.status} onValueChange={(v) => set("status", v)} options={TASK_STATUS} /></FormField>
            <FormField label="Due date"><Input type="date" value={form.due_date || ""} onChange={(e) => set("due_date", e.target.value)} /></FormField>
            <FormField label="Assigned to"><Input value={form.assigned_to} onChange={(e) => set("assigned_to", e.target.value)} placeholder="Name / member" /></FormField>
          </div>

          {form.module === "crops" && (
            <FormField label="Related crop"><FormSelect value={form.related_crop_id} onValueChange={(v) => set("related_crop_id", v)} options={farmCrops.map((c) => ({ value: c.id, label: c.crop_name }))} placeholder="Select crop" allowEmpty /></FormField>
          )}
          {form.module === "livestock" && (
            <FormField label="Related animal / group"><FormSelect value={form.related_livestock_id} onValueChange={(v) => set("related_livestock_id", v)} options={farmAnimals.map((a) => ({ value: a.id, label: a.is_group ? (a.group_name || "Group") : (a.animal_id || speciesLabel(a.species)) }))} placeholder="Select" allowEmpty /></FormField>
          )}
          {form.module === "health" && (
            <FormField label="Related animal / group"><FormSelect value={form.related_livestock_id} onValueChange={(v) => set("related_livestock_id", v)} options={farmAnimals.map((a) => ({ value: a.id, label: a.is_group ? (a.group_name || "Group") : (a.animal_id || speciesLabel(a.species)) }))} placeholder="Select" allowEmpty /></FormField>
          )}
          {form.module === "inventory" && (
            <FormField label="Related item"><FormSelect value={form.related_inventory_id} onValueChange={(v) => set("related_inventory_id", v)} options={items.map((i) => ({ value: i.id, label: i.name }))} placeholder="Select item" allowEmpty /></FormField>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {initial ? "Save changes" : "Create task"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}