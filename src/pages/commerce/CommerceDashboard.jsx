import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { isProviderConfigured, PAYMENT_PROVIDER_NOT_CONFIGURED } from "@/lib/paymentService";
import {
  listAllProducts,
  listAllOrders,
  listAllTransactions,
  revenueTotals,
  orderCountByStatus,
} from "@/lib/commerceAdminService";
import CommerceAdminLayout from "@/components/commerce/CommerceAdminLayout";
import { Loader2 } from "lucide-react";

export default function CommerceDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [products, orders, tx, revenue, orderCounts] = await Promise.all([
        listAllProducts({ limit: 500 }),
        listAllOrders({ limit: 500 }),
        listAllTransactions({ limit: 500 }),
        revenueTotals(),
        orderCountByStatus(),
      ]);
      if (!active) return;
      const activeProducts = products.filter((p) => p.status === "active").length;
      const succeededTx = tx.filter((t) => t.status === "succeeded");
      setStats({
        totalProducts: products.length,
        activeProducts,
        totalOrders: orders.length,
        orderCounts,
        totalTransactions: tx.length,
        succeededTransactions: succeededTx.length,
        revenue,
      });
      setLoading(false);
    })();
    return () => { active = false; };
  }, [user?.id]);

  return (
    <CommerceAdminLayout title="Commerce Console" subtitle="Products, orders, payments, entitlements and revenue overview.">
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : (
        <div className="space-y-6">
          {!isProviderConfigured() && (
            <div className="rounded-xl border border-warning/40 bg-warning/10 p-4">
              <p className="text-sm font-medium text-warning">{PAYMENT_PROVIDER_NOT_CONFIGURED}</p>
              <p className="mt-1 text-xs text-muted-foreground">No payment provider is connected. Orders stay pending and no entitlements are granted until a verified provider callback confirms a payment.</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Products" value={stats.totalProducts} sub={`${stats.activeProducts} active`} />
            <StatCard label="Orders" value={stats.totalOrders} sub={`${(stats.orderCounts || []).find((c) => c.status === "pending")?.count || 0} pending`} />
            <StatCard label="Transactions" value={stats.totalTransactions} sub={`${stats.succeededTransactions} succeeded`} />
            <StatCard label="Currencies" value={(stats.revenue || []).length} sub="with revenue" />
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <h2 className="font-display text-sm font-bold text-foreground">Revenue by currency</h2>
            <p className="mb-3 text-[11px] text-muted-foreground">Sum of succeeded transactions only. Pending / failed / refunded are excluded.</p>
            {(stats.revenue || []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No verified revenue yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {stats.revenue.map((r) => (
                  <li key={r.currency} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{r.currency || "—"}</span>
                    <span className="tabular-nums font-semibold text-foreground">{Number(r.sum_amount || 0).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </CommerceAdminLayout>
  );
}

function StatCard({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">{value}</p>
      {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}