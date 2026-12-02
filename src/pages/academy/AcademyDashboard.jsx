import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import {
  getUserEnrollments, getUserCertificates, getUserAttempts,
  getCourseLessons, getCourseAssessments, computeProgress, bestPassingAttempt,
} from "@/lib/academy";
import { isPlatformAdmin } from "@/lib/access";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import CourseCard from "@/components/academy/CourseCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { GraduationCap, BookOpen, Award, ClipboardCheck, Loader2, ChevronRight, Plus } from "lucide-react";

export default function AcademyDashboard() {
  const { user } = useAuth();
  const admin = isPlatformAdmin(user);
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
          const p = computeProgress(enr.find((e) => e.course_id === cid)?.completed_lesson_ids, total);
          progMap[cid] = p;
          // pending assessments: published assessments for in-progress courses without a passing attempt
          const assessments = await getCourseAssessments(cid);
          const pub = assessments.filter((a) => a.status === "published");
          pub.forEach((a) => {
            if (!bestPassingAttempt(att, a.id)) pending.push({ assessment: a, course: c });
          });
        } catch { /* course may be archived/unreadable */ }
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
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Academy" }]} />
      <PageHeader title="Academy" subtitle="BYV Global Cadet Academy — learn, complete, and earn verified certificates.">
        <Button asChild variant="outline"><Link to="/academy/courses"><BookOpen className="mr-1.5 h-4 w-4" /> Browse courses</Link></Button>
        {admin && <Button asChild><Link to="/academy/courses"><Plus className="mr-1.5 h-4 w-4" /> Manage content</Link></Button>}
      </PageHeader>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="My courses" value={enrollments.length} icon={GraduationCap} />
            <Stat label="In progress" value={active.length} icon={BookOpen} />
            <Stat label="Completed" value={completed.length} icon={Award} />
            <Stat label="Certificates" value={certificates.length} icon={Award} />
          </div>

          {/* My courses */}
          <section>
            <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">My courses</h2>
            {enrollments.length === 0 ? (
              <EmptyState icon={BookOpen} title="You haven't enrolled yet" description="Browse the course catalog and enroll to start learning. Your progress will appear here." action={<Button asChild><Link to="/academy/courses">Browse courses</Link></Button>} />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {enrollments.map((e) => {
                  const course = courses[e.course_id];
                  if (!course) return null;
                  return <CourseCard key={e.id} course={course} enrollment={e} progress={progress[e.course_id] ?? 0}
                    footer={<Button asChild size="sm" variant="outline" className="w-full"><Link to={`/academy/courses/${course.id}`}>{e.status === "completed" ? "Review" : "Continue"}<ChevronRight className="ml-1 h-4 w-4" /></Link></Button>} />;
                })}
              </div>
            )}
          </section>

          {/* Upcoming assessments */}
          <section>
            <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">Upcoming assessments</h2>
            {pendingAssessments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center">
                <ClipboardCheck className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">No pending assessments. Complete lessons to prepare for course assessments.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {pendingAssessments.map(({ assessment, course }) => (
                  <Link key={assessment.id} to={`/academy/assessments/${assessment.id}`} className="flex items-center justify-between rounded-xl border border-border bg-card p-4 hover:bg-accent/30">
                    <div>
                      <p className="font-medium text-foreground">{assessment.title}</p>
                      <p className="text-[11px] text-muted-foreground">{course?.title || "Course"} · Pass {assessment.pass_score}%</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Certificates */}
          <section>
            <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">Certificates</h2>
            {certificates.length === 0 ? (
              <EmptyState icon={Award} title="No certificates yet" description="Earn a certificate by completing all lessons and passing the course assessment. Certificates are only issued when requirements are met." action={<Button asChild variant="outline"><Link to="/academy/my-learning">View my learning</Link></Button>} />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {certificates.map((c) => (
                  <Link key={c.id} to={`/certificates/${c.verification_id}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-accent/30">
                    <Award className="h-8 w-8 text-primary" />
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{c.course_title}</p>
                      <p className="text-[11px] text-muted-foreground">Issued {c.issue_date} · {c.verification_id}</p>
                    </div>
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

function Stat({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
      </div>
      <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{value}</p>
    </div>
  );
}