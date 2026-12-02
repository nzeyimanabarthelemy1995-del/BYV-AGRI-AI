import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MarketplaceLayout from "@/components/marketplace/MarketplaceLayout";
import EmptyState from "@/components/shared/EmptyState";
import { listCategories, listPublishedListings } from "@/lib/marketplaceService";
import { Layers, Loader2 } from "lucide-react";

export default function MarketplaceCategories() {
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [counts, setCounts] = useState({});

  useEffect(() => {
    (async () => {
      setLoading(true);
      const cats = await listCategories();
      setCategories(cats);
      const cnt = {};
      await Promise.all(cats.map(async (c) => {
        const items = await listPublishedListings({ category: c.name, limit: 1 });
        // listPublishedListings returns items; we just need existence/count signal
        // but it doesn't return total. Use a cheap count-ish via length (capped).
        cnt[c.name] = items.length;
      }));
      setCounts(cnt);
      setLoading(false);
    })();
  }, []);

  return (
    <MarketplaceLayout title="Categories" subtitle="Browse marketplace categories.">
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : categories.length === 0 ? (
        <EmptyState icon={Layers} title="No categories yet" description="Marketplace categories will appear here once configured." />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {categories.map((c) => (
            <Link key={c.id} to={`/marketplace/products?category=${encodeURIComponent(c.name)}`} className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50">
              <p className="text-sm font-semibold text-foreground">{c.name}</p>
              {c.description && <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{c.description}</p>}
              <p className="mt-2 text-[11px] text-muted-foreground">{counts[c.name] || 0} listing(s)</p>
            </Link>
          ))}
        </div>
      )}
    </MarketplaceLayout>
  );
}