import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { base44 } from "@/api/base44Client";
import { logAudit } from "@/lib/audit";
import { useAgricultureAI, AI_CATEGORIES } from "@/lib/agricultureAI";
import { withOrg } from "@/lib/org";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Bot, Loader2, Sparkles, AlertTriangle, ListChecks } from "lucide-react";

export default function AIFarmer() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const navigate = useNavigate();
  const { ask, loading, result, error, farms } = useAgricultureAI();
  const [farmId, setFarmId] = useState("");
  const [category, setCategory] = useState("planning");
  const [question, setQuestion] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    await ask({ profile, farmId: farmId || (farms[0]?.id || ""), category, question });
    await logAudit({ user, action: "ai.guidance.request", resource: "AgricultureAI", meta: { category } });
  };

  const createSuggestedTask = async () => {
    const t = result?.suggested_task;
    if (!t?.title) return;
    try {
      const org = user?.data?.organization_id;
      const farm = (farmId || farms[0]?.id) || "";
      const today = new Date();
      const due = t.due_date || new Date(today.getTime() + 3 * 86400000).toISOString().slice(0, 10);
      const task = await base44.entities.Task.create(withOrg(user, {
        farm_id: farm, organization_id: org,
        title: t.title, due_date: due,
        module: t.module || "crops", status: "pending", priority: "medium",
      }));
      navigate("/tasks");
      return task;
    } catch {
      // non-blocking
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
      <PageHeader title="AI Farmer Assistant" subtitle="Guidance grounded in your real farm records — not a substitute for a local agronomist." />

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-card p-5">
        {farms.length > 0 && (
          <FormField label="Farm">
            <div className="max-w-xs">
              <FormSelect value={farmId || farms[0]?.id} onValueChange={setFarmId} options={farms.map((f) => ({ value: f.id, label: f.name }))} />
            </div>
          </FormField>
        )}
        <FormField label="Guidance topic">
          <div className="max-w-xs">
            <FormSelect value={category} onValueChange={setCategory} options={AI_CATEGORIES} />
          </div>
        </FormField>
        <FormField label="Your question">
          <Textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} placeholder="e.g. My tomatoes are 3 weeks old — what should I focus on?" />
        </FormField>
        <Button type="submit" disabled={loading || !farms.length}>
          {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />} Get guidance
        </Button>
        {!farms.length && <p className="text-xs text-muted-foreground">Create a farm first so the assistant has real context.</p>}
      </form>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading && (
        <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      )}

      {!loading && !result && !error && (
        <EmptyState icon={Bot} title="Ask anything about your farm" description="The assistant combines your farm, fields, crops, seasons and activities to give safe, structured guidance." />
      )}

      {result && !loading && (
        <div className="space-y-3">
          <Section icon={Bot} label="Known data" text={result.known_data} />
          <Section icon={Sparkles} label="Recommendation" text={result.recommendation} tone="primary" />
          <Section icon={AlertTriangle} label="Uncertainty" text={result.uncertainty} tone="warning" />
          <Section icon={ListChecks} label="Missing information" text={result.missing_information} />
          {result.suggested_task?.title && (
            <div className="rounded-2xl border border-primary/40 bg-primary/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Suggested task</p>
              <p className="mt-1 font-medium text-foreground">{result.suggested_task.title}</p>
              {result.suggested_task.due_date && <p className="text-xs text-muted-foreground">Due: {result.suggested_task.due_date}</p>}
              <Button size="sm" className="mt-3" onClick={createSuggestedTask}><ListChecks className="mr-1.5 h-4 w-4" /> Create task</Button>
            </div>
          )}
        </div>
      )}

      <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <AlertTriangle className="h-3.5 w-3.5 text-warning" />
        AI guidance is advisory. Always confirm chemical use and diagnoses with a qualified local professional.
      </p>
    </div>
  );
}

function Section({ icon: Icon, label, text, tone }) {
  const toneClass = tone === "primary" ? "border-primary/30 bg-primary/5" : tone === "warning" ? "border-warning/30 bg-warning/5" : "border-border bg-card";
  return (
    <div className={`rounded-2xl border p-4 ${toneClass}`}>
      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{text || "—"}</p>
    </div>
  );
}