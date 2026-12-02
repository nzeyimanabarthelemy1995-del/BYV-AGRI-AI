import React, { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import FormField from "@/components/shared/FormField";
import KnowledgeCategorySelector from "./KnowledgeCategorySelector";
import KnowledgeTagSelector from "./KnowledgeTagSelector";
import KnowledgeStatusBadge from "./KnowledgeStatusBadge";
import {
  KNOWLEDGE_STATUS, KNOWLEDGE_VISIBILITY, LANGUAGES,
} from "@/lib/knowledgeCategories";
import { Loader2, Save, Eye } from "lucide-react";

const empty = {
  title: "", slug: "", summary: "", content: "", category: "general",
  subcategory: "", crop: "", livestock: "", tags: [], language: "en",
  country: "", source: "", source_url: "", status: "draft", visibility: "public",
  featured: false, description: "",
};

// Full knowledge authoring form used by the create/edit pages. Handles
// draft saving and (for authorized users) status transitions. Validation:
// title + category required; source required to publish (service-enforced).
export default function KnowledgeEditor({
  initial, onSubmit, onPreview, submitting, submitLabel = "Save",
}) {
  const [form, setForm] = useState({ ...empty });
  const [error, setError] = useState("");

  useEffect(() => {
    if (initial) setForm({ ...empty, ...initial, tags: initial.tags || [] });
    else setForm({ ...empty });
    setError("");
  }, [initial]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = (e, { status } = {}) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Title is required.");
    if (!form.category) return setError("Category is required.");
    if (status === "published" && !form.source?.trim()) {
      return setError("Publishing requires a source citation. Do not publish unsourced claims.");
    }
    setError("");
    onSubmit({ ...form, title: form.title.trim(), status: status || form.status });
  };

  return (
    <form onSubmit={(e) => handleSubmit(e, {})} className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField label="Title" required>
          <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Maize planting — best practice" />
        </FormField>
        <FormField label="Slug">
          <Input value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="auto-generated if blank" />
        </FormField>
        <FormField label="Category" required>
          <KnowledgeCategorySelector value={form.category} onValueChange={(v) => set("category", v)} />
        </FormField>
        <FormField label="Subcategory">
          <Input value={form.subcategory} onChange={(e) => set("subcategory", e.target.value)} />
        </FormField>
        <FormField label="Crop">
          <Input value={form.crop} onChange={(e) => set("crop", e.target.value)} placeholder="Maize / Beans / blank for general" />
        </FormField>
        <FormField label="Livestock">
          <Input value={form.livestock} onChange={(e) => set("livestock", e.target.value)} placeholder="Cattle / Poultry / blank" />
        </FormField>
        <FormField label="Language">
          <select
            value={form.language}
            onChange={(e) => set("language", e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </FormField>
        <FormField label="Country (code)">
          <Input value={form.country || ""} onChange={(e) => set("country", e.target.value)} placeholder="BI / KE / blank for global" />
        </FormField>
      </div>

      <FormField label="Summary">
        <Textarea value={form.summary} onChange={(e) => set("summary", e.target.value)} rows={2} placeholder="Short summary shown in lists and search." />
      </FormField>

      <FormField label="Content (Markdown)">
        <Textarea value={form.content} onChange={(e) => set("content", e.target.value)} rows={12} placeholder="Full article body in Markdown…" />
      </FormField>

      <FormField label="Tags">
        <KnowledgeTagSelector value={form.tags} onValueChange={(v) => set("tags", v)} />
      </FormField>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField label="Source (required to publish)">
          <Input value={form.source} onChange={(e) => set("source", e.target.value)} placeholder="Extension service / research paper / expert" />
        </FormField>
        <FormField label="Source URL">
          <Input value={form.source_url} onChange={(e) => set("source_url", e.target.value)} placeholder="https://…" />
        </FormField>
        <FormField label="Status">
          <select
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            {KNOWLEDGE_STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </FormField>
        <FormField label="Visibility">
          <select
            value={form.visibility}
            onChange={(e) => set("visibility", e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            {KNOWLEDGE_VISIBILITY.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
          </select>
        </FormField>
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground">
        <input type="checkbox" checked={!!form.featured} onChange={(e) => set("featured", e.target.checked)} className="h-4 w-4 rounded border-border" />
        Feature this record on the agriculture dashboard
      </label>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          Current status: <KnowledgeStatusBadge status={form.status} />
        </div>
        <div className="flex flex-wrap gap-2">
          {onPreview && (
            <Button type="button" variant="outline" onClick={onPreview}>
              <Eye className="mr-1.5 h-4 w-4" /> Preview
            </Button>
          )}
          <Button type="submit" disabled={submitting}>
            {submitting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}