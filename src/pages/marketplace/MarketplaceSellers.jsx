import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MarketplaceLayout from "@/components/marketplace/MarketplaceLayout";
import EmptyState from "@/components/shared/EmptyState";
import { adminListSellers, adminListAllVerifications } from "@/lib/marketplaceService";
import { Users, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function MarketplaceSellers() {
  const [loading, setLoading] = useState(true);
  const [sellers, setSellers] = useState([]);
  const [verifications, setVerifications] = useState({});

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [profiles, verifications] = await Promise.all([
        adminListSellers({ limit: 500 }),
        adminListAllVerifications({ limit: 500 }),
      ]);
      const vMap = {};
      verifications.forEach((v) => { vMap[v.user_id] = v; });
      setVerifications(vMap);
      setSellers(profiles);
      setLoading(false);
    })();
  }, []);

  return (
    <MarketplaceLayout title="Sellers" subtitle="Browse marketplace sellers.">
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : sellers.length === 0 ? (
        <EmptyState icon={Users} title="No sellers yet" description="Sellers will appear here once they set up a seller profile." />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {sellers.map((s) => {
            const v = verifications[s.user_id];
            return (
              <Link key={s.id} to={`/marketplace/sellers/${s.user_id}`} className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-foreground">{s.business_name || "Unnamed seller"}</p>
                  {v?.status === "verified" ? (
                    <Badge variant="default" className="bg-primary/15 text-primary">Verified</Badge>
                  ) : (
                    <Badge variant="secondary">{v?.status || "Pending"}</Badge>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{[s.locality, s.region, s.country].filter(Boolean).join(", ") || "No location"}</p>
                {s.description && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{s.description}</p>}
              </Link>
            );
          })}
        </div>
      )}
    </MarketplaceLayout>
  );
}