import React, { useEffect, useState } from "react";
import MarketplaceAdminLayout from "@/components/marketplace/MarketplaceAdminLayout";
import EmptyState from "@/components/shared/EmptyState";
import { useAuth } from "@/lib/AuthContext";
import { adminListAllReviews, adminRemoveReview } from "@/lib/marketplaceService";
import { Loader2, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function AdminReviews() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState("");

  const load = async () => {
    setLoading(true);
    const list = await adminListAllReviews(filter ? { status: filter } : {});
    setReviews(list);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const remove = async (r) => {
    if (!confirm("Remove this review?")) return;
    try { await adminRemoveReview(user, r.id, "Removed by moderator"); await load(); } catch {}
  };

  return (
    <MarketplaceAdminLayout title="Reviews" subtitle="Moderate marketplace product reviews.">
      <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm">
        <option value="">All statuses</option>
        <option value="published">Published</option>
        <option value="pending_review">Pending</option>
        <option value="removed">Removed</option>
      </select>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : reviews.length === 0 ? (
        <EmptyState icon={Star} title="No reviews" description="Product reviews will appear here once buyers leave them." />
      ) : (
        <div className="space-y-2">
          {reviews.map((r) => (
            <div key={r.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card p-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">{r.user_name || "Anonymous"}</p>
                  <span className="flex items-center gap-0.5 text-warning">
                    {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="h-3 w-3 fill-current" />)}
                  </span>
                  <Badge variant="secondary">{r.status}</Badge>
                </div>
                {r.comment && <p className="mt-1 text-xs text-muted-foreground">{r.comment}</p>}
                <p className="mt-1 text-[10px] text-muted-foreground">Listing: {r.listing_id?.slice(0, 8)}</p>
              </div>
              {r.status === "published" && <Button size="sm" variant="outline" onClick={() => remove(r)}><Trash2 className="mr-1 h-3.5 w-3.5" /> Remove</Button>}
            </div>
          ))}
        </div>
      )}
    </MarketplaceAdminLayout>
  );
}