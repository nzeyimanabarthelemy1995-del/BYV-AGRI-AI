import React, { useEffect, useState } from "react";
import MarketplaceLayout from "@/components/marketplace/MarketplaceLayout";
import ListingStatusBadge from "@/components/marketplace/ListingStatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import ListingForm from "@/components/marketplace/ListingForm";
import { useAuth } from "@/lib/AuthContext";
import { myListings, listCategories, createListing, updateListing, deleteListing, submitListingForReview } from "@/lib/marketplaceService";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Store, Send, Trash2, Pencil } from "lucide-react";

export default function MyListings() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    const [list, cats] = await Promise.all([myListings(user), listCategories()]);
    setListings(list);
    setCategories(cats);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user?.id]);

  const handleSave = async (payload) => {
    setBusy(true); setError("");
    try {
      if (editing) {
        await updateListing(user, editing.id, payload);
      } else {
        await createListing(user, payload);
      }
      setShowForm(false); setEditing(null);
      await load();
    } catch (err) {
      setError(err?.message || "Could not save listing.");
    } finally {
      setBusy(false);
    }
  };

  const submit = async (l) => {
    try {
      await submitListingForReview(user, l.id);
      await load();
    } catch (err) {
      setError(err?.message || "Could not submit listing.");
    }
  };

  const remove = async (l) => {
    if (!confirm("Delete this listing?")) return;
    try {
      await deleteListing(user, l.id);
      await load();
    } catch (err) {
      setError(err?.message || "Could not delete listing.");
    }
  };

  return (
    <MarketplaceLayout
      title="My listings"
      subtitle="Manage your marketplace listings."
      actions={
        <Button size="sm" onClick={() => { setEditing(null); setShowForm(true); }}>
          <Plus className="mr-1.5 h-4 w-4" /> New listing
        </Button>
      }
    >
      {error && <p className="text-sm text-destructive">{error}</p>}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : listings.length === 0 ? (
        <EmptyState icon={Store} title="No listings yet" description="Create your first marketplace listing to start selling." action={<Button size="sm" onClick={() => { setEditing(null); setShowForm(true); }}><Plus className="mr-1.5 h-4 w-4" /> New listing</Button>} />
      ) : (
        <div className="space-y-2">
          {listings.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{l.title}</p>
                <p className="text-[11px] text-muted-foreground">{l.category} · {Number(l.price || 0).toFixed(2)} {l.currency}</p>
              </div>
              <div className="flex items-center gap-2">
                <ListingStatusBadge status={l.status} />
                {(l.status === "draft" || l.status === "rejected") && (
                  <Button size="sm" variant="outline" onClick={() => submit(l)}><Send className="mr-1 h-3.5 w-3.5" /> Submit</Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => { setEditing(l); setShowForm(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button size="sm" variant="ghost" onClick={() => remove(l)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ListingForm open={showForm} onOpenChange={(o) => { setShowForm(o); if (!o) setEditing(null); }} categories={categories} initial={editing} onSubmit={handleSave} busy={busy} />
    </MarketplaceLayout>
  );
}