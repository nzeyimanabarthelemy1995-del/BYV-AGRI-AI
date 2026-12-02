import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { listMyOrders } from "@/lib/commerceService";
import OrderStatusBadge from "@/components/commerce/OrderStatusBadge";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import EmptyState from "@/components/shared/EmptyState";
import { Loader2, ShoppingBag } from "lucide-react";

// /orders — the current user's order history. Real records only.
export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const list = await listMyOrders(user, { limit: 100 });
      if (active) setOrders(list);
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [user?.id]);

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Orders" }]} />
      <PageHeader title="Orders" subtitle="Your purchase and payment history." />

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !orders || orders.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No orders yet" description="When you purchase a book, your orders will appear here." />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} to={`/orders/${o.id}`} className="block rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-muted-foreground truncate">{o.id}</p>
                  <p className="mt-0.5 text-sm font-semibold text-foreground">
                    {Number(o.total || 0).toFixed(2)} {o.currency || "USD"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {o.created_date ? new Date(o.created_date).toLocaleString() : "—"}
                  </p>
                </div>
                <OrderStatusBadge status={o.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}