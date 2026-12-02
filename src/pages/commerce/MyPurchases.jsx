import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { listMyOrders, getProductForBook } from "@/lib/commerceService";
import { listMyEntitlements } from "@/lib/entitlementService";
import { listMyTransactions } from "@/lib/transactionService";
import EntitlementStatusBadge from "@/components/commerce/EntitlementStatusBadge";
import OrderStatusBadge from "@/components/commerce/OrderStatusBadge";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import EmptyState from "@/components/shared/EmptyState";
import { Loader2, Package } from "lucide-react";

// /my-purchases — real records only: purchased books, entitlements, order
// history, payment status. No sample data.
export default function MyPurchases() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [entitlements, setEntitlements] = useState(null);
  const [transactions, setTransactions] = useState(null);
  const [purchasedBooks, setPurchasedBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [o, e, t] = await Promise.all([
        listMyOrders(user, { limit: 100 }),
        listMyEntitlements(user, { limit: 200 }),
        listMyTransactions(user, { limit: 100 }),
      ]);
      if (!active) return;
      setOrders(o);
      setEntitlements(e);
      setTransactions(t);

      // Resolve purchased book ids from active purchase entitlements.
      const activePurchaseEnts = (e || []).filter((x) => x.source === "purchase" && x.status === "active");
      const books = [];
      for (const ent of activePurchaseEnts) {
        try {
          const prod = await base44.entities.CommerceProduct.get(ent.product_id);
          if (prod?.product_type === "book" && prod.reference_id) {
            books.push({ productId: prod.id, bookId: prod.reference_id, name: prod.name });
          }
        } catch { /* skip */ }
      }
      if (!active) return;
      setPurchasedBooks(books);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [user?.id]);

  const hasAnything = (orders?.length || 0) + (entitlements?.length || 0) > 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "My purchases" }]} />
      <PageHeader title="My purchases" subtitle="Your books, entitlements and payment history." />

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !hasAnything ? (
        <EmptyState icon={Package} title="No purchases yet" description="Books you purchase will appear here with your access status." />
      ) : (
        <>
          <Section title="Purchased books">
            {purchasedBooks.length === 0 ? (
              <p className="text-xs text-muted-foreground">No purchased books yet.</p>
            ) : (
              <ul className="space-y-2">
                {purchasedBooks.map((b) => (
                  <li key={b.productId}>
                    <Link to={`/agriculture/books/${b.bookId}`} className="block rounded-lg border border-border bg-card px-3 py-2 text-sm hover:border-primary/50">
                      {b.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Entitlements">
            {(entitlements || []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No entitlements.</p>
            ) : (
              <ul className="space-y-2">
                {entitlements.map((e) => (
                  <li key={e.id} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm">
                    <span className="truncate text-foreground">Product {e.product_id?.slice(-6) || "—"}</span>
                    <EntitlementStatusBadge status={e.status} source={e.source} />
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Order history">
            {(orders || []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No orders.</p>
            ) : (
              <ul className="space-y-2">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link to={`/orders/${o.id}`} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm hover:border-primary/50">
                      <span className="font-mono text-[11px] text-muted-foreground">{o.id.slice(-8)}</span>
                      <span className="flex items-center gap-2">
                        <span className="tabular-nums">{Number(o.total || 0).toFixed(2)} {o.currency}</span>
                        <OrderStatusBadge status={o.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Payment status">
            {(transactions || []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No payment records yet.</p>
            ) : (
              <ul className="space-y-2">
                {transactions.map((t) => (
                  <li key={t.id} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-xs">
                    <span className="font-mono text-muted-foreground">{t.id.slice(-8)}</span>
                    <span className="text-foreground">{t.status} · {Number(t.amount || 0).toFixed(2)} {t.currency}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-sm font-bold text-foreground">{title}</h2>
      {children}
    </section>
  );
}