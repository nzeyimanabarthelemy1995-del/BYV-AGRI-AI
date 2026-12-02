import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useT } from "@/i18n";
import { logAudit } from "@/lib/audit";
import {
  listPlans, getUserSubscription, subscribeToPlan, cancelSubscription,
  reactivateSubscription, statusLabel, FEATURE_LABELS,
} from "@/lib/subscription";
import CancelSubscriptionDialog from "@/components/subscription/CancelSubscriptionDialog";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Loader2, Check, CreditCard, Sparkles, XCircle, RotateCcw, History } from "lucide-react";

const statusTone = (status) => ({
  active: "default",
  trial: "secondary",
  past_due: "warning",
  cancelled: "outline",
  expired: "outline",
  suspended: "destructive",
}[status] || "outline");

export default function Subscription() {
  const { user } = useAuth();
  const t = useT();
  const { toast } = useToast();
  const { profile } = useProfile();
  const [plans, setPlans] = useState([]);
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const reload = async () => {
    setLoading(true);
    const [p, sub] = await Promise.all([listPlans(), user ? getUserSubscription(user) : Promise.resolve(null)]);
    setPlans(p);
    setCurrent(sub);
    setLoading(false);
  };

  useEffect(() => { reload(); }, [user]);

  const choose = async (plan) => {
    setBusy(true);
    try {
      const sub = await subscribeToPlan({ user, plan, billing_period: "monthly", country: profile?.country_code, currency: profile?.currency || "USD" });
      await logAudit({ user, action: "subscription.create", resource: "Subscription", resource_id: sub.id, meta: { plan: plan.code } });
      if (profile?.id) {
        await base44SafeUpdate(profile.id, sub.id);
      }
      await reload();
      toast({ title: plan.code === "free" ? t("subscription.free_desc") : t("onboarding.payment_pending") });
    } catch (e) {
      toast({ title: e?.message || "Could not select plan", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const onCancelled = async () => {
    await logAudit({ user, action: "subscription.cancel", resource: "Subscription", resource_id: current?.id });
    setCancelOpen(false);
    await reload();
    toast({ title: "Subscription cancelled", description: "Your plan stays active until the period ends." });
  };

  const reactivate = async () => {
    setBusy(true);
    try {
      await reactivateSubscription(current);
      await logAudit({ user, action: "subscription.reactivate", resource: "Subscription", resource_id: current.id });
      await reload();
      toast({ title: "Subscription reactivated" });
    } catch (e) {
      toast({ title: e?.message || "Could not reactivate", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-24 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <PageHeader title={t("nav.subscription")} />

      {/* Current plan */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground"><CreditCard className="h-4 w-4 text-primary" /> {t("subscription.current")}</h2>
        {current ? (
          <>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label={t("subscription.current")} value={current.plan_name} />
              <Field label={t("subscription.status")} value={<Badge variant={statusTone(current.status)}>{statusLabel(current.status)}</Badge>} />
              <Field label={t("subscription.billing")} value={current.billing_period} />
              <Field label={t("subscription.renews")} value={current.renewal_date || "—"} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {["cancelled", "expired"].includes(current.status) ? (
                <Button variant="outline" size="sm" disabled={busy} onClick={reactivate}>
                  <RotateCcw className="mr-1.5 h-4 w-4" /> Reactivate
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setCancelOpen(true)}>
                  <XCircle className="mr-1.5 h-4 w-4 text-destructive" /> Cancel subscription
                </Button>
              )}
              <Button asChild variant="ghost" size="sm">
                <Link to="/subscription/history"><History className="mr-1.5 h-4 w-4" /> History</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to="/subscription/plans"><CreditCard className="mr-1.5 h-4 w-4" /> Compare plans</Link>
              </Button>
            </div>
          </>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            <p className="flex-1 text-sm text-muted-foreground">{t("subscription.no_subscription")}</p>
            <Button asChild variant="outline" size="sm"><Link to="/subscription/plans">Choose a plan</Link></Button>
            <Button asChild variant="ghost" size="sm"><Link to="/subscription/history"><History className="mr-1.5 h-4 w-4" /> History</Link></Button>
          </div>
        )}
      </section>

      <CancelSubscriptionDialog open={cancelOpen} onOpenChange={setCancelOpen} subscription={current} onCancelled={onCancelled} />

      {/* Payment notice */}
      <div className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <div>
          <p className="text-sm font-medium text-foreground">{t("onboarding.payment_pending")}</p>
          <p className="text-xs text-muted-foreground">{t("onboarding.payment_pending_desc")}</p>
        </div>
      </div>

      {/* Available plans */}
      <section>
        <h2 className="mb-3 font-display text-base font-bold text-foreground">{t("subscription.available")}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = current?.plan_code === plan.code;
            const isPaid = plan.code !== "free";
            return (
              <div key={plan.id} className={cn("flex flex-col rounded-2xl border p-5", isCurrent ? "border-primary bg-primary/5" : "border-border bg-card")}>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-foreground">{plan.name}</h3>
                  {isCurrent && <Badge>{t("subscription.selected")}</Badge>}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                <ul className="mt-4 flex-1 space-y-1.5">
                  {(plan.features || []).slice(0, 6).map((f) => (
                    <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="h-3.5 w-3.5 text-primary" /> {FEATURE_LABELS[f] || f}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{t("subscription.limits")}:</span>{" "}
                  {Object.entries(plan.limits || {}).map(([k, v]) => `${k.replace("max_", "")}: ${v || "∞"}`).join(" · ")}
                </div>
                <Button className="mt-4 w-full" variant={isCurrent ? "secondary" : "default"} disabled={busy || isCurrent} onClick={() => choose(plan)}>
                  {isCurrent ? t("subscription.selected") : isPaid ? t("subscription.upgrade") : t("subscription.choose")}
                </Button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="mt-1 font-medium text-foreground">{value}</div>
    </div>
  );
}

// Keep subscription_id in sync on the profile (best-effort).
async function base44SafeUpdate(profileId, subscriptionId) {
  try {
    const { base44 } = await import("@/api/base44Client");
    await base44.entities.UserProfile.update(profileId, { subscription_id: subscriptionId });
  } catch {
    // non-blocking
  }
}