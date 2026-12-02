import React, { useEffect, useState } from "react";
import MarketplaceAdminLayout from "@/components/marketplace/MarketplaceAdminLayout";
import { Link } from "react-router-dom";
import { adminMarketplaceStats } from "@/lib/marketplaceService";
import { isProviderConfigured, PAYMENT_PROVIDER_NOT_CONFIGURED } from "@/lib/paymentService";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminMarketplace() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, published: 0, pending: 0, rejected: 0, sellers: 0, verified: 0, reviews: 0 });

  useEffect(() => {
    (async () => {
      setLoading(true);
      const s = await adminMarketplaceStats();
      setStats(s);
      setLoading(false);
    })();
  }, []);

  return (
    <MarketplaceAdminLayout title="Marketplace administration" subtitle="Review listings, verify sellers and moderate reviews.">
      {!isProviderConfigured() && (
        <div className="rounded-xl border border-warning/40 bg-warning/10 p-3">
          <p className="text-sm font-medium text-warning">{PAYMENT_PROVIDER_NOT_CONFIGURED}</p>
        </div>
      )}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Total listings" value={stats.total} />
            <Stat label="Published" value={stats.published} />
            <Stat label="Pending review" value={stats.pending} />
            <Stat label="Rejected" value={stats.rejected} />
            <Stat label="Sellers" value={stats.sellers} />
            <Stat label="Verified sellers" value={stats.verified} />
            <Stat label="Reviews" value={stats.reviews} />
          </div>
          {stats.pending > 0 && (
            <Button asChild><Link to="/marketplace/admin/listings">{stats.pending} listing(s) awaiting review</Link></Button>
          )}
        </>
      )}
    </MarketplaceAdminLayout>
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