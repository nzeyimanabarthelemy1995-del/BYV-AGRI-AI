import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { INVENTORY_TX_TYPES } from "@/lib/constants";
import { Loader2 } from "lucide-react";

const empty = { type: "stock_in", quantity: "", unit: "kg", reason: "", from_location: "", to_location: "", notes: "" };
const num = (v) => (v === "" || v == null ? undefined : Number(v));

export default function InventoryTransactionForm({ open, onOpenChange, onSubmit, item }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (open) { setForm({ ...empty, unit: item?.unit || "kg" }); setError(""); } }, [open, item]);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!item) return;
    if (form.quantity === "" || form.quantity == null) return setError("Quantity is required.");
    setSaving(true); setError("");
    try { await onSubmit({ ...form, quantity: num(form.quantity) }); }
    catch (err) { setError(err?.message || "Could not record movement."); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-card sm:max-w-md">
        <DialogHeader><DialogTitle>Stock movement — {item?.name}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Movement type" required>
            <FormSelect value={form.type} onValueChange={(v) => set("type", v)} options={INVENTORY_TX_TYPES} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Quantity" required><Input type="number" step="0.01" value={form.quantity ?? ""} onChange={(e) => set("quantity", e.target.value)} placeholder="10" /></FormField>
            <FormField label="Unit"><Input value={form.unit} onChange={(e) => set("unit", e.target.value)} /></FormField>
          </div>
          {form.type === "transfer" && (
            <div className="grid grid-cols-2 gap-3">
              <FormField label="From"><Input value={form.from_location} onChange={(e) => set("from_location", e.target.value)} placeholder="Store A" /></FormField>
              <FormField label="To"><Input value={form.to_location} onChange={(e) => set("to_location", e.target.value)} placeholder="Store B" /></FormField>
            </div>
          )}
          <FormField label="Reason"><Input value={form.reason} onChange={(e) => set("reason", e.target.value)} placeholder="Purchase / Consumption / Sale / Correction" /></FormField>
          <FormField label="Notes"><Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} /></FormField>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Record movement</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}