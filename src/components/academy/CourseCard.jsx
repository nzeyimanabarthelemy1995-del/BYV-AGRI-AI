import React from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BookOpen, Clock, BarChart3 } from "lucide-react";

const LEVEL_TONE = {
  beginner: "bg-primary/15 text-primary",
  intermediate: "bg-chart-4/15 text-chart-4",
  advanced: "bg-warning/15 text-warning",
  expert: "bg-destructive/15 text-destructive",
};

export default function CourseCard({ course, enrollment, progress, footer }) {
  const published = course.status === "published";
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40">
      <div className="flex items-start justify-between gap-2">
        <Link to={`/academy/courses/${course.id}`} className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <BookOpen className="h-6 w-6" />
        </Link>
        <div className="flex flex-col items-end gap-1">
          <Badge className={`capitalize ${LEVEL_TONE[course.level] || "bg-muted text-muted-foreground"}`}>{course.level}</Badge>
          {!published && <Badge variant="secondary" className="text-muted-foreground">Draft</Badge>}
        </div>
      </div>
      <Link to={`/academy/courses/${course.id}`}>
        <h3 className="mt-3 font-display font-bold text-foreground hover:text-primary">{course.title}</h3>
      </Link>
      <p className="mt-1 line-clamp-2 flex-1 text-xs text-muted-foreground">{course.description || "No description provided."}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
        {course.category && <span className="capitalize">{course.category}</span>}
        {course.duration && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{course.duration}</span>}
        {course.instructor && <span>{course.instructor}</span>}
      </div>
      {enrollment && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1"><BarChart3 className="h-3 w-3" /> Progress</span>
            <span className="tabular-nums">{progress ?? 0}%</span>
          </div>
          <Progress value={progress ?? 0} className="mt-1 h-1.5" />
        </div>
      )}
      {footer && <div className="mt-4">{footer}</div>}
    </div>
  );
}