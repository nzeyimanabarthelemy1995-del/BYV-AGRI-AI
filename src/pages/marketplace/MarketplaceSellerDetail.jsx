import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import MarketplaceLayout from "@/components/marketplace/MarketplaceLayout";
import ListingCard from "@/components/marketplace/ListingCard";
import EmptyState from "@/components/shared/EmptyState";
import { getSellerProfileByUser, getVerification, listingsBySeller } from "@/lib/marketplaceService";
import { Users, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function MarketplaceSellerDetail() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [seller, setSeller] = useState(null);
  const [verification, setVerification] = useState(null);
  const [listings, setListings] = useState([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [sp, ver, list] = await Promise.all([
        getSellerProfileByUser(id),
        getVerification(id),
        listingsBySeller(id, { limit: 100 }),
      ]);
      setSeller(sp);
      setVerification(ver);
      setListings(list);
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return <MarketplaceLayout title="Seller"><div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div></MarketplaceLayout>;
  }

  return (
    <MarketplaceLayout title={seller?.business_name || "Seller"} subtitle={seller?.description}>
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">{seller?.business_name || "Unnamed seller"}</p>
            <p className="text-[11px] text-muted-foreground">{[seller?.locality, seller?.region, seller?.country].filter(Boolean).join(", ") || "No location"}</p>
          </div>
          {verification?.status === "verified" ? (
            <Badge variant="default" className="bg-primary/15 text-primary">Verified seller</Badge>
          ) : (
            <Badge variant="secondary">{verification?.status || "Pending verification"}</Badge>
          )}
        </div>
        {!seller && <p className="mt-2 text-xs text-muted-foreground">No seller profile found for this user.</p>}
      </div>

      <div>
        <h2 className="mb-2 font-display text-sm font-bold text-foreground">Listings</h2>
        {listings.length === 0 ? (
          <EmptyState icon={Users} title="No published listings" description="This seller has no published listings yet." />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {listings.map((l) => <ListingCard key={l.id} listing={l} />)}
          </div>
        )}
      </div>
    </MarketplaceLayout>
  );
}