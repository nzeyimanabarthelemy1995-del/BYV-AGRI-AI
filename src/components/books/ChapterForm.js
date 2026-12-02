import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { Loader2 } from "lucide-react";

const CHAPTER_STATUS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const empty = {
  chapter_number: 1, title: "", content: "", summary: "",
  estimated_reading_time: "", status: "draft",
};

// Dialog form for creating/editing a book chapter. Used by authors on the
// book detail page.
export default function ChapterForm({ open, onOpenChange, onSubmit, initial, submitLabel = "Create" }) {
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
    if (!form.title.trim()) return setError("Chapter title is required.");
    setSaving(true); setError("");
    try {
      await onSubmit({
        ...form,
        title: form.title.trim(),
        chapter_number: Number(form.chapter_number) || 1,
      });
    } catch (err) {
      setError(err?.message || "Could not save chapter.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit chapter" : "New chapter"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField label="Chapter #">
              <Input type="number" min={1} value={form.chapter_number} onChange={(e) => set("chapter_number", e.target.value)} />
            </FormField>
            <FormField label="Status">
              <FormSelect value={form.status} onValueChange={(v) => set("status", v)} options={CHAPTER_STATUS} />
            </FormField>
            <FormField label="Est. reading time">
              <Input value={form.estimated_reading_time || ""} onChange={(e) => set("estimated_reading_time", e.target.value)} placeholder="12 min" />
            </FormField>
          </div>
          <FormField label="Title" required>
            <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Chapter title" />
          </FormField>
          <FormField label="Summary">
            <Textarea value={form.summary} onChange={(e) => set("summary", e.target.value)} rows={2} />
          </FormField>
          <FormField label="Content (Markdown)">
            <Textarea value={form.content} onChange={(e) => set("content", e.target.value)} rows={10} />
          </FormField>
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