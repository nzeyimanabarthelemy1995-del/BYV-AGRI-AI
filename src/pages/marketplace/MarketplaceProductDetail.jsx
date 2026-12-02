import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import MarketplaceLayout from "@/components/marketplace/MarketplaceLayout";
import ListingStatusBadge from "@/components/marketplace/ListingStatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import { getListing, getSellerProfileByUser, getVerification, listReviewsForListing, createReview } from "@/lib/marketplaceService";
import { isProviderConfigured, PAYMENT_PROVIDER_NOT_CONFIGURED } from "@/lib/paymentService";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShoppingBag, MapPin, Star, Store } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function MarketplaceProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [listing, setListing] = useState(null);
  const [seller, setSeller] = useState(null);
  const [verification, setVerification] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const l = await getListing(id);
      setListing(l);
      if (l?.seller_id) {
        const [sp, ver, rv] = await Promise.all([
          getSellerProfileByUser(l.seller_id),
          getVerification(l.seller_id),
          listReviewsForListing(l.id),
        ]);
        setSeller(sp);
        setVerification(ver);
        setReviews(rv);
      }
    } catch (err) {
      setError(err?.message || "Could not load listing.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const submitReview = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await createReview(user, listing.id, { rating, comment: reviewText });
      setReviewText("");
      setRating(5);
      const rv = await listReviewsForListing(listing.id);
      setReviews(rv);
    } catch (err) {
      setError(err?.message || "Could not post review.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <MarketplaceLayout title="Listing"><div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div></MarketplaceLayout>;
  }
  if (!listing) {
    return <MarketplaceLayout title="Listing"><EmptyState icon={Store} title="Listing not found" description="This listing may have been removed or is not published." /></MarketplaceLayout>;
  }

  const isOwner = listing.seller_id === user?.id;
  const canBuy = listing.status === "published" && listing.product_id && !isOwner;

  return (
    <MarketplaceLayout title={listing.title} subtitle={listing.category}>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          {(listing.images || []).length > 0 ? (
            <Image src={listing.images[0]} alt={listing.title} fittingType="fill" className="aspect-[4/3] w-full" />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center bg-muted text-muted-foreground/40"><Store className="h-12 w-12" /></div>
          )}
          {(listing.images || []).length > 1 && (
            <div className="flex gap-2 p-2">
              {listing.images.slice(1).map((img, i) => (
                <Image key={i} src={img} alt={`${listing.title} ${i + 2}`} fittingType="fill" className="h-16 w-16 rounded-md" />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <ListingStatusBadge status={listing.status} />
            <Badge variant="outline">{listing.condition}</Badge>
          </div>
          <div>
            <p className="font-display text-3xl font-bold tabular-nums text-foreground">
              {Number(listing.price || 0).toFixed(2)} <span className="text-base font-normal text-muted-foreground">{listing.currency || "USD"}</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {listing.quantity_available || 0} {listing.unit} available
            </p>
          </div>
          {listing.description && <p className="text-sm text-muted-foreground">{listing.description}</p>}
          {(listing.locality || listing.region || listing.country) && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" /> {[listing.locality, listing.region, listing.country].filter(Boolean).join(", ")}
            </p>
          )}
          {(listing.tags || []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {listing.tags.map((t) => <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>)}
            </div>
          )}

          {canBuy && (
            <div className="space-y-2">
              <Button className="w-full" onClick={() => navigate(`/checkout/${listing.product_id}`)}>
                <ShoppingBag className="mr-1.5 h-4 w-4" /> Buy now
              </Button>
              {!isProviderConfigured() && (
                <p className="text-[11px] text-muted-foreground">{PAYMENT_PROVIDER_NOT_CONFIGURED} — checkout will stay pending.</p>
              )}
            </div>
          )}
          {isOwner && (
            <Button asChild variant="outline" className="w-full">
              <Link to="/marketplace/my-listings">Manage my listings</Link>
            </Button>
          )}

          {seller && (
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Seller</p>
              <Link to={`/marketplace/sellers/${listing.seller_id}`} className="text-sm font-semibold text-foreground hover:underline">
                {seller.business_name || listing.seller_name || "Seller"}
              </Link>
              <div className="mt-1 flex items-center gap-2">
                {verification?.status === "verified" ? (
                  <Badge variant="default" className="bg-primary/15 text-primary">Verified</Badge>
                ) : (
                  <Badge variant="secondary">{verification?.status || "Pending"}</Badge>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-sm font-bold text-foreground">Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="text-xs text-muted-foreground">No reviews yet.</p>
        ) : (
          <ul className="space-y-2">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground">{r.user_name || "Anonymous"}</p>
                  <span className="flex items-center gap-0.5 text-warning">
                    {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="h-3 w-3 fill-current" />)}
                  </span>
                </div>
                {r.comment && <p className="mt-1 text-xs text-muted-foreground">{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}

        {user && !isOwner && listing.status === "published" && (
          <form onSubmit={submitReview} className="space-y-2 rounded-xl border border-border bg-card p-3">
            <p className="text-sm font-medium text-foreground">Leave a review</p>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)}>
                  <Star className={`h-5 w-5 ${n <= rating ? "fill-warning text-warning" : "text-muted-foreground"}`} />
                </button>
              ))}
            </div>
            <textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} rows={2} placeholder="Your review (optional)" className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" />
            <Button type="submit" size="sm" disabled={busy}>{busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Post review</Button>
          </form>
        )}
      </div>
    </MarketplaceLayout>
  );
}