import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { listAllEntitlements } from "@/lib/commerceAdminService";
import { adminGrantEntitlement, revokeEntitlement } from "@/lib/entitlementService";
import { entitlementSourceLabel, entitlementStatusLabel } from "@/lib/commerceConstants";
import EntitlementStatusBadge from "@/components/commerce/EntitlementStatusBadge";
import CommerceAdminLayout from "@/components/commerce/CommerceAdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Plus } from "lucide-react";

export default function AdminEntitlements() {
  const { user } = useAuth();
  const [entitlements, setEntitlements] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showGrant, setShowGrant] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ user_id: "", product_id: "" });

  const load = async () => {
    setLoading(true);
    setEntitlements(await listAllEntitlements({ limit: 500 }));
    setLoading(false);
  };

  useEffect(() => { load(); }, [user?.id]);

  const handleGrant = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await adminGrantEntitlement(user, { user_id: form.user_id, product_id: form.product_id });
      setShowGrant(false);
      setForm({ user_id: "", product_id: "" });
      await load();
    } catch (err) {
      setError(err?.message || "Could not grant entitlement.");
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async (id) => {
    try {
      await revokeEntitlement(user, id);
      await load();
    } catch (err) {
      setError(err?.message || "Could not revoke entitlement.");
    }
  };

  return (
    <CommerceAdminLayout title="Entitlements" subtitle="Grant or revoke content access for users.">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end">
        <Button onClick={() => setShowGrant((s) => !s)} size="sm">
          <Plus className="mr-1.5 h-4 w-4" /> {showGrant ? "Cancel" : "Grant access"}
        </Button>
      </div>

      {showGrant && (
        <form onSubmit={handleGrant} className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="uid">User ID</Label>
            <Input id="uid" value={form.user_id} onChange={(e) => setForm((f) => ({ ...f, user_id: e.target.value }))} required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pid">Product ID</Label>
            <Input id="pid" value={form.product_id} onChange={(e) => setForm((f) => ({ ...f, product_id: e.target.value }))} required />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Grant entitlement</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !entitlements || entitlements.length === 0 ? (
        <p className="text-sm text-muted-foreground">No entitlements yet.</p>
      ) : (
        <div className="space-y-2">
          {entitlements.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">User {e.user_id?.slice(-8) || "—"} · Product {e.product_id?.slice(-8) || "—"}</p>
                <p className="text-sm text-foreground">{entitlementSourceLabel(e.source)}</p>
              </div>
              <div className="flex items-center gap-2">
                <EntitlementStatusBadge status={e.status} source={e.source} />
                {e.status === "active" && (
                  <Button size="sm" variant="outline" onClick={() => handleRevoke(e.id)}>Revoke</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </CommerceAdminLayout>
  );
}