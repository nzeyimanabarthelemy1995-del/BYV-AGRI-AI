import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { getSubscriptionHistory, statusLabel, paymentLabel } from "@/lib/subscription";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, History as HistoryIcon, Loader2 } from "lucide-react";

const tone = (s) => ({
  active: "default", trial: "secondary", past_due: "warning", cancelled: "outline", expired: "outline", suspended: "destructive", pending: "secondary",
}[s] || "outline");

export default function SubscriptionHistory() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const r = user ? await getSubscriptionHistory(user) : [];
      if (active) setRows(r || []);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [user]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <Link to="/subscription" className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Subscription</Link>
      <PageHeader title="Subscription History" subtitle="Your subscription changes over time." />
      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : rows.length === 0 ? (
        <EmptyState icon={HistoryIcon} title="No history yet" description="Your subscription activity will appear here." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Plan</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Start</th>
                  <th className="px-4 py-3 font-semibold">Renewal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-accent/40">
                    <td className="px-4 py-3 font-medium text-foreground">{r.plan_name}</td>
                    <td className="px-4 py-3"><Badge variant={tone(r.status)}>{statusLabel(r.status)}</Badge></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{paymentLabel(r.payment_status)}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{r.start_date || "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{r.renewal_date || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}