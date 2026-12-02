import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { getOrder, listOrderItemsForOrder } from "@/lib/commerceAdminService";
import OrderSummary from "@/components/commerce/OrderSummary";
import PaymentStatus from "@/components/commerce/PaymentStatus";
import { isProviderConfigured } from "@/lib/paymentService";
import CommerceAdminLayout from "@/components/commerce/CommerceAdminLayout";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const o = await getOrder(id);
        if (!active) return;
        setOrder(o);
        setItems(await listOrderItemsForOrder(id));
      } catch (err) {
        if (active) setError(err?.message || "Could not load order.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id]);

  return (
    <CommerceAdminLayout title="Order detail" subtitle={id}>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !order ? (
        <p className="text-sm text-muted-foreground">Order not found.</p>
      ) : (
        <div className="space-y-4">
          <OrderSummary order={order} items={items} transaction={null} />
          <PaymentStatus
            providerStatus={isProviderConfigured() ? (order.status === "paid" ? "succeeded" : "pending") : "PAYMENT_PROVIDER_NOT_CONFIGURED"}
            orderStatus={order.status}
          />
          <Button asChild variant="outline"><Link to="/commerce/orders">Back to orders</Link></Button>
        </div>
      )}
    </CommerceAdminLayout>
  );
}