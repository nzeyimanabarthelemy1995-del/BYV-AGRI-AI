import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { listAllOrders } from "@/lib/commerceAdminService";
import OrderStatusBadge from "@/components/commerce/OrderStatusBadge";
import CommerceAdminLayout from "@/components/commerce/CommerceAdminLayout";
import { Loader2 } from "lucide-react";

const STATUS_FILTERS = ["", "pending", "paid", "failed", "cancelled", "refunded"];

export default function AdminOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const list = await listAllOrders({ status: status || undefined, limit: 500 });
      if (active) setOrders(list);
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [user?.id, status]);

  return (
    <CommerceAdminLayout title="Orders" subtitle="All customer orders across the platform.">
      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s || "all"}
            onClick={() => setStatus(s)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${status === s ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:bg-accent"}`}
          >
            {s ? s.charAt(0).toUpperCase() + s.slice(1) : "All"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !orders || orders.length === 0 ? (
        <p className="text-sm text-muted-foreground">No orders found.</p>
      ) : (
        <div className="space-y-2">
          {orders.map((o) => (
            <Link key={o.id} to={`/commerce/orders/${o.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 hover:border-primary/50">
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-muted-foreground truncate">{o.id}</p>
                <p className="text-sm font-semibold text-foreground tabular-nums">{Number(o.total || 0).toFixed(2)} {o.currency || "USD"}</p>
                <p className="text-[11px] text-muted-foreground">{o.created_date ? new Date(o.created_date).toLocaleString() : "—"}</p>
              </div>
              <OrderStatusBadge status={o.status} />
            </Link>
          ))}
        </div>
      )}
    </CommerceAdminLayout>
  );
}