import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MarketplaceLayout from "@/components/marketplace/MarketplaceLayout";
import ListingCard from "@/components/marketplace/ListingCard";
import EmptyState from "@/components/shared/EmptyState";
import { listPublishedListings, listCategories, marketplaceStats } from "@/lib/marketplaceService";
import { isProviderConfigured, PAYMENT_PROVIDER_NOT_CONFIGURED } from "@/lib/paymentService";
import { Store, Tag, Loader2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function MarketplaceDashboard() {
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({ publishedListings: 0, sellers: 0, pendingReview: 0 });

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [list, cats, st] = await Promise.all([
        listPublishedListings({ limit: 8 }),
        listCategories(),
        marketplaceStats(),
      ]);
      if (!active) return;
      setListings(list);
      setCategories(cats);
      setStats(st);
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  return (
    <MarketplaceLayout
      title="Marketplace"
      subtitle="Browse agricultural products from verified sellers, or list your own."
      actions={
        <Button asChild size="sm">
          <Link to="/marketplace/sell"><Tag className="mr-1.5 h-4 w-4" /> Start selling</Link>
        </Button>
      }
    >
      {!isProviderConfigured() && (
        <div className="rounded-xl border border-warning/40 bg-warning/10 p-3">
          <p className="text-sm font-medium text-warning">{PAYMENT_PROVIDER_NOT_CONFIGURED}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">You can browse and create listings, but checkout will stay pending until a payment provider is connected.</p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Live listings" value={stats.publishedListings} />
        <Stat label="Sellers" value={stats.sellers} />
        <Stat label="Pending review" value={stats.pendingReview} />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-foreground">Categories</h2>
          <Link to="/marketplace/categories" className="text-xs text-primary hover:underline">All categories</Link>
        </div>
        {categories.length === 0 ? (
          <p className="text-xs text-muted-foreground">No categories configured yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link key={c.id} to={`/marketplace/products?category=${encodeURIComponent(c.name)}`} className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground">
                {c.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-foreground">Latest listings</h2>
          <Link to="/marketplace/products" className="text-xs text-primary hover:underline">Browse all</Link>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : listings.length === 0 ? (
          <EmptyState icon={Store} title="No marketplace listings yet" description="Be the first to list a product on the marketplace." action={<Button asChild size="sm"><Link to="/marketplace/sell"><Tag className="mr-1.5 h-4 w-4" /> Start selling</Link></Button>} />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {listings.map((l) => <ListingCard key={l.id} listing={l} />)}
          </div>
        )}
      </div>
    </MarketplaceLayout>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-foreground">{value}</p>
    </div>
  );
}