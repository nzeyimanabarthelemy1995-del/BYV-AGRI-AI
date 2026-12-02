import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { listAllOrders } from "@/lib/commerceAdminService";
import CommerceAdminLayout from "@/components/commerce/CommerceAdminLayout";
import { Loader2 } from "lucide-react";

// /commerce/invoices — invoices are derived from PAID orders only. No order
// without a verified payment is shown as an invoice (no fabricated receipts).
export default function Invoices() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const all = await listAllOrders({ limit: 500 });
      if (active) setOrders(all.filter((o) => o.status === "paid"));
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [user?.id]);

  return (
    <CommerceAdminLayout title="Invoices" subtitle="Paid orders only. Pending orders are not invoiced.">
      <p className="text-[11px] text-muted-foreground">An invoice is generated only after a verified payment. PDF/CSV export is not yet implemented — this is a live ledger view.</p>
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !orders || orders.length === 0 ? (
        <p className="text-sm text-muted-foreground">No paid orders to invoice yet.</p>
      ) : (
        <div className="space-y-2">
          {orders.map((o) => (
            <div key={o.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-muted-foreground truncate">INV-{o.id.slice(-8).toUpperCase()}</p>
                <p className="text-sm font-semibold text-foreground tabular-nums">{Number(o.total || 0).toFixed(2)} {o.currency || "USD"}</p>
                <p className="text-[11px] text-muted-foreground">{o.paid_at ? new Date(o.paid_at).toLocaleString() : "—"}</p>
              </div>
              <span className="text-xs font-medium text-primary">Paid</span>
            </div>
          ))}
        </div>
      )}
    </CommerceAdminLayout>
  );
}