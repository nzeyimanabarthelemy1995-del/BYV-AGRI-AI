import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { isPlatformAdmin } from "@/lib/access";
import { logAudit } from "@/lib/audit";
import {
  getCourseLessons, getCourseAssessments, getUserEnrollment, getUserAttempts,
  enrollUser, computeProgress, checkEligibility, issueCertificate,
} from "@/lib/academy";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import CourseForm from "@/components/academy/CourseForm";
import LessonForm from "@/components/academy/LessonForm";
import AssessmentForm from "@/components/academy/AssessmentForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Loader2, Pencil, Plus, BookOpen, ClipboardCheck, CheckCircle2, Circle, Award, Lock } from "lucide-react";

export default function CourseDetail() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const admin = isPlatformAdmin(user);
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editCourseOpen, setEditCourseOpen] = useState(false);
  const [lessonFormOpen, setLessonFormOpen] = useState(false);
  const [assessmentFormOpen, setAssessmentFormOpen] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [certMessage, setCertMessage] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const c = await base44.entities.Course.get(courseId);
      setCourse(c);
      const [ls, as, enr, att] = await Promise.all([
        getCourseLessons(courseId),
        getCourseAssessments(courseId),
        getUserEnrollment(user.id, courseId),
        getUserAttempts(user.id),
      ]);
      setLessons(ls);
      setAssessments(as);
      setEnrollment(enr);
      setAttempts(att);
    } catch (err) {
      setError(err?.message || "Could not load course.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [courseId]);

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (error || !course) return (
    <div className="mx-auto max-w-3xl p-6">
      <p className="text-sm text-destructive">{error || "Course not found."}</p>
      <Button variant="outline" className="mt-4" onClick={() => navigate("/academy/courses")}>Back to courses</Button>
    </div>
  );

  const publishedLessons = lessons.filter((l) => l.status === "published");
  const totalLessons = publishedLessons.length;
  const completedIds = enrollment?.completed_lesson_ids || [];
  const progress = computeProgress(completedIds, totalLessons);
  const eligibility = checkEligibility({ lessons, assessments, enrollment, attempts });
  const isEnrolled = !!enrollment;
  const draftVisible = admin || course.created_by_id === user.id;

  if (course.status !== "published" && !draftVisible) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="text-sm text-muted-foreground">This course is not published yet.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/academy/courses")}>Back to courses</Button>
      </div>
    );
  }

  const handleEnroll = async () => {
    const { enrollment: enr } = await enrollUser(user, course);
    setEnrollment(enr);
  };

  const handleSaveCourse = async (data) => {
    await base44.entities.Course.update(courseId, data);
    await logAudit({ user, action: "course.update", resource: "Course", resource_id: courseId });
    setEditCourseOpen(false);
    await load();
  };
  const handleSaveLesson = async (data) => {
    await base44.entities.Lesson.create({ ...data, course_id: courseId });
    await logAudit({ user, action: "lesson.create", resource: "Lesson" });
    setLessonFormOpen(false);
    await load();
  };
  const handleSaveAssessment = async (data) => {
    await base44.entities.Assessment.create({ ...data, course_id: courseId });
    await logAudit({ user, action: "assessment.create", resource: "Assessment" });
    setAssessmentFormOpen(false);
    await load();
  };

  const handleIssue = async () => {
    setIssuing(true);
    setCertMessage("");
    try {
      const res = await issueCertificate({ user, course, enrollment, lessons, assessments, attempts });
      if (res.ok) {
        await logAudit({ user, action: "certificate.issue", resource: "Certificate", resource_id: res.certificate.id });
        setCertMessage("Certificate issued.");
        navigate(`/certificates/${res.certificate.verification_id}`);
      } else {
        setCertMessage("Not eligible: " + (eligibility.hasAssessment && !eligibility.assessmentPassed ? "assessment not passed." : "not all lessons completed."));
      }
    } catch (err) {
      setCertMessage(err?.message || "Could not issue certificate.");
    } finally {
      setIssuing(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Academy", to: "/academy" }, { label: "Courses", to: "/academy/courses" }, { label: course.title }]} />
      <PageHeader title={course.title} subtitle={course.description || "No description provided."}>
        {admin && <Button variant="outline" onClick={() => setEditCourseOpen(true)}><Pencil className="mr-1.5 h-4 w-4" /> Edit</Button>}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {course.category && <Badge variant="secondary" className="capitalize">{course.category}</Badge>}
        <Badge variant="secondary" className="capitalize">{course.level}</Badge>
        {course.duration && <span>{course.duration}</span>}
        {course.instructor && <span>· {course.instructor}</span>}
        {course.status !== "published" && <Badge variant="outline" className="text-muted-foreground">{course.status}</Badge>}
      </div>

      {/* Enrollment / progress */}
      <div className="rounded-2xl border border-border bg-card p-5">
        {!isEnrolled ? (
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display font-bold text-foreground">Ready to start?</h3>
              <p className="text-sm text-muted-foreground">Enroll to track your lesson progress and qualify for a certificate.</p>
            </div>
            <Button onClick={handleEnroll}>Enroll now</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">Your progress</span>
              <span className="tabular-nums text-muted-foreground">{completedIds.length}/{totalLessons} lessons · {progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Badge variant="secondary" className="capitalize">{enrollment.status}</Badge>
              <Button asChild size="sm"><Link to={`/academy/lessons/${publishedLessons.find((l) => !completedIds.includes(l.id))?.id || publishedLessons[0]?.id}`}>{progress > 0 ? "Continue learning" : "Start learning"}</Link></Button>
            </div>
          </div>
        )}
      </div>

      {/* Lessons */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold text-foreground"><BookOpen className="h-4 w-4 text-primary" /> Lessons ({publishedLessons.length})</h2>
          {admin && <Button size="sm" variant="outline" onClick={() => setLessonFormOpen(true)}><Plus className="mr-1 h-4 w-4" /> Add lesson</Button>}
        </div>
        {publishedLessons.length === 0 ? (
          <p className="text-sm text-muted-foreground">No published lessons yet. {admin ? "Add a lesson to build the course." : "Check back soon."}</p>
        ) : (
          <ol className="space-y-2">
            {publishedLessons.map((l, i) => {
              const done = completedIds.includes(l.id);
              return (
                <li key={l.id}>
                  <Link to={`/academy/lessons/${l.id}`} className="flex items-center gap-3 rounded-lg border border-border bg-background/40 px-3 py-2.5 hover:bg-accent/30">
                    {done ? <CheckCircle2 className="h-5 w-5 text-primary shrink-0" /> : <Circle className="h-5 w-5 text-muted-foreground shrink-0" />}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{i + 1}. {l.title}</p>
                      {l.duration && <p className="text-[11px] text-muted-foreground">{l.duration}</p>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Assessments */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold text-foreground"><ClipboardCheck className="h-4 w-4 text-primary" /> Assessments ({assessments.filter((a) => a.status === "published").length})</h2>
          {admin && <Button size="sm" variant="outline" onClick={() => setAssessmentFormOpen(true)}><Plus className="mr-1 h-4 w-4" /> Add assessment</Button>}
        </div>
        {assessments.filter((a) => a.status === "published").length === 0 ? (
          <p className="text-sm text-muted-foreground">No published assessments for this course.</p>
        ) : (
          <ul className="space-y-2">
            {assessments.filter((a) => a.status === "published").map((a) => {
              const best = attempts.filter((t) => t.assessment_id === a.id && t.result === "pass").sort((x, y) => y.score - x.score)[0];
              return (
                <li key={a.id} className="flex items-center justify-between rounded-lg border border-border bg-background/40 px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-foreground">{a.title}</p>
                    <p className="text-[11px] text-muted-foreground">Pass {a.pass_score}%{best ? ` · Best ${best.score}% (${best.result})` : ""}</p>
                  </div>
                  <Button asChild size="sm" variant={best ? "outline" : "default"}><Link to={`/academy/assessments/${a.id}`}>{best ? "Retake" : "Take"}</Link></Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Certificate */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-foreground"><Award className="h-4 w-4 text-primary" /> Certificate</h2>
        {!isEnrolled ? (
          <p className="text-sm text-muted-foreground">Enroll and complete the course to qualify for a certificate.</p>
        ) : eligibility.eligible ? (
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-foreground">🎉 You meet the completion requirements. Issue your verified certificate.</p>
            <Button onClick={handleIssue} disabled={issuing}>{issuing && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Issue certificate</Button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><Lock className="h-4 w-4" /> Certificate locked</div>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li className={eligibility.allLessonsDone ? "text-primary" : ""}>{eligibility.completedCount}/{eligibility.totalLessons} lessons completed</li>
              {eligibility.hasAssessment && <li className={eligibility.assessmentPassed ? "text-primary" : ""}>Assessment {eligibility.assessmentPassed ? "passed" : "not passed yet"}</li>}
            </ul>
            {certMessage && <p className="text-xs text-destructive">{certMessage}</p>}
          </div>
        )}
      </section>

      {admin && (
        <>
          <CourseForm open={editCourseOpen} onOpenChange={setEditCourseOpen} onSubmit={handleSaveCourse} initial={course} />
          <LessonForm open={lessonFormOpen} onOpenChange={setLessonFormOpen} onSubmit={handleSaveLesson} />
          <AssessmentForm open={assessmentFormOpen} onOpenChange={setAssessmentFormOpen} onSubmit={handleSaveAssessment} />
        </>
      )}
    </div>
  );
}