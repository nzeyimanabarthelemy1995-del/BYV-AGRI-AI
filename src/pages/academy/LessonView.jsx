import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import {
  getCourseLessons, getUserEnrollment, enrollUser, setLessonCompletion, computeProgress,
} from "@/lib/academy";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Loader2, BookOpen, Lock } from "lucide-react";
import ReactMarkdown from "react-markdown";

export default function LessonView() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [lesson, setLesson] = useState(null);
  const [course, setCourse] = useState(null);
  const [allLessons, setAllLessons] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toggling, setToggling] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const l = await base44.entities.Lesson.get(lessonId);
      setLesson(l);
      const [c, ls, enr] = await Promise.all([
        base44.entities.Course.get(l.course_id).catch(() => null),
        getCourseLessons(l.course_id),
        getUserEnrollment(user.id, l.course_id),
      ]);
      setCourse(c);
      setAllLessons(ls.filter((x) => x.status === "published"));
      setEnrollment(enr);
    } catch (err) {
      setError(err?.message || "Could not load lesson.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [lessonId]);

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (error || !lesson) return (
    <div className="mx-auto max-w-3xl p-6">
      <p className="text-sm text-destructive">{error || "Lesson not found."}</p>
      <Button variant="outline" className="mt-4" onClick={() => navigate("/academy/courses")}>Back to courses</Button>
    </div>
  );

  const idx = allLessons.findIndex((l) => l.id === lesson.id);
  const prev = idx > 0 ? allLessons[idx - 1] : null;
  const next = idx >= 0 && idx < allLessons.length - 1 ? allLessons[idx + 1] : null;
  const totalLessons = allLessons.length;
  const isEnrolled = !!enrollment;
  const done = isEnrolled && (enrollment.completed_lesson_ids || []).includes(lesson.id);
  const progress = isEnrolled ? computeProgress(enrollment.completed_lesson_ids, totalLessons) : 0;

  const handleEnroll = async () => {
    const { enrollment: enr } = await enrollUser(user, course);
    setEnrollment(enr);
  };

  const toggleComplete = async () => {
    setToggling(true);
    try {
      const updated = await setLessonCompletion(enrollment, lesson.id, !done, totalLessons);
      setEnrollment(updated);
    } catch (err) {
      setError(err?.message || "Could not update progress.");
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[
        { label: "Academy", to: "/academy" },
        { label: course?.title || "Course", to: course ? `/academy/courses/${course.id}` : "/academy/courses" },
        { label: lesson.title },
      ]} />
      <PageHeader title={lesson.title} subtitle={lesson.duration ? `${lesson.duration} · Lesson ${idx + 1} of ${totalLessons}` : `Lesson ${idx + 1} of ${totalLessons}`} />

      {isEnrolled && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Course progress</span><span className="tabular-nums">{progress}%</span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>
      )}

      <article className="rounded-2xl border border-border bg-card p-5">
        <div className="prose prose-invert max-w-none text-sm text-foreground/90">
          {lesson.content ? <ReactMarkdown>{lesson.content}</ReactMarkdown> : <p className="text-muted-foreground">This lesson has no content yet.</p>}
        </div>
      </article>

      {/* Completion + navigation */}
      <div className="rounded-2xl border border-border bg-card p-5">
        {!isEnrolled ? (
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Lock className="h-4 w-4" /> Enroll in this course to track your progress.</p>
            <Button onClick={handleEnroll}>Enroll</Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <Button onClick={toggleComplete} disabled={toggling} variant={done ? "outline" : "default"} className="w-full sm:w-auto">
              {toggling ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : done ? <CheckCircle2 className="mr-1.5 h-4 w-4" /> : <Circle className="mr-1.5 h-4 w-4" />}
              {done ? "Mark as not complete" : "Complete lesson"}
            </Button>
            <div className="flex items-center justify-between gap-2">
              <Button variant="ghost" disabled={!prev} onClick={() => prev && navigate(`/academy/lessons/${prev.id}`)}><ArrowLeft className="mr-1.5 h-4 w-4" /> Previous</Button>
              <Button variant="ghost" disabled={!next} onClick={() => next && navigate(`/academy/lessons/${next.id}`)}>Next <ArrowRight className="ml-1.5 h-4 w-4" /></Button>
            </div>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}