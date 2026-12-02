import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MarketplaceLayout from "@/components/marketplace/MarketplaceLayout";
import EmptyState from "@/components/shared/EmptyState";
import { useAuth } from "@/lib/AuthContext";
import { listMyOrders } from "@/lib/commerceService";
import { ShoppingBag, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function MarketplaceOrders() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const list = await listMyOrders(user, { limit: 200 });
      setOrders(list);
      setLoading(false);
    })();
  }, [user?.id]);

  return (
    <MarketplaceLayout title="Orders" subtitle="Your marketplace and commerce orders.">
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : orders.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No orders yet" description="Your purchases will appear here once a payment is confirmed." />
      ) : (
        <div className="space-y-2">
          {orders.map((o) => (
            <Link key={o.id} to={`/orders/${o.id}`} className="flex items-center justify-between rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/50">
              <div>
                <p className="text-sm font-medium text-foreground">Order {o.id.slice(0, 8)}</p>
                <p className="text-[11px] text-muted-foreground">{Number(o.total || 0).toFixed(2)} {o.currency || "USD"}</p>
              </div>
              <Badge variant={o.status === "paid" ? "default" : o.status === "pending" ? "warning" : "secondary"}>{o.status}</Badge>
            </Link>
          ))}
        </div>
      )}
    </MarketplaceLayout>
  );
}