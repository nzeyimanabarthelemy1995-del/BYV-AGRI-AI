import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { getOrder, listOrderItems, cancelOrder } from "@/lib/commerceService";
import { getTransactionForOrder } from "@/lib/transactionService";
import { isProviderConfigured } from "@/lib/paymentService";
import OrderSummary from "@/components/commerce/OrderSummary";
import PaymentStatus from "@/components/commerce/PaymentStatus";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

// /orders/:id — one order: items, status, payment status. The user may cancel
// a still-pending order. No "mark as paid" action exists on the client.
export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [tx, setTx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true); setError("");
    try {
      const o = await getOrder(id);
      setOrder(o);
      const [it, transaction] = await Promise.all([
        listOrderItems(user, id),
        getTransactionForOrder(user, id),
      ]);
      setItems(it);
      setTx(transaction);
    } catch (err) {
      setError(err?.message || "Could not load order.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleCancel = async () => {
    setBusy(true);
    try {
      await cancelOrder(user, order);
      await load();
    } catch (err) {
      setError(err?.message || "Could not cancel order.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }
  if (!order) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Orders", to: "/orders" }, { label: "Order" }]} />
        <p className="text-sm text-destructive">{error || "Order not found."}</p>
        <Button asChild variant="outline"><Link to="/orders">Back to orders</Link></Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Orders", to: "/orders" }, { label: order.id }]} />
      {error && <p className="text-sm text-destructive">{error}</p>}

      <OrderSummary order={order} items={items} transaction={tx} />

      <PaymentStatus
        providerStatus={isProviderConfigured() ? (tx?.status === "succeeded" ? "succeeded" : "pending") : "PAYMENT_PROVIDER_NOT_CONFIGURED"}
        orderStatus={order.status}
        intent={tx ? { provider_reference: tx.provider_transaction_id } : null}
      />

      <div className="flex flex-wrap gap-2">
        {order.status === "pending" && (
          <Button variant="outline" onClick={handleCancel} disabled={busy}>
            {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            Cancel order
          </Button>
        )}
        <Button asChild variant="ghost"><Link to="/orders">Back to orders</Link></Button>
      </div>

      <p className="text-[11px] text-muted-foreground">
        Payment is confirmed only by a verified provider callback. Until then this order stays pending and no content access is granted.
      </p>
    </div>
  );
}