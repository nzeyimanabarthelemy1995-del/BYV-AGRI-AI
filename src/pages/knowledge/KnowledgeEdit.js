import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { isPlatformAdmin } from "@/lib/access";
import {
  getKnowledge, updateKnowledge, submitForReview, reviewKnowledge,
  publishKnowledge, archiveKnowledge,
} from "@/lib/knowledgeService";
import KnowledgeEditor from "@/components/knowledge/KnowledgeEditor";
import KnowledgePreview from "@/components/knowledge/KnowledgePreview";
import KnowledgeReviewPanel from "@/components/knowledge/KnowledgeReviewPanel";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, Eye, Pencil } from "lucide-react";

export default function KnowledgeEdit() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("edit"); // edit | preview

  const admin = isPlatformAdmin(user);
  const isAuthor = record && (record.author_id === user?.id || record.created_by_id === user?.id);
  const canEdit = admin || isAuthor;
  const canReview = admin || isAuthor;
  const canPublish = admin;

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const rec = await getKnowledge(id);
        if (!active) return;
        setRecord(rec);
      } catch (err) {
        if (active) setError(err?.message || "Could not load knowledge record.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id]);

  const handleSave = async (data) => {
    setSubmitting(true);
    try {
      await updateKnowledge(user, id, data);
      const rec = await getKnowledge(id);
      setRecord(rec);
    } catch (err) {
      setError(err?.message || "Could not save.");
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  const run = async (fn) => {
    setBusy(true); setError("");
    try {
      await fn();
      setRecord(await getKnowledge(id));
    } catch (err) {
      setError(err?.message || "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }
  if (error && !record) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
        <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Crop Knowledge", to: "/agriculture/knowledge" }, { label: "Edit" }]} />
        <p className="text-sm text-destructive">{error}</p>
        <Link to="/agriculture/knowledge" className="text-sm text-primary hover:underline">Back to knowledge</Link>
      </div>
    );
  }

  if (!canEdit) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
        <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Crop Knowledge", to: "/agriculture/knowledge" }, { label: record?.title || "Edit" }]} />
        <p className="text-sm text-muted-foreground">You can only edit knowledge records you authored. Platform admins can edit any record.</p>
        <Button variant="outline" onClick={() => navigate(-1)}>Back</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Crop Knowledge", to: "/agriculture/knowledge" }, { label: record?.title || "Edit" }]} />
      <PageHeader title="Edit knowledge record" subtitle={record?.title}>
        <Link to="/agriculture/knowledge" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
      </PageHeader>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2">
        <Button size="sm" variant={mode === "edit" ? "default" : "outline"} onClick={() => setMode("edit")}>
          <Pencil className="mr-1.5 h-4 w-4" /> Edit
        </Button>
        <Button size="sm" variant={mode === "preview" ? "default" : "outline"} onClick={() => setMode("preview")}>
          <Eye className="mr-1.5 h-4 w-4" /> Preview
        </Button>
      </div>

      {mode === "preview" ? (
        <KnowledgePreview record={record} />
      ) : (
        <div className="rounded-2xl border border-border bg-card p-5">
          <KnowledgeEditor initial={record} onSubmit={handleSave} submitting={submitting} submitLabel="Save changes" onPreview={() => setMode("preview")} />
        </div>
      )}

      <KnowledgeReviewPanel
        record={record}
        canReview={canReview}
        canPublish={canPublish}
        busy={busy}
        onSubmitReview={() => run(() => submitForReview(user, id))}
        onApprove={() => run(() => reviewKnowledge(user, id, { approved: true }))}
        onPublish={() => run(() => publishKnowledge(user, id))}
        onArchive={() => run(() => archiveKnowledge(user, id))}
      />
    </div>
  );
}