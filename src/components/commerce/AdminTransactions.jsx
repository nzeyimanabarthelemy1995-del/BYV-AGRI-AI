import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { listAllTransactions } from "@/lib/commerceAdminService";
import { transactionStatusLabel } from "@/lib/commerceConstants";
import CommerceAdminLayout from "@/components/commerce/CommerceAdminLayout";
import { Loader2 } from "lucide-react";

const STATUS_FILTERS = ["", "pending", "succeeded", "failed", "refunded"];

export default function AdminTransactions() {
  const { user } = useAuth();
  const [tx, setTx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const list = await listAllTransactions({ status: status || undefined, limit: 500 });
      if (active) setTx(list);
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [user?.id, status]);

  return (
    <CommerceAdminLayout title="Transactions" subtitle="Verified payment transaction ledger.">
      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((s) => (
          <button key={s || "all"} onClick={() => setStatus(s)} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${status === s ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:bg-accent"}`}>
            {s ? s.charAt(0).toUpperCase() + s.slice(1) : "All"}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : !tx || tx.length === 0 ? (
        <p className="text-sm text-muted-foreground">No transactions yet. A succeeded transaction is only created by a verified provider callback.</p>
      ) : (
        <div className="space-y-2">
          {tx.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-muted-foreground truncate">{t.id}</p>
                <p className="text-sm font-semibold text-foreground tabular-nums">{Number(t.amount || 0).toFixed(2)} {t.currency || "USD"}</p>
                <p className="text-[11px] text-muted-foreground">Order {t.order_id?.slice(-8) || "—"} · {t.provider || "no provider"}{t.provider_transaction_id ? ` · ${t.provider_transaction_id}` : ""}</p>
              </div>
              <span className="text-xs font-medium text-muted-foreground">{transactionStatusLabel(t.status)}</span>
            </div>
          ))}
        </div>
      )}
    </CommerceAdminLayout>
  );
}