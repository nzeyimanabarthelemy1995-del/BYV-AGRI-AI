import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { revenueTotals, listAllTransactions } from "@/lib/commerceAdminService";
import CommerceAdminLayout from "@/components/commerce/CommerceAdminLayout";
import { Loader2 } from "lucide-react";

// /commerce/revenue — revenue from succeeded transactions only, grouped by
// currency via the server aggregate. Never converts currencies and never
// includes pending/failed/refunded amounts.
export default function Revenue() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [revenue, setRevenue] = useState([]);
  const [succeededCount, setSucceededCount] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [rev, tx] = await Promise.all([revenueTotals(), listAllTransactions({ limit: 500 })]);
      if (!active) return;
      setRevenue(rev);
      setSucceededCount(tx.filter((t) => t.status === "succeeded").length);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [user?.id]);

  return (
    <CommerceAdminLayout title="Revenue" subtitle="Verified revenue from succeeded payments only.">
      <p className="text-[11px] text-muted-foreground">Currencies are never converted. Each currency is reported separately. Refunded amounts are excluded.</p>
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : revenue.length === 0 ? (
        <p className="text-sm text-muted-foreground">No verified revenue yet. {succeededCount} succeeded transaction(s) on record.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {revenue.map((r) => (
            <div key={r.currency} className="rounded-xl border border-border bg-card p-4">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{r.currency || "—"}</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">{Number(r.sum_amount || 0).toFixed(2)}</p>
              <p className="text-[11px] text-muted-foreground">{r.count || 0} transactions</p>
            </div>
          ))}
        </div>
      )}
    </CommerceAdminLayout>
  );
}