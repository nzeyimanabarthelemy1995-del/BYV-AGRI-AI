import React from "react";
import { Link } from "react-router-dom";
import BookAccessBadge from "./BookAccessBadge";
import { Image } from "@/components/ui/image";
import { categoryLabel } from "@/lib/knowledgeCategories";
import { BookOpen, ChevronRight } from "lucide-react";

export default function BookCard({ book }) {
  return (
    <Link
      to={`/agriculture/books/${book.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/50 hover:bg-accent/30"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
        {book.cover_image ? (
          <Image src={book.cover_image} fittingType="fill" className="h-full w-full" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <BookOpen className="h-8 w-8" />
          </div>
        )}
        <div className="absolute right-2 top-2">
          <BookAccessBadge visibility={book.visibility} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="font-display font-bold text-foreground line-clamp-2">{book.title}</h3>
        {book.subtitle && <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{book.subtitle}</p>}
        <p className="mt-1 text-[11px] text-muted-foreground">
          {book.author_name || "Unknown author"} · {categoryLabel(book.category)}
        </p>
        {book.total_chapters ? (
          <p className="mt-1 text-[11px] text-muted-foreground">{book.total_chapters} chapters</p>
        ) : null}
        <div className="mt-2 flex items-center gap-1 text-xs font-medium text-primary">
          Open <ChevronRight className="h-3 w-3" />
        </div>
      </div>
    </Link>
  );
}