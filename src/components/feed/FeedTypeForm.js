import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { FEED_CATEGORIES } from "@/lib/constants";
import { Loader2 } from "lucide-react";

const empty = { name: "", category: "mixed", unit: "kg", cost: "", supplier: "", protein_percentage: "", notes: "" };
const num = (v) => (v === "" || v == null ? undefined : Number(v));

export default function FeedTypeForm({ open, onOpenChange, onSubmit, initial }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (open) { setForm({ ...empty, ...(initial || {}) }); setError(""); } }, [open, initial]);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Feed name is required.");
    setSaving(true); setError("");
    try {
      await onSubmit({ ...form, name: form.name.trim(), cost: num(form.cost), protein_percentage: num(form.protein_percentage) });
    } catch (err) { setError(err?.message || "Could not save feed type."); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-card sm:max-w-md">
        <DialogHeader><DialogTitle>{initial ? "Edit feed type" : "New feed type"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Feed name" required><Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Dairy concentrate" /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category"><FormSelect value={form.category} onValueChange={(v) => set("category", v)} options={FEED_CATEGORIES} /></FormField>
            <FormField label="Unit"><Input value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="kg" /></FormField>
            <FormField label="Cost / unit"><Input type="number" step="0.01" value={form.cost ?? ""} onChange={(e) => set("cost", e.target.value)} placeholder="0.00" /></FormField>
            <FormField label="Protein %"><Input type="number" step="0.1" value={form.protein_percentage ?? ""} onChange={(e) => set("protein_percentage", e.target.value)} placeholder="16" /></FormField>
          </div>
          <FormField label="Supplier"><Input value={form.supplier} onChange={(e) => set("supplier", e.target.value)} placeholder="AgroSupply Ltd" /></FormField>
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