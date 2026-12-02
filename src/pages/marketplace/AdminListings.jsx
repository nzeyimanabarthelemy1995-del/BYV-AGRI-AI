import React, { useEffect, useState } from "react";
import MarketplaceAdminLayout from "@/components/marketplace/MarketplaceAdminLayout";
import ListingStatusBadge from "@/components/marketplace/ListingStatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import { useAuth } from "@/lib/AuthContext";
import { adminListAllListings, approveListing, rejectListing } from "@/lib/marketplaceService";
import { Loader2, ClipboardList, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminListings() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState([]);
  const [filter, setFilter] = useState("");
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    const list = await adminListAllListings(filter ? { status: filter } : {});
    setListings(list);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const approve = async (l) => {
    try {
      await approveListing(user, l.id);
      await load();
    } catch (err) {
      setError(err?.message || "Could not approve listing.");
    }
  };

  const doReject = async () => {
    if (!rejecting) return;
    try {
      await rejectListing(user, rejecting.id, reason);
      setRejecting(null); setReason("");
      await load();
    } catch (err) {
      setError(err?.message || "Could not reject listing.");
    }
  };

  return (
    <MarketplaceAdminLayout title="Listings" subtitle="Review and moderate marketplace listings.">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm">
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="pending_review">Pending review</option>
          <option value="published">Published</option>
          <option value="rejected">Rejected</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : listings.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No listings" description="No marketplace listings match this filter." />
      ) : (
        <div className="space-y-2">
          {listings.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{l.title}</p>
                <p className="text-[11px] text-muted-foreground">{l.category} · {l.seller_name || l.seller_id?.slice(0, 8)} · {Number(l.price || 0).toFixed(2)} {l.currency}</p>
                {l.rejection_reason && <p className="text-[11px] text-destructive">Rejected: {l.rejection_reason}</p>}
              </div>
              <div className="flex items-center gap-2">
                <ListingStatusBadge status={l.status} />
                {l.status === "pending_review" && (
                  <>
                    <Button size="sm" onClick={() => approve(l)}><Check className="mr-1 h-3.5 w-3.5" /> Approve</Button>
                    <Button size="sm" variant="outline" onClick={() => setRejecting(l)}><X className="mr-1 h-3.5 w-3.5" /> Reject</Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-4">
            <p className="text-sm font-semibold text-foreground">Reject "{rejecting.title}"</p>
            <Input className="mt-3" placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setRejecting(null)}>Cancel</Button>
              <Button size="sm" variant="destructive" onClick={doReject}>Reject listing</Button>
            </div>
          </div>
        </div>
      )}
    </MarketplaceAdminLayout>
  );
}