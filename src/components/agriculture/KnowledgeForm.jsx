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

const CATEGORIES = [
  { value: "crop_knowledge", label: "Crop Knowledge" },
  { value: "planning", label: "Crop Planning" },
  { value: "soil", label: "Soil" },
  { value: "irrigation", label: "Irrigation" },
  { value: "fertilization", label: "Fertilization" },
  { value: "pest_disease", label: "Pest & Disease" },
  { value: "harvest", label: "Harvest" },
  { value: "post_harvest", label: "Post-Harvest" },
  { value: "modern_farming", label: "Modern Farming" },
  { value: "general", label: "General" },
];
const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "sw", label: "Kiswahili" },
  { value: "rn", label: "Kirundi" },
];
const REVIEW_STATUS = [
  { value: "draft", label: "Draft" },
  { value: "pending_review", label: "Pending Review" },
  { value: "reviewed", label: "Reviewed" },
  { value: "published", label: "Published" },
];

const empty = {
  title: "", category: "crop_knowledge", crop: "", country: "", language: "en",
  description: "", steps: "", requirements: "", risks: "", season: "",
  soil: "", water: "", fertilizer: "", pests: "", diseases: "",
  prevention: "", harvest: "", post_harvest: "", source: "",
  review_status: "draft", last_reviewed: "",
};

// Comma/newline-separated text → array helper for the list fields.
const toArray = (v) =>
  (v || "")
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);

export default function KnowledgeForm({ open, onOpenChange, onSubmit, initial, submitLabel = "Create" }) {
  const [form, setForm] = useState({ ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      const i = initial || {};
      setForm({
        ...empty,
        ...i,
        steps: Array.isArray(i.steps) ? i.steps.join("\n") : (i.steps || ""),
        requirements: Array.isArray(i.requirements) ? i.requirements.join("\n") : (i.requirements || ""),
        risks: Array.isArray(i.risks) ? i.risks.join("\n") : (i.risks || ""),
      });
      setError("");
    }
  }, [open, initial]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Title is required.");
    if ((form.review_status === "reviewed" || form.review_status === "published") && !form.source?.trim()) {
      return setError("Reviewed or published records must cite a source. Do not publish unsourced claims.");
    }
    setSaving(true);
    setError("");
    try {
      await onSubmit({
        ...form,
        title: form.title.trim(),
        crop: form.crop.trim(),
        steps: toArray(form.steps),
        requirements: toArray(form.requirements),
        risks: toArray(form.risks),
      });
    } catch (err) {
      setError(err?.message || "Could not save knowledge record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit knowledge record" : "New agriculture knowledge record"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Title" required>
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Maize planting — best practice" />
            </FormField>
            <FormField label="Category" required>
              <FormSelect value={form.category} onValueChange={(v) => set("category", v)} options={CATEGORIES} />
            </FormField>
            <FormField label="Crop">
              <Input value={form.crop} onChange={(e) => set("crop", e.target.value)} placeholder="Maize / Beans / General" />
            </FormField>
            <FormField label="Country (code)">
              <Input value={form.country || ""} onChange={(e) => set("country", e.target.value)} placeholder="BI / KE / blank for global" />
            </FormField>
            <FormField label="Language">
              <FormSelect value={form.language} onValueChange={(v) => set("language", v)} options={LANGUAGES} />
            </FormField>
            <FormField label="Season">
              <Input value={form.season || ""} onChange={(e) => set("season", e.target.value)} placeholder="Rainy / Dry" />
            </FormField>
            <FormField label="Review status">
              <FormSelect value={form.review_status} onValueChange={(v) => set("review_status", v)} options={REVIEW_STATUS} />
            </FormField>
            <FormField label="Last reviewed">
              <Input type="date" value={form.last_reviewed || ""} onChange={(e) => set("last_reviewed", e.target.value)} />
            </FormField>
          </div>
          <FormField label="Description">
            <Textarea value={form.description || ""} onChange={(e) => set("description", e.target.value)} rows={2} placeholder="Short summary of this practice or knowledge." />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField label="Steps (one per line)">
              <Textarea value={form.steps} onChange={(e) => set("steps", e.target.value)} rows={3} />
            </FormField>
            <FormField label="Requirements (one per line)">
              <Textarea value={form.requirements} onChange={(e) => set("requirements", e.target.value)} rows={3} />
            </FormField>
            <FormField label="Risks (one per line)">
              <Textarea value={form.risks} onChange={(e) => set("risks", e.target.value)} rows={3} />
            </FormField>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Soil"><Input value={form.soil || ""} onChange={(e) => set("soil", e.target.value)} /></FormField>
            <FormField label="Water"><Input value={form.water || ""} onChange={(e) => set("water", e.target.value)} /></FormField>
            <FormField label="Fertilizer"><Input value={form.fertilizer || ""} onChange={(e) => set("fertilizer", e.target.value)} /></FormField>
            <FormField label="Pests"><Input value={form.pests || ""} onChange={(e) => set("pests", e.target.value)} /></FormField>
            <FormField label="Diseases"><Input value={form.diseases || ""} onChange={(e) => set("diseases", e.target.value)} /></FormField>
            <FormField label="Prevention"><Input value={form.prevention || ""} onChange={(e) => set("prevention", e.target.value)} /></FormField>
            <FormField label="Harvest"><Input value={form.harvest || ""} onChange={(e) => set("harvest", e.target.value)} /></FormField>
            <FormField label="Post-harvest"><Input value={form.post_harvest || ""} onChange={(e) => set("post_harvest", e.target.value)} /></FormField>
          </div>
          <FormField label="Source (required to publish)">
            <Input value={form.source || ""} onChange={(e) => set("source", e.target.value)} placeholder="Extension service / research paper / expert" />
          </FormField>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {initial ? "Save changes" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export { CATEGORIES, REVIEW_STATUS };