import React from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { MapPin } from "lucide-react";
import { Image } from "@/components/ui/image";

const STATUS_TONE = {
  draft: "secondary",
  pending_review: "warning",
  published: "default",
  rejected: "destructive",
  archived: "secondary",
  sold_out: "secondary",
};

export default function ListingCard({ listing }) {
  const cover = (listing.images || [])[0] || "";
  return (
    <Link
      to={`/marketplace/products/${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/50"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
        {cover ? (
          <Image src={cover} alt={listing.title} fittingType="fill" className="h-full w-full" />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground/40">
            <MapPin className="h-8 w-8" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="line-clamp-1 text-sm font-semibold text-foreground">{listing.title}</p>
        <p className="line-clamp-1 text-[11px] text-muted-foreground">{listing.category}</p>
        <div className="mt-auto flex items-center justify-between pt-1">
          <span className="tabular-nums text-sm font-bold text-foreground">
            {Number(listing.price || 0).toFixed(2)} <span className="text-[11px] font-normal text-muted-foreground">{listing.currency || "USD"}</span>
          </span>
          <Badge variant={STATUS_TONE[listing.status] || "secondary"}>{listing.status}</Badge>
        </div>
      </div>
    </Link>
  );
}