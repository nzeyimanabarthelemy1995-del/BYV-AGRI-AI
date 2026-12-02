import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { createKnowledge, slugify } from "@/lib/knowledgeService";
import KnowledgeEditor from "@/components/knowledge/KnowledgeEditor";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function KnowledgeCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (data) => {
    setSubmitting(true); setError("");
    try {
      const payload = { ...data, slug: data.slug || slugify(data.title) };
      const created = await createKnowledge(user, payload);
      navigate(`/agriculture/knowledge/${created.id}/edit`);
    } catch (err) {
      setError(err?.message || "Could not create knowledge record.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Crop Knowledge", to: "/agriculture/knowledge" }, { label: "New record" }]} />
      <PageHeader title="New knowledge record" subtitle="Create a draft agricultural knowledge article. A source citation is required before publishing — never publish unsourced claims." />
      <Link to="/agriculture/knowledge" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to knowledge
      </Link>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="rounded-2xl border border-border bg-card p-5">
        <KnowledgeEditor onSubmit={handleSubmit} submitting={submitting} submitLabel="Create draft" />
      </div>
    </div>
  );
}