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

const LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
  { value: "expert", label: "Expert" },
];
const STATUS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const empty = {
  title: "", description: "", category: "general", level: "beginner",
  instructor: "", thumbnail: "", duration: "", status: "draft",
};

export default function CourseForm({ open, onOpenChange, onSubmit, initial, submitLabel = "Create" }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) { setForm({ ...empty, ...(initial || {}) }); setError(""); }
  }, [open, initial]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Course title is required.");
    setSaving(true); setError("");
    try { await onSubmit({ ...form, title: form.title.trim() }); }
    catch (err) { setError(err?.message || "Could not save course."); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-lg">
        <DialogHeader><DialogTitle>{initial ? "Edit course" : "New course"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Title" required>
            <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Introduction to Maize Farming" />
          </FormField>
          <FormField label="Description">
            <Textarea value={form.description || ""} onChange={(e) => set("description", e.target.value)} rows={3} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category"><Input value={form.category || ""} onChange={(e) => set("category", e.target.value)} placeholder="Crop / Livestock / General" /></FormField>
            <FormField label="Level"><FormSelect value={form.level} onValueChange={(v) => set("level", v)} options={LEVELS} /></FormField>
            <FormField label="Instructor"><Input value={form.instructor || ""} onChange={(e) => set("instructor", e.target.value)} /></FormField>
            <FormField label="Duration"><Input value={form.duration || ""} onChange={(e) => set("duration", e.target.value)} placeholder="3 hours" /></FormField>
            <FormField label="Thumbnail URL"><Input value={form.thumbnail || ""} onChange={(e) => set("thumbnail", e.target.value)} placeholder="https://…" /></FormField>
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