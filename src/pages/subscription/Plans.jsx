import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { logAudit } from "@/lib/audit";
import {
  getSubscriptionPlans, getCurrentSubscription, requestSubscription, changePlan, statusLabel, FEATURE_LABELS, BILLING_INTERVALS,
} from "@/lib/subscription";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, Check, Sparkles, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Plans() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const [plans, setPlans] = useState([]);
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    setLoading(true);
    const [p, sub] = await Promise.all([getSubscriptionPlans(), user ? getCurrentSubscription(user) : Promise.resolve(null)]);
    setPlans(p); setCurrent(sub); setLoading(false);
  };
  useEffect(() => { reload(); }, [user]);

  const choose = async (plan) => {
    setBusy(true);
    try {
      const sub = await requestSubscription({ user, plan, billing_period: "monthly", country: profile?.country_code, currency: profile?.currency || "USD" });
      await logAudit({ user, action: "subscription.request", resource: "Subscription", resource_id: sub.id, meta: { plan: plan.code } });
      await reload();
      toast({ title: plan.code === "free" ? "Free plan activated" : "Subscription requested", description: plan.code === "free" ? undefined : "Payment is pending until a provider is connected." });
    } catch (e) {
      toast({ title: e?.message || "Could not select plan", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const upgrade = async (plan) => {
    setBusy(true);
    try {
      await changePlan(current, plan, "monthly");
      await logAudit({ user, action: "subscription.upgrade", resource: "Subscription", resource_id: current?.id, meta: { plan: plan.code } });
      await reload();
      toast({ title: `Plan changed to ${plan.name}` });
    } catch (e) {
      toast({ title: e?.message || "Could not change plan", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center py-24 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <Link to="/subscription" className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Subscription</Link>
      <PageHeader title="Subscription Plans" subtitle="Compare plans and choose the one that fits your operation." />

      <div className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <p className="text-xs text-muted-foreground">No payment provider is connected yet. Free plans activate immediately; paid plans start a trial with payment pending until a provider confirms.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = current?.plan_code === plan.code;
          const isUpgrade = current && plan.tier > (plans.find((p) => p.code === current.plan_code)?.tier ?? 0);
          const isDowngrade = current && plan.tier < (plans.find((p) => p.code === current.plan_code)?.tier ?? 0);
          return (
            <div key={plan.id} className={cn("flex flex-col rounded-2xl border p-5", isCurrent ? "border-primary bg-primary/5" : "border-border bg-card")}>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-foreground">{plan.name}</h3>
                {isCurrent && <Badge>Current</Badge>}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
              <p className="mt-3 text-2xl font-bold tabular-nums text-foreground">
                {plan.price === 0 ? "Free" : `${plan.price} ${plan.currency}`}
                {plan.price > 0 && <span className="text-xs font-normal text-muted-foreground"> / {plan.billing_interval}</span>}
              </p>
              {plan.trial_days > 0 && <p className="mt-1 text-[11px] text-primary">{plan.trial_days}-day trial</p>}
              <ul className="mt-4 flex-1 space-y-1.5">
                {(plan.features || []).slice(0, 8).map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5 text-primary" /> {FEATURE_LABELS[f] || f}</li>
                ))}
              </ul>
              {isCurrent ? (
                <Button className="mt-4 w-full" variant="secondary" disabled>Current plan</Button>
              ) : isUpgrade ? (
                <Button className="mt-4 w-full" disabled={busy} onClick={() => upgrade(plan)}>Upgrade</Button>
              ) : isDowngrade ? (
                <Button className="mt-4 w-full" variant="outline" disabled={busy} onClick={() => upgrade(plan)}>Switch</Button>
              ) : (
                <Button className="mt-4 w-full" disabled={busy} onClick={() => choose(plan)}>{plan.code === "free" ? "Choose free" : "Start trial"}</Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}