import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { INVENTORY_CATEGORIES, INVENTORY_STATUS, LAND_UNITS } from "@/lib/constants";
import { Loader2 } from "lucide-react";

const empty = {
  name: "", category: "other", quantity: "", unit: "kg",
  location: "", supplier: "", cost: "", reorder_level: "", status: "in_stock", notes: "",
};
const num = (v) => (v === "" || v == null ? undefined : Number(v));

export default function InventoryItemForm({ open, onOpenChange, onSubmit, farms, initial }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (open) { setForm({ ...empty, ...(initial || {}) }); setError(""); } }, [open, initial]);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Item name is required.");
    setSaving(true); setError("");
    try {
      await onSubmit({
        ...form, name: form.name.trim(),
        quantity: num(form.quantity) ?? 0,
        cost: num(form.cost), reorder_level: num(form.reorder_level) ?? 0,
      });
    } catch (err) { setError(err?.message || "Could not save item."); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-card sm:max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit item" : "New inventory item"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Item name" required><Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="NPK fertilizer" /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category" required><FormSelect value={form.category} onValueChange={(v) => set("category", v)} options={INVENTORY_CATEGORIES} /></FormField>
            <FormField label="Farm"><FormSelect value={form.farm_id} onValueChange={(v) => set("farm_id", v)} options={farms.map((f) => ({ value: f.id, label: f.name }))} placeholder="Optional" allowEmpty /></FormField>
            <FormField label="Opening quantity"><Input type="number" step="0.01" value={form.quantity ?? ""} onChange={(e) => set("quantity", e.target.value)} placeholder="0" /></FormField>
            <FormField label="Unit"><Input value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="kg" /></FormField>
            <FormField label="Reorder level"><Input type="number" step="0.01" value={form.reorder_level ?? ""} onChange={(e) => set("reorder_level", e.target.value)} placeholder="10" /></FormField>
            <FormField label="Cost / unit"><Input type="number" step="0.01" value={form.cost ?? ""} onChange={(e) => set("cost", e.target.value)} placeholder="0.00" /></FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Location"><Input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="Store A" /></FormField>
            <FormField label="Supplier"><Input value={form.supplier} onChange={(e) => set("supplier", e.target.value)} placeholder="AgroSupply" /></FormField>
          </div>
          <FormField label="Notes"><Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} /></FormField>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {initial ? "Save" : "Create"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}