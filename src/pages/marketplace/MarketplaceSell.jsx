import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MarketplaceLayout from "@/components/marketplace/MarketplaceLayout";
import { useAuth } from "@/lib/AuthContext";
import { getMySellerProfile, getVerification, createSellerProfile, listCategories, createListing } from "@/lib/marketplaceService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Tag, Store } from "lucide-react";

export default function MarketplaceSell() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [verification, setVerification] = useState(null);
  const [categories, setCategories] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ business_name: "", contact_email: "", contact_phone: "", country: "", region: "", locality: "", description: "" });

  const load = async () => {
    setLoading(true);
    const [p, v, cats] = await Promise.all([
      getMySellerProfile(user),
      getVerification(user?.id),
      listCategories(),
    ]);
    setProfile(p);
    setVerification(v);
    setCategories(cats);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user?.id]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const apply = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await createSellerProfile(user, form);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err?.message || "Could not create seller profile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <MarketplaceLayout title="Start selling" subtitle="Create a seller profile to list products on the marketplace.">
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !profile ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center">
            <Store className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium text-foreground">Become a seller</p>
            <p className="mt-1 text-xs text-muted-foreground">Set up your seller profile to apply. An administrator will review and verify your account before listings go live.</p>
            <Button className="mt-4" onClick={() => setShowForm((s) => !s)}>
              <Tag className="mr-1.5 h-4 w-4" /> {showForm ? "Cancel" : "Create seller profile"}
            </Button>
          </div>
          {showForm && (
            <form onSubmit={apply} className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-2">
              <div className="space-y-1 md:col-span-2">
                <Label htmlFor="bn">Business name</Label>
                <Input id="bn" value={form.business_name} onChange={set("business_name")} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ce">Contact email</Label>
                <Input id="ce" type="email" value={form.contact_email} onChange={set("contact_email")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cp">Contact phone</Label>
                <Input id="cp" value={form.contact_phone} onChange={set("contact_phone")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="co">Country</Label>
                <Input id="co" value={form.country} onChange={set("country")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rg">Region</Label>
                <Input id="rg" value={form.region} onChange={set("region")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="lo">Locality</Label>
                <Input id="lo" value={form.locality} onChange={set("locality")} />
              </div>
              <div className="space-y-1 md:col-span-2">
                <Label htmlFor="ds">Description</Label>
                <textarea id="ds" value={form.description} onChange={set("description")} rows={3} className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" />
              </div>
              <div className="md:col-span-2">
                <Button type="submit" disabled={busy}>{busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Submit application</Button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">{profile.business_name || "Seller profile"}</p>
              {verification?.status === "verified" ? (
                <Badge variant="default" className="bg-primary/15 text-primary">Verified</Badge>
              ) : (
                <Badge variant="secondary">{verification?.status || "Pending"}</Badge>
              )}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">{[profile.locality, profile.region, profile.country].filter(Boolean).join(", ")}</p>
            {profile.description && <p className="mt-2 text-xs text-muted-foreground">{profile.description}</p>}
          </div>
          {verification?.status === "verified" ? (
            <div className="rounded-xl border border-dashed border-border bg-card/50 p-6 text-center">
              <Tag className="mx-auto h-8 w-8 text-primary" />
              <p className="mt-2 text-sm font-medium text-foreground">You're verified — start listing</p>
              <Button asChild className="mt-3"><Link to="/marketplace/my-listings">Manage your listings</Link></Button>
            </div>
          ) : (
            <div className="rounded-xl border border-warning/40 bg-warning/10 p-4">
              <p className="text-sm font-medium text-warning">Verification pending</p>
              <p className="mt-0.5 text-xs text-muted-foreground">An administrator will review your seller profile. You can prepare draft listings in the meantime.</p>
              <Button asChild variant="outline" className="mt-3"><Link to="/marketplace/my-listings">Prepare listings</Link></Button>
            </div>
          )}
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </MarketplaceLayout>
  );
}