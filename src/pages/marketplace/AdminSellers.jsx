import React, { useEffect, useState } from "react";
import MarketplaceAdminLayout from "@/components/marketplace/MarketplaceAdminLayout";
import EmptyState from "@/components/shared/EmptyState";
import { useAuth } from "@/lib/AuthContext";
import { adminListSellers, adminListAllVerifications, adminVerifySeller, adminRejectSeller } from "@/lib/marketplaceService";
import { Loader2, UserCheck, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function AdminSellers() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [sellers, setSellers] = useState([]);
  const [verifications, setVerifications] = useState({});

  const load = async () => {
    setLoading(true);
    const [profiles, vers] = await Promise.all([
      adminListSellers({ limit: 500 }),
      adminListAllVerifications({ limit: 500 }),
    ]);
    const vMap = {};
    vers.forEach((v) => { vMap[v.user_id] = v; });
    setVerifications(vMap);
    setSellers(profiles);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const verify = async (uid) => {
    try { await adminVerifySeller(user, uid); await load(); } catch {}
  };
  const reject = async (uid) => {
    if (!confirm("Reject this seller?")) return;
    try { await adminRejectSeller(user, uid, "Rejected by administrator"); await load(); } catch {}
  };

  return (
    <MarketplaceAdminLayout title="Sellers" subtitle="Verify and manage seller applications.">
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : sellers.length === 0 ? (
        <EmptyState icon={UserCheck} title="No seller applications" description="Seller profiles will appear here once created." />
      ) : (
        <div className="space-y-2">
          {sellers.map((s) => {
            const v = verifications[s.user_id];
            const status = v?.status || "pending";
            return (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{s.business_name || "Unnamed"}</p>
                  <p className="text-[11px] text-muted-foreground">{[s.locality, s.region, s.country].filter(Boolean).join(", ") || "No location"}</p>
                  <p className="text-[11px] text-muted-foreground">{s.contact_email || ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={status === "verified" ? "default" : status === "rejected" ? "destructive" : "secondary"}>{status}</Badge>
                  {status !== "verified" && <Button size="sm" onClick={() => verify(s.user_id)}><Check className="mr-1 h-3.5 w-3.5" /> Verify</Button>}
                  {status !== "rejected" && <Button size="sm" variant="outline" onClick={() => reject(s.user_id)}><X className="mr-1 h-3.5 w-3.5" /> Reject</Button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </MarketplaceAdminLayout>
  );
}