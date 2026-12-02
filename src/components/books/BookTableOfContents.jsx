import React from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Clock, BookOpen } from "lucide-react";

// Ordered chapter list with reading links. Used on the book detail page.
export default function BookTableOfContents({ bookId, chapters, canRead, startChapterId }) {
  if (!chapters || chapters.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-card/50 p-6 text-center text-xs text-muted-foreground">
        No published chapters yet.
      </p>
    );
  }
  return (
    <ol className="space-y-1.5">
      {chapters.map((ch, idx) => {
        const isCurrent = ch.id === startChapterId;
        const disabled = !canRead;
        const inner = (
          <div className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${isCurrent ? "border-primary/50 bg-primary/10" : "border-border bg-card hover:bg-accent/30"}`}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground">
              {ch.chapter_number || idx + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{ch.title}</p>
              {ch.summary && <p className="truncate text-[11px] text-muted-foreground">{ch.summary}</p>}
            </div>
            {ch.estimated_reading_time && (
              <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:flex">
                <Clock className="h-3 w-3" /> {ch.estimated_reading_time}
              </span>
            )}
            {isCurrent && <Badge className="bg-primary/15 text-primary">Reading</Badge>}
            {disabled ? <BookOpen className="h-4 w-4 text-muted-foreground" /> : <BookOpen className="h-4 w-4 text-primary" />}
          </div>
        );
        return (
          <li key={ch.id}>
            {disabled ? (
              <div className="cursor-not-allowed opacity-70">{inner}</div>
            ) : (
              <Link to={`/agriculture/books/${bookId}/chapter/${ch.id}`}>{inner}</Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}