import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { listAllPaymentIntents } from "@/lib/commerceAdminService";
import { intentStatusLabel } from "@/lib/commerceConstants";
import CommerceAdminLayout from "@/components/commerce/CommerceAdminLayout";
import { Loader2 } from "lucide-react";

const STATUS_FILTERS = ["", "created", "pending", "succeeded", "failed", "cancelled"];

export default function AdminPayments() {
  const { user } = useAuth();
  const [intents, setIntents] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const list = await listAllPaymentIntents({ status: status || undefined, limit: 500 });
      if (active) setIntents(list);
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [user?.id, status]);

  return (
    <CommerceAdminLayout title="Payments" subtitle="Payment intent ledger.">
      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((s) => (
          <button key={s || "all"} onClick={() => setStatus(s)} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${status === s ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:bg-accent"}`}>
            {s ? s.charAt(0).toUpperCase() + s.slice(1) : "All"}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !intents || intents.length === 0 ? (
        <p className="text-sm text-muted-foreground">No payment intents yet.</p>
      ) : (
        <div className="space-y-2">
          {intents.map((i) => (
            <div key={i.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-muted-foreground truncate">{i.id}</p>
                <p className="text-sm font-semibold text-foreground tabular-nums">{Number(i.amount || 0).toFixed(2)} {i.currency || "USD"}</p>
                <p className="text-[11px] text-muted-foreground">Order {i.order_id?.slice(-8) || "—"} · {i.provider || "no provider"}</p>
              </div>
              <span className="text-xs font-medium text-muted-foreground">{intentStatusLabel(i.status)}</span>
            </div>
          ))}
        </div>
      )}
    </CommerceAdminLayout>
  );
}