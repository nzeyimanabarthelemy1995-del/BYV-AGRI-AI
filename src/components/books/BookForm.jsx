import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import KnowledgeTagSelector from "@/components/knowledge/KnowledgeTagSelector";
import {
  KNOWLEDGE_CATEGORIES, LANGUAGES, BOOK_STATUS, BOOK_VISIBILITY,
} from "@/lib/knowledgeCategories";
import { Loader2 } from "lucide-react";

const empty = {
  title: "", subtitle: "", description: "", cover_image: "", category: "general",
  language: "en", visibility: "free", price: 0, currency: "USD",
  isbn_or_identifier: "", source: "", tags: [], featured: false,
  estimated_reading_time: "", status: "draft",
};

// Dialog form for creating/editing a book. ISBNs are never fabricated — the
// field is optional and only stored when provided.
export default function BookForm({ open, onOpenChange, onSubmit, initial, submitLabel = "Create" }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setForm({ ...empty, ...(initial || {}), tags: initial?.tags || [] });
      setError("");
    }
  }, [open, initial]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Title is required.");
    setSaving(true); setError("");
    try {
      await onSubmit({
        ...form,
        title: form.title.trim(),
        price: Number(form.price) || 0,
      });
    } catch (err) {
      setError(err?.message || "Could not save book.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit book" : "New book"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Title" required>
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} />
            </FormField>
            <FormField label="Subtitle">
              <Input value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} />
            </FormField>
            <FormField label="Category">
              <FormSelect value={form.category} onValueChange={(v) => set("category", v)} options={KNOWLEDGE_CATEGORIES} />
            </FormField>
            <FormField label="Language">
              <FormSelect value={form.language} onValueChange={(v) => set("language", v)} options={LANGUAGES} />
            </FormField>
            <FormField label="Visibility">
              <FormSelect value={form.visibility} onValueChange={(v) => set("visibility", v)} options={BOOK_VISIBILITY} />
            </FormField>
            <FormField label="Status">
              <FormSelect value={form.status} onValueChange={(v) => set("status", v)} options={BOOK_STATUS} />
            </FormField>
            <FormField label="Price">
              <Input type="number" min={0} step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} disabled={form.visibility !== "purchase"} />
            </FormField>
            <FormField label="Currency">
              <Input value={form.currency} onChange={(e) => set("currency", e.target.value)} />
            </FormField>
            <FormField label="ISBN / identifier">
              <Input value={form.isbn_or_identifier} onChange={(e) => set("isbn_or_identifier", e.target.value)} placeholder="optional — never fabricated" />
            </FormField>
            <FormField label="Est. reading time">
              <Input value={form.estimated_reading_time} onChange={(e) => set("estimated_reading_time", e.target.value)} placeholder="e.g. 2 hours" />
            </FormField>
            <FormField label="Cover image URL">
              <Input value={form.cover_image} onChange={(e) => set("cover_image", e.target.value)} placeholder="https://… or upload" />
            </FormField>
          </div>
          <FormField label="Description">
            <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={3} />
          </FormField>
          <FormField label="Source / attribution">
            <Input value={form.source} onChange={(e) => set("source", e.target.value)} placeholder="Origin of the content" />
          </FormField>
          <FormField label="Tags">
            <KnowledgeTagSelector value={form.tags} onValueChange={(v) => set("tags", v)} />
          </FormField>
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input type="checkbox" checked={!!form.featured} onChange={(e) => set("featured", e.target.checked)} className="h-4 w-4 rounded border-border" />
            Feature this book on the agriculture dashboard
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {initial ? "Save" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}