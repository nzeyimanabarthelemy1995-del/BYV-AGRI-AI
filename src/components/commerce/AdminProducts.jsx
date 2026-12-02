import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { listAllProducts, createProduct, updateProduct } from "@/lib/commerceAdminService";
import { productTypeLabel } from "@/lib/commerceConstants";
import CommerceAdminLayout from "@/components/commerce/CommerceAdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus } from "lucide-react";

export default function AdminProducts() {
  const { user } = useAuth();
  const [products, setProducts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", product_type: "book", reference_id: "", price: 0, currency: "USD", status: "draft", description: "" });

  const load = async () => {
    setLoading(true);
    const list = await listAllProducts({ limit: 500 });
    setProducts(list);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user?.id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await createProduct(user, form);
      setShowForm(false);
      setForm({ name: "", product_type: "book", reference_id: "", price: 0, currency: "USD", status: "draft", description: "" });
      await load();
    } catch (err) {
      setError(err?.message || "Could not save product.");
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (p) => {
    const next = p.status === "active" ? "inactive" : "active";
    try {
      await updateProduct(user, p.id, { status: next });
      await load();
    } catch (err) {
      setError(err?.message || "Could not update product.");
    }
  };

  return (
    <CommerceAdminLayout title="Products" subtitle="Create and manage sellable commerce products.">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end">
        <Button onClick={() => setShowForm((s) => !s)} size="sm">
          <Plus className="mr-1.5 h-4 w-4" /> {showForm ? "Cancel" : "New product"}
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="type">Product type</Label>
            <select id="type" value={form.product_type} onChange={(e) => setForm((f) => ({ ...f, product_type: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
              <option value="book">Book</option>
              <option value="course">Course</option>
              <option value="subscription">Subscription</option>
              <option value="future">Future</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="ref">Reference ID (e.g. Book id)</Label>
            <Input id="ref" value={form.reference_id} onChange={(e) => setForm((f) => ({ ...f, reference_id: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="price">Price</Label>
              <Input id="price" type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="currency">Currency</Label>
              <Input id="currency" value={form.currency} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))} />
            </div>
          </div>
          <div className="md:col-span-2">
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Save product
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !products || products.length === 0 ? (
        <p className="text-sm text-muted-foreground">No products yet. Create one to make a book purchasable.</p>
      ) : (
        <div className="space-y-2">
          {products.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{p.name}</p>
                <p className="text-[11px] text-muted-foreground">{productTypeLabel(p.product_type)} · {Number(p.price || 0).toFixed(2)} {p.currency || "USD"}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={p.status === "active" ? "default" : "secondary"}>{p.status}</Badge>
                <Button size="sm" variant="outline" onClick={() => toggleStatus(p)}>
                  {p.status === "active" ? "Deactivate" : "Activate"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </CommerceAdminLayout>
  );
}