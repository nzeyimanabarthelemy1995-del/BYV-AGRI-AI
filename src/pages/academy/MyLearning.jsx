import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import {
  getUserEnrollments, getUserCertificates, getUserAttempts,
  getCourseLessons, getCourseAssessments, computeProgress, bestPassingAttempt,
} from "@/lib/academy";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import CourseCard from "@/components/academy/CourseCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Award, ClipboardCheck, Loader2, ChevronRight, CheckCircle2 } from "lucide-react";

export default function MyLearning() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [enrollments, setEnrollments] = useState([]);
  const [courses, setCourses] = useState({});
  const [progress, setProgress] = useState({});
  const [certificates, setCertificates] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [pendingAssessments, setPendingAssessments] = useState([]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [enr, certs, att] = await Promise.all([
        getUserEnrollments(user.id),
        getUserCertificates(user.id),
        getUserAttempts(user.id),
      ]);
      if (!active) return;
      setEnrollments(enr);
      setCertificates(certs);
      setAttempts(att);

      const courseIds = Array.from(new Set(enr.map((e) => e.course_id)));
      const courseMap = {};
      const progMap = {};
      const pending = [];
      await Promise.all(courseIds.map(async (cid) => {
        try {
          const c = await base44.entities.Course.get(cid);
          courseMap[cid] = c;
          const lessons = await getCourseLessons(cid);
          const total = lessons.filter((l) => l.status === "published").length;
          progMap[cid] = computeProgress(enr.find((e) => e.course_id === cid)?.completed_lesson_ids, total);
          const assessments = await getCourseAssessments(cid);
          assessments.filter((a) => a.status === "published").forEach((a) => {
            if (!bestPassingAttempt(att, a.id)) pending.push({ assessment: a, course: c });
          });
        } catch { /* ignore */ }
      }));
      if (!active) return;
      setCourses(courseMap);
      setProgress(progMap);
      setPendingAssessments(pending);
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  const active = enrollments.filter((e) => e.status !== "completed");
  const completed = enrollments.filter((e) => e.status === "completed");

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Academy", to: "/academy" }, { label: "My Learning" }]} />
      <PageHeader title="My Learning" subtitle="Your enrolled courses, progress, pending assessments and earned certificates." />

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : (
        <>
          {/* Active courses */}
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground"><BookOpen className="h-4 w-4" /> Active courses</h2>
            {active.length === 0 ? (
              <EmptyState icon={BookOpen} title="No active courses" description="Enroll in a course to begin tracking your learning progress." action={<Button asChild><Link to="/academy/courses">Browse courses</Link></Button>} />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {active.map((e) => {
                  const course = courses[e.course_id];
                  if (!course) return null;
                  return <CourseCard key={e.id} course={course} enrollment={e} progress={progress[e.course_id] ?? 0}
                    footer={<Button asChild size="sm" variant="outline" className="w-full"><Link to={`/academy/courses/${course.id}`}>Continue<ChevronRight className="ml-1 h-4 w-4" /></Link></Button>} />;
                })}
              </div>
            )}
          </section>

          {/* Completed courses */}
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground"><CheckCircle2 className="h-4 w-4" /> Completed courses</h2>
            {completed.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center text-sm text-muted-foreground">No completed courses yet.</div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {completed.map((e) => {
                  const course = courses[e.course_id];
                  if (!course) return null;
                  return <CourseCard key={e.id} course={course} enrollment={e} progress={100}
                    footer={<Button asChild size="sm" variant="ghost" className="w-full"><Link to={`/academy/courses/${course.id}`}>Review course</Link></Button>} />;
                })}
              </div>
            )}
          </section>

          {/* Pending assessments */}
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground"><ClipboardCheck className="h-4 w-4" /> Pending assessments</h2>
            {pendingAssessments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center text-sm text-muted-foreground">No pending assessments. You're up to date.</div>
            ) : (
              <div className="space-y-2">
                {pendingAssessments.map(({ assessment, course }) => (
                  <Link key={assessment.id} to={`/academy/assessments/${assessment.id}`} className="flex items-center justify-between rounded-xl border border-border bg-card p-4 hover:bg-accent/30">
                    <div><p className="font-medium text-foreground">{assessment.title}</p><p className="text-[11px] text-muted-foreground">{course?.title || ""} · Pass {assessment.pass_score}%</p></div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Certificates */}
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground"><Award className="h-4 w-4" /> Certificates</h2>
            {certificates.length === 0 ? (
              <EmptyState icon={Award} title="No certificates yet" description="Certificates are issued only when you complete all lessons and pass the course assessment." />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {certificates.map((c) => (
                  <Link key={c.id} to={`/certificates/${c.verification_id}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-accent/30">
                    <Award className="h-8 w-8 text-primary" />
                    <div className="flex-1"><p className="font-medium text-foreground">{c.course_title}</p><p className="text-[11px] text-muted-foreground">Issued {c.issue_date} · {c.verification_id}</p></div>
                    <Badge variant="secondary" className="bg-primary/15 text-primary">Verified</Badge>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}