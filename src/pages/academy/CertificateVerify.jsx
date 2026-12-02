import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getCertificateByVerification } from "@/lib/academy";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Award, Loader2, ShieldCheck, XCircle } from "lucide-react";

// Public verification view (readable by any authenticated user — Certificate
// read RLS is open so a third party can verify a presented certificate by its ID).
export default function CertificateVerify() {
  const { verificationId } = useParams();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const c = await getCertificateByVerification(verificationId);
      if (active) { setCert(c); setLoading(false); }
    })();
    return () => { active = false; };
  }, [verificationId]);

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  if (!cert) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center">
          <XCircle className="mx-auto h-12 w-12 text-destructive" />
          <h1 className="mt-3 font-display text-xl font-bold text-foreground">Certificate not found</h1>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">No certificate matches verification ID <span className="font-mono">{verificationId}</span>. The certificate may not exist or the ID is incorrect.</p>
          <Button asChild variant="outline" className="mt-4"><Link to="/academy">Back to academy</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl p-4 md:p-6">
      <div className="overflow-hidden rounded-3xl border border-primary/40 bg-card">
        <div className="bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-8 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-primary" />
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">BYV Global Cadet Academy</p>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-foreground">Certificate of Completion</h1>
          <p className="mt-1 text-sm text-muted-foreground">This certifies that</p>
          <p className="mt-1 font-display text-lg font-bold text-foreground">{cert.user_name || "Learner"}</p>
          <p className="mt-1 text-sm text-muted-foreground">has successfully completed</p>
          <p className="mt-1 font-display text-lg font-bold text-primary">{cert.course_title}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 p-6 text-center">
          <div className="rounded-xl border border-border bg-background/40 p-3"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Lessons</p><p className="mt-1 font-bold tabular-nums text-foreground">{cert.completed_lessons_count}/{cert.course_lessons_count}</p></div>
          <div className="rounded-xl border border-border bg-background/40 p-3"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Assessment</p><p className="mt-1 font-bold tabular-nums text-foreground">{cert.assessment_score != null ? `${cert.assessment_score}%` : "—"}</p></div>
          <div className="rounded-xl border border-border bg-background/40 p-3"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Issue date</p><p className="mt-1 font-bold text-foreground">{cert.issue_date}</p></div>
        </div>
        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Verification ID</p>
            <p className="font-mono text-xs text-foreground">{cert.verification_id}</p>
          </div>
          <Badge className="bg-primary/15 text-primary"><ShieldCheck className="mr-1 h-3.5 w-3.5" /> Verified</Badge>
        </div>
      </div>
      <div className="mt-4 text-center">
        <Button asChild variant="outline"><Link to="/academy">Back to academy</Link></Button>
      </div>
    </div>
  );
}