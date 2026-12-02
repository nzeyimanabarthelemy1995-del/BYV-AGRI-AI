import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { logAudit } from "@/lib/audit";
import { submitAssessment, getUserAttempts } from "@/lib/academy";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Loader2, CheckCircle2, XCircle, ArrowLeft } from "lucide-react";

export default function AssessmentTake() {
  const { assessmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [assessment, setAssessment] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const a = await base44.entities.Assessment.get(assessmentId);
      setAssessment(a);
      setAnswers(new Array((a.questions || []).length).fill(-1));
      setAttempts(await getUserAttempts(user.id));
    } catch (err) {
      setError(err?.message || "Could not load assessment.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [assessmentId]);

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (error || !assessment) return (
    <div className="mx-auto max-w-3xl p-6">
      <p className="text-sm text-destructive">{error || "Assessment not found."}</p>
      <Button variant="outline" className="mt-4" onClick={() => navigate("/academy/my-learning")}>Back to my learning</Button>
    </div>
  );

  if (assessment.status !== "published") {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="text-sm text-muted-foreground">This assessment is not published.</p>
        <Button variant="outline" className="mt-4" asChild><Link to="/academy/my-learning">Back</Link></Button>
      </div>
    );
  }

  const questions = assessment.questions || [];
  const bestPass = attempts.filter((t) => t.assessment_id === assessment.id && t.result === "pass").sort((a, b) => b.score - a.score)[0];
  const allAnswered = answers.length === questions.length && answers.every((a) => a >= 0);

  const select = (qi, oi) => setAnswers((p) => p.map((v, i) => (i === qi ? oi : v)));

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const res = await submitAssessment({ user, assessment, answers });
      setResult(res);
      await logAudit({ user, action: "assessment.submit", resource: "AssessmentAttempt", resource_id: res.attempt.id });
      setAttempts(await getUserAttempts(user.id));
    } catch (err) {
      setError(err?.message || "Could not submit assessment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Academy", to: "/academy" }, { label: "My Learning", to: "/academy/my-learning" }, { label: assessment.title }]} />
      <PageHeader title={assessment.title} subtitle={assessment.description || `Pass score: ${assessment.pass_score}%`} />

      {bestPass && !result && (
        <div className="flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm text-primary">
          <CheckCircle2 className="h-4 w-4" /> You already passed this assessment (best {bestPass.score}%). You can retake it.
        </div>
      )}

      {result ? (
        <Card className="border-border bg-card p-6 text-center">
          <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-xl ${result.result === "pass" ? "bg-primary/15 text-primary" : "bg-destructive/15 text-destructive"}`}>
            {result.result === "pass" ? <CheckCircle2 className="h-7 w-7" /> : <XCircle className="h-7 w-7" />}
          </div>
          <h2 className="mt-3 font-display text-xl font-bold text-foreground">{result.result === "pass" ? "Passed" : "Not passed"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">You scored {result.score}% ({result.correctCount}/{result.total} correct). Pass mark: {assessment.pass_score}%.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => { setResult(null); setAnswers(new Array(questions.length).fill(-1)); }}>Retake</Button>
            <Button asChild><Link to={`/academy/courses/${assessment.course_id}`}>Back to course</Link></Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {questions.map((q, qi) => (
              <div key={qi} className="rounded-2xl border border-border bg-card p-4">
                <p className="font-medium text-foreground">{qi + 1}. {q.question}</p>
                <div className="mt-3 space-y-2">
                  {(q.options || []).map((opt, oi) => {
                    const selected = answers[qi] === oi;
                    return (
                      <button key={oi} type="button" onClick={() => select(qi, oi)}
                        className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${selected ? "border-primary bg-primary/10 text-primary" : "border-border bg-background/40 text-foreground hover:bg-accent/30"}`}>
                        <span className={`flex h-4 w-4 items-center justify-center rounded-full border ${selected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground"}`}>
                          {selected && <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />}
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex items-center justify-between">
            <Button variant="ghost" asChild><Link to={`/academy/courses/${assessment.course_id}`}><ArrowLeft className="mr-1.5 h-4 w-4" /> Back to course</Link></Button>
            <Button onClick={handleSubmit} disabled={!allAnswered || submitting}>
              {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Submit assessment
            </Button>
          </div>
          {!allAnswered && <p className="text-right text-[11px] text-muted-foreground">Answer all questions to submit.</p>}
        </>
      )}
    </div>
  );
}