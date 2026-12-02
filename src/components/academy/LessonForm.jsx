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

const STATUS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
];

const empty = { title: "", content: "", order: 0, duration: "", status: "draft" };

export default function LessonForm({ open, onOpenChange, onSubmit, initial, submitLabel = "Create" }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) { setForm({ ...empty, ...(initial || {}) }); setError(""); }
  }, [open, initial]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Lesson title is required.");
    setSaving(true); setError("");
    try { await onSubmit({ ...form, title: form.title.trim(), order: Number(form.order) || 0 }); }
    catch (err) { setError(err?.message || "Could not save lesson."); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-lg">
        <DialogHeader><DialogTitle>{initial ? "Edit lesson" : "New lesson"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Title" required><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></FormField>
          <FormField label="Content (Markdown)" hint="Supports Markdown. Learners see this rendered.">
            <Textarea value={form.content || ""} onChange={(e) => set("content", e.target.value)} rows={8} className="font-mono text-xs" />
          </FormField>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Order"><Input type="number" value={form.order ?? 0} onChange={(e) => set("order", e.target.value)} /></FormField>
            <FormField label="Duration"><Input value={form.duration || ""} onChange={(e) => set("duration", e.target.value)} placeholder="15 min" /></FormField>
            <FormField label="Status"><FormSelect value={form.status} onValueChange={(v) => set("status", v)} options={STATUS} /></FormField>
          </div>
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