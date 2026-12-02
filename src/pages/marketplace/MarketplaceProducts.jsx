import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import MarketplaceLayout from "@/components/marketplace/MarketplaceLayout";
import ListingCard from "@/components/marketplace/ListingCard";
import EmptyState from "@/components/shared/EmptyState";
import { listPublishedListings, listCategories } from "@/lib/marketplaceService";
import { Store, Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function MarketplaceProducts() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";
  const country = params.get("country") || "";
  const [search, setSearch] = useState(params.get("q") || "");
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => { listCategories().then(setCategories); }, []);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      (async () => {
        setLoading(true);
        const next = new URLSearchParams(params);
        if (search) next.set("q", search); else next.delete("q");
        setParams(next, { replace: true });
        const list = await listPublishedListings({ category, country, search: search.trim() || undefined, limit: 200 });
        if (!active) return;
        setListings(list);
        setLoading(false);
      })();
    }, 250);
    return () => { active = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, country, search]);

  return (
    <MarketplaceLayout title="Products" subtitle="Browse all published marketplace listings.">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search listings…" className="pl-9" />
        </div>
        <select
          value={category}
          onChange={(e) => {
            const next = new URLSearchParams(params);
            if (e.target.value) next.set("category", e.target.value); else next.delete("category");
            setParams(next, { replace: true });
          }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : listings.length === 0 ? (
        <EmptyState icon={Store} title="No listings found" description="Try a different search or category, or check back later." />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {listings.map((l) => <ListingCard key={l.id} listing={l} />)}
        </div>
      )}
    </MarketplaceLayout>
  );
}