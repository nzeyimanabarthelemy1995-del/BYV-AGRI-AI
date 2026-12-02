import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

const UNITS = ["piece", "kg", "ton", "bag", "liter", "crate", "dozen", "box"];
const CONDITIONS = ["new", "used", "fresh", "processed"];

const empty = {
  title: "", description: "", category: "general", subcategory: "",
  price: 0, currency: "USD", quantity_available: 1, unit: "piece", condition: "fresh",
  country: "", region: "", locality: "", tags: "", images: "",
};

export default function ListingForm({ open, onOpenChange, categories = [], initial, onSubmit, busy }) {
  const [form, setForm] = useState(empty);

  useEffect(() => {
    if (initial) {
      setForm({
        title: initial.title || "",
        description: initial.description || "",
        category: initial.category || "general",
        subcategory: initial.subcategory || "",
        price: initial.price || 0,
        currency: initial.currency || "USD",
        quantity_available: initial.quantity_available || 1,
        unit: initial.unit || "piece",
        condition: initial.condition || "fresh",
        country: initial.country || "",
        region: initial.region || "",
        locality: initial.locality || "",
        tags: (initial.tags || []).join(", "),
        images: (initial.images || []).join(", "),
      });
    } else {
      setForm(empty);
    }
  }, [initial, open]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      subcategory: form.subcategory.trim(),
      price: Number(form.price) || 0,
      currency: form.currency.trim() || "USD",
      quantity_available: Number(form.quantity_available) || 1,
      unit: form.unit,
      condition: form.condition,
      country: form.country.trim(),
      region: form.region.trim(),
      locality: form.locality.trim(),
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      images: form.images.split(",").map((t) => t.trim()).filter(Boolean),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit listing" : "New listing"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={form.title} onChange={set("title")} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="category">Category</Label>
              <select id="category" value={form.category} onChange={set("category")} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                <option value="general">General</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="condition">Condition</Label>
              <select id="condition" value={form.condition} onChange={set("condition")} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="price">Price</Label>
              <Input id="price" type="number" min="0" step="0.01" value={form.price} onChange={set("price")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="currency">Currency</Label>
              <Input id="currency" value={form.currency} onChange={set("currency")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="qty">Quantity available</Label>
              <Input id="qty" type="number" min="0" step="1" value={form.quantity_available} onChange={set("quantity_available")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="unit">Unit</Label>
              <select id="unit" value={form.unit} onChange={set("unit")} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="desc">Description</Label>
            <textarea id="desc" value={form.description} onChange={set("description")} rows={3} className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="country">Country</Label>
              <Input id="country" value={form.country} onChange={set("country")} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="region">Region</Label>
              <Input id="region" value={form.region} onChange={set("region")} />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="locality">Locality</Label>
            <Input id="locality" value={form.locality} onChange={set("locality")} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="tags">Tags (comma-separated)</Label>
            <Input id="tags" value={form.tags} onChange={set("tags")} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="images">Image URLs (comma-separated)</Label>
            <Input id="images" value={form.images} onChange={set("images")} placeholder="https://…" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}