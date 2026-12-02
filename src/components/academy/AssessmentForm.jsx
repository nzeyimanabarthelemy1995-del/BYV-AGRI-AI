import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { Loader2, Plus, Trash2 } from "lucide-react";

const STATUS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
];

const emptyQuestion = { question: "", options: ["", ""], correct_index: 0 };
const empty = { title: "", description: "", questions: [structuredClone(emptyQuestion)], pass_score: 70, status: "draft" };

export default function AssessmentForm({ open, onOpenChange, onSubmit, initial, submitLabel = "Create" }) {
  const [form, setForm] = useState({ ...empty, questions: [structuredClone(emptyQuestion)] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      const q = initial?.questions?.length ? initial.questions.map((q) => ({ ...q, options: [...(q.options || [])] })) : [structuredClone(emptyQuestion)];
      setForm({ ...empty, ...(initial || {}), questions: q });
      setError("");
    }
  }, [open, initial]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const setQ = (i, patch) => setForm((p) => {
    const qs = p.questions.map((q, idx) => (idx === i ? { ...q, ...patch } : q));
    return { ...p, questions: qs };
  });
  const setOption = (qi, oi, val) => setForm((p) => {
    const qs = p.questions.map((q, idx) => idx === qi ? { ...q, options: q.options.map((o, j) => (j === oi ? val : o)) } : q);
    return { ...p, questions: qs };
  });
  const addQuestion = () => setForm((p) => ({ ...p, questions: [...p.questions, structuredClone(emptyQuestion)] }));
  const removeQuestion = (i) => setForm((p) => ({ ...p, questions: p.questions.filter((_, idx) => idx !== i) }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError("Assessment title is required.");
    const clean = form.questions.map((q) => ({
      question: q.question?.trim() || "",
      options: (q.options || []).map((o) => o?.trim() || "").filter(Boolean),
      correct_index: Number(q.correct_index) || 0,
    })).filter((q) => q.question && q.options.length >= 2);
    if (clean.length === 0) return setError("Add at least one question with a question text and 2+ options.");
    setSaving(true); setError("");
    try { await onSubmit({ ...form, title: form.title.trim(), pass_score: Number(form.pass_score) || 70, questions: clean }); }
    catch (err) { setError(err?.message || "Could not save assessment."); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-2xl">
        <DialogHeader><DialogTitle>{initial ? "Edit assessment" : "New assessment"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Title" required><Input value={form.title} onChange={(e) => set("title", e.target.value)} /></FormField>
          <FormField label="Description"><Textarea value={form.description || ""} onChange={(e) => set("description", e.target.value)} rows={2} /></FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Pass score (%)"><Input type="number" min={0} max={100} value={form.pass_score ?? 70} onChange={(e) => set("pass_score", e.target.value)} /></FormField>
            <FormField label="Status"><FormSelect value={form.status} onValueChange={(v) => set("status", v)} options={STATUS} /></FormField>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">Questions</p>
              <Button type="button" size="sm" variant="outline" onClick={addQuestion}><Plus className="mr-1 h-4 w-4" /> Add question</Button>
            </div>
            {form.questions.map((q, qi) => (
              <div key={qi} className="space-y-2 rounded-lg border border-border bg-background/40 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">Question {qi + 1}</span>
                  {form.questions.length > 1 && (
                    <Button type="button" size="icon" variant="ghost" onClick={() => removeQuestion(qi)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  )}
                </div>
                <Input value={q.question} onChange={(e) => setQ(qi, { question: e.target.value })} placeholder="Question text" />
                <div className="space-y-1.5">
                  {(q.options || []).map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input type="radio" name={`correct-${qi}`} checked={q.correct_index === oi} onChange={() => setQ(qi, { correct_index: oi })} className="h-4 w-4 accent-primary" />
                      <Input value={opt} onChange={(e) => setOption(qi, oi, e.target.value)} placeholder={`Option ${oi + 1}`} className="h-8" />
                      {(q.options || []).length > 2 && (
                        <Button type="button" size="icon" variant="ghost" onClick={() => setQ(qi, { options: q.options.filter((_, j) => j !== oi), correct_index: Math.min(q.correct_index, q.options.length - 2) })}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                      )}
                    </div>
                  ))}
                  <Button type="button" size="sm" variant="ghost" onClick={() => setQ(qi, { options: [...q.options, ""] })}><Plus className="mr-1 h-3.5 w-3.5" /> Add option</Button>
                </div>
                <p className="text-[11px] text-muted-foreground">Select the radio button next to the correct answer.</p>
              </div>
            ))}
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