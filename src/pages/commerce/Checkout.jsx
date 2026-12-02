import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { getBook } from "@/lib/bookService";
import { getProductForBook, beginCheckout } from "@/lib/commerceService";
import { isProviderConfigured, PAYMENT_PROVIDER_NOT_CONFIGURED } from "@/lib/paymentService";
import CheckoutSummary from "@/components/commerce/CheckoutSummary";
import PaymentStatus from "@/components/commerce/PaymentStatus";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, ShoppingCart } from "lucide-react";

// /checkout/:productId — for books, :productId is the Book id. We resolve the
// active CommerceProduct for that book, show the checkout summary, and let the
// user place the order. Without a provider the order stays "pending" and no
// access is granted — this page never claims a successful purchase.
export default function Checkout() {
  const { productId } = useParams();
  const { user } = useAuth();
  const [book, setBook] = useState(null);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // { order, intent, providerStatus }

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const b = await getBook(productId);
        if (!active) return;
        setBook(b);
        const p = await getProductForBook(productId);
        if (active) setProduct(p);
      } catch (err) {
        if (active) setError(err?.message || "Could not load product.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [productId]);

  const handlePlaceOrder = async () => {
    setBusy(true); setError("");
    try {
      if (!product) throw new Error("No active product for this book.");
      const res = await beginCheckout({ user, product, quantity: 1 });
      setResult(res);
    } catch (err) {
      setError(err?.message || "Checkout failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Agriculture", to: "/agriculture" }, { label: "Books", to: "/agriculture/books" }, { label: book?.title || "Book", to: `/agriculture/books/${productId}` }, { label: "Checkout" }]} />
      <PageHeader title="Checkout" subtitle={book?.title || ""} />

      {error && <p className="text-sm text-destructive">{error}</p>}

      {!product && !loading && (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-6 text-center">
          <p className="text-sm text-muted-foreground">This book is not available for purchase yet.</p>
          <Button variant="outline" asChild className="mt-3"><Link to={`/agriculture/books/${productId}`}>Back to book</Link></Button>
        </div>
      )}

      {product && (
        <div className="space-y-4">
          <CheckoutSummary product={product} quantity={1} />

          {result ? (
            <div className="space-y-3">
              <PaymentStatus providerStatus={result.providerStatus} orderStatus={result.order.status} intent={result.intent} />
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline"><Link to={`/orders/${result.order.id}`}>View order</Link></Button>
                <Button asChild variant="ghost"><Link to={`/agriculture/books/${productId}`}>Back to book</Link></Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Order saved as <strong>pending</strong>. No access is granted until a verified payment confirms.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <PaymentStatus providerStatus={isProviderConfigured() ? "" : PAYMENT_PROVIDER_NOT_CONFIGURED} orderStatus="pending" />
              <div className="flex flex-wrap gap-2">
                <Button onClick={handlePlaceOrder} disabled={busy}>
                  {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <ShoppingCart className="mr-1.5 h-4 w-4" />}
                  Place order
                </Button>
                <Button asChild variant="outline"><Link to={`/agriculture/books/${productId}`}><ArrowLeft className="mr-1.5 h-4 w-4" /> Back to book</Link></Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Placing the order creates a pending order record. Payment is not charged without a connected provider.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}