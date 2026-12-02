import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { getUserCertificates } from "@/lib/academy";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Award, Loader2, Download } from "lucide-react";

export default function Certificates() {
  const { user } = useAuth();
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const c = await getUserCertificates(user.id);
      if (active) { setCerts(c); setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Academy", to: "/academy" }, { label: "Certificates" }]} />
      <PageHeader title="Certificates" subtitle="Verified certificates you have earned by completing courses and passing assessments." />

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : certs.length === 0 ? (
        <EmptyState icon={Award} title="No certificates yet" description="Certificates are issued only when you complete all lessons and pass the course assessment. No certificate is issued for simply viewing or clicking complete." action={<Button asChild variant="outline"><Link to="/academy/my-learning">View my learning</Link></Button>} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {certs.map((c) => (
            <div key={c.id} className="flex flex-col rounded-2xl border border-primary/30 bg-card p-5">
              <div className="flex items-start justify-between">
                <Award className="h-10 w-10 text-primary" />
                <Badge className="bg-primary/15 text-primary">Verified</Badge>
              </div>
              <h3 className="mt-3 font-display font-bold text-foreground">{c.course_title}</h3>
              <p className="text-xs text-muted-foreground">Issued to {c.user_name || "Learner"} · {c.issue_date}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-border bg-background/40 p-2"><p className="text-muted-foreground">Lessons</p><p className="font-semibold text-foreground">{c.completed_lessons_count}/{c.course_lessons_count}</p></div>
                {c.assessment_score != null && <div className="rounded-lg border border-border bg-background/40 p-2"><p className="text-muted-foreground">Assessment</p><p className="font-semibold text-foreground">{c.assessment_score}%</p></div>}
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground">Verification ID: {c.verification_id}</p>
              <Button asChild variant="outline" size="sm" className="mt-3"><Link to={`/certificates/${c.verification_id}`}>View / verify</Link></Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}