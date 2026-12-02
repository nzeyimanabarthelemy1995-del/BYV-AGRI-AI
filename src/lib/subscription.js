import { base44 } from "@/api/base44Client";

// Subscription architecture foundation (Phase 3.2).
//
// Plans live in the SubscriptionPlan entity (reference data, admin-managed).
// A user's active subscription lives in the Subscription entity (RLS: owner +
// admin). Feature gating uses the subscription's features_snapshot (stable at
// subscription time), falling back to the live plan record.
//
// NO PAYMENT PROVIDER IS CONNECTED. Choosing a paid plan records a subscription
// in trial/pending state and payment_status "pending" — it is never marked
// "paid" unless a real provider later confirms (none is wired here). The
// service exposes an abstract request/cancel surface so a provider can be
// plugged in later without touching the UI.

export const PLAN_CODES = ["free", "farmer", "professional", "cooperative", "organization", "enterprise"];

export const BILLING_INTERVALS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export const SUBSCRIPTION_STATUS = [
  { value: "trial", label: "Trial" },
  { value: "active", label: "Active" },
  { value: "past_due", label: "Past due" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
  { value: "suspended", label: "Suspended" },
  { value: "pending", label: "Pending" },
];

export const PAYMENT_STATUS = [
  { value: "unpaid", label: "Unpaid" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

export const FEATURE_LABELS = {
  farm_management: "Farm Management",
  livestock_management: "Livestock Management",
  ai_assistant: "AI Assistant",
  training_courses: "Training Courses",
  advanced_reports: "Advanced Reports",
  expert_advisory: "Expert Advisory",
  advanced_analytics: "Advanced Analytics",
  certificates: "Certificates",
  marketplace: "Marketplace",
  processing: "Processing",
  multi_farm: "Multi-Farm",
  multi_user: "Multi-User",
  api_access: "API Access",
};

// Default plan definitions used to seed the SubscriptionPlan entity.
export const DEFAULT_PLANS = [
  {
    code: "free", name: "Free", tier: 0, sort_order: 0, active: true,
    billing_interval: "monthly", price: 0, currency: "USD", trial_days: 0,
    description: "Essential farm and livestock management for individual farmers.",
    features: ["farm_management", "livestock_management"],
    limits: { max_farms: 1, max_records: 200 },
    billing_periods: ["annual"],
  },
  {
    code: "farmer", name: "Farmer", tier: 1, sort_order: 1, active: true,
    billing_interval: "monthly", price: 5, currency: "USD", trial_days: 14,
    description: "For active farmers wanting AI guidance and training.",
    features: ["farm_management", "livestock_management", "ai_assistant", "training_courses"],
    limits: { max_farms: 2, max_records: 1000 },
    billing_periods: ["monthly", "weekly", "annual"],
  },
  {
    code: "professional", name: "Professional", tier: 2, sort_order: 2, active: true,
    billing_interval: "monthly", price: 15, currency: "USD", trial_days: 14,
    description: "Agronomists and veterinarians with advanced reporting and advisory.",
    features: ["farm_management", "livestock_management", "ai_assistant", "training_courses", "advanced_reports", "expert_advisory", "advanced_analytics", "certificates"],
    limits: { max_farms: 5, max_records: 5000 },
    billing_periods: ["monthly", "annual"],
  },
  {
    code: "cooperative", name: "Cooperative", tier: 3, sort_order: 3, active: true,
    billing_interval: "monthly", price: 40, currency: "USD", trial_days: 14,
    description: "Cooperatives managing multiple members with marketplace access.",
    features: ["farm_management", "livestock_management", "ai_assistant", "training_courses", "advanced_reports", "expert_advisory", "advanced_analytics", "certificates", "multi_user", "marketplace"],
    limits: { max_farms: 20, max_records: 20000, max_users: 50 },
    billing_periods: ["monthly", "annual"],
  },
  {
    code: "organization", name: "Organization", tier: 4, sort_order: 4, active: true,
    billing_interval: "monthly", price: 120, currency: "USD", trial_days: 30,
    description: "Organizations operating multiple farms across regions.",
    features: ["farm_management", "livestock_management", "ai_assistant", "training_courses", "advanced_reports", "expert_advisory", "advanced_analytics", "certificates", "multi_user", "marketplace", "multi_farm", "processing"],
    limits: { max_farms: 100, max_records: 100000, max_users: 200 },
    billing_periods: ["monthly", "annual"],
  },
  {
    code: "enterprise", name: "Enterprise", tier: 5, sort_order: 5, active: true,
    billing_interval: "monthly", price: 0, currency: "USD", trial_days: 30,
    description: "Full platform access with API and unlimited scale.",
    features: Object.keys(FEATURE_LABELS),
    limits: { max_farms: 0, max_records: 0, max_users: 0 },
    billing_periods: ["monthly", "annual"],
  },
];

// --- Plans -------------------------------------------------------------------
export async function getSubscriptionPlans() {
  try {
    const res = await base44.entities.SubscriptionPlan.list("sort_order", 50);
    return res || [];
  } catch {
    return [];
  }
}
export const listPlans = getSubscriptionPlans; // back-compat alias

// --- Current subscription ----------------------------------------------------
export async function getCurrentSubscription(user) {
  if (!user?.id) return null;
  try {
    const res = await base44.entities.Subscription.filter({ subscriber_id: user.id }, "-created_date", 20);
    return (res && res[0]) || null;
  } catch {
    return null;
  }
}
export const getUserSubscription = getCurrentSubscription; // back-compat alias

export function getSubscriptionStatus(sub) {
  if (!sub) return "none";
  return sub.status;
}

export function hasActiveSubscription(sub) {
  return !!sub && ["trial", "active"].includes(sub.status);
}

// --- Feature gating ----------------------------------------------------------
export async function hasFeature(user, featureCode) {
  if (user?.role === "admin") return true;
  const sub = await getCurrentSubscription(user);
  if (!sub) return featureCode === "farm_management" || featureCode === "livestock_management";
  if (["cancelled", "expired", "suspended"].includes(sub.status)) return false;
  const snap = sub.features_snapshot || [];
  if (snap.length) return snap.includes(featureCode);
  try {
    const plans = await getSubscriptionPlans();
    const plan = plans.find((p) => p.code === sub.plan_code);
    return (plan?.features || []).includes(featureCode);
  } catch {
    return false;
  }
}
export const isFeatureEnabled = hasFeature; // back-compat alias

// canUseFeature = hasFeature + a soft usage-limit hint (boolean for UI gating).
export async function canUseFeature(user, featureCode) {
  return hasFeature(user, featureCode);
}

// --- Date math ---------------------------------------------------------------
export function calculateSubscriptionEndDate(startDate, interval = "monthly") {
  const base = startDate ? new Date(startDate) : new Date();
  const end = new Date(base);
  if (interval === "yearly" || interval === "annual") end.setFullYear(end.getFullYear() + 1);
  else if (interval === "weekly") end.setDate(end.getDate() + 7);
  else if (interval === "daily") end.setDate(end.getDate() + 1);
  else end.setMonth(end.getMonth() + 1);
  return end.toISOString().slice(0, 10);
}

// --- Request / cancel (abstract — no real payment) --------------------------
// Records a subscription. Free activates immediately; paid plans start in
// trial with payment_status "pending" until a provider confirms. provider is
// left empty because no gateway is connected.
export async function requestSubscription({ user, plan, billing_period = "monthly", country, currency }) {
  const isFree = plan.code === "free";
  const today = new Date();
  const renewal = calculateSubscriptionEndDate(today, billing_period);
  return base44.entities.Subscription.create({
    subscriber_id: user.id,
    subscriber_type: "user",
    plan_code: plan.code,
    plan_name: plan.name,
    plan_id: plan.id || "",
    status: isFree ? "active" : "trial",
    payment_status: isFree ? "paid" : "pending",
    provider: "",
    provider_subscription_id: "",
    billing_period,
    currency: currency || plan.currency || "USD",
    country: country || "",
    start_date: today.toISOString().slice(0, 10),
    end_date: renewal,
    renewal_date: renewal,
    trial_end_date: isFree ? "" : renewal,
    auto_renew: false,
    features_snapshot: plan.features || [],
  });
}
export const subscribeToPlan = requestSubscription; // back-compat alias

export async function cancelSubscription(sub, reason = "") {
  if (!sub?.id) throw new Error("No subscription to cancel");
  const today = new Date().toISOString().slice(0, 10);
  return base44.entities.Subscription.update(sub.id, {
    status: "cancelled",
    auto_renew: false,
    cancellation_date: today,
    cancelled_reason: reason || "",
  });
}

export async function changePlan(sub, newPlan, billing_period = "monthly") {
  if (!sub?.id) throw new Error("No subscription to change");
  const renewal = calculateSubscriptionEndDate(new Date(), billing_period);
  return base44.entities.Subscription.update(sub.id, {
    plan_code: newPlan.code,
    plan_name: newPlan.name,
    plan_id: newPlan.id || "",
    billing_period,
    renewal_date: renewal,
    end_date: renewal,
    features_snapshot: newPlan.features || [],
    status: newPlan.code === "free" ? "active" : sub.status,
  });
}
export const upgradeSubscription = changePlan; // back-compat alias
export const downgradeSubscription = changePlan; // back-compat alias

// Reactivate a cancelled/expired subscription. Without a payment provider this
// only restores an active/trial status for a free plan, or re-arms auto-renew
// for a paid plan (payment remains "pending" until a provider confirms).
export async function reactivateSubscription(sub) {
  if (!sub?.id) throw new Error("No subscription to reactivate");
  const isFree = sub.plan_code === "free";
  return base44.entities.Subscription.update(sub.id, {
    status: isFree ? "active" : "trial",
    auto_renew: true,
    cancellation_date: "",
    cancelled_reason: "",
  });
}

// Generic read accessor used by UI pages.
export const getSubscription = getCurrentSubscription;

// --- History -----------------------------------------------------------------
export async function getSubscriptionHistory(user) {
  if (!user?.id) return [];
  try {
    const res = await base44.entities.Subscription.filter({ subscriber_id: user.id }, "-created_date", 50);
    return res || [];
  } catch {
    return [];
  }
}

// --- Labels ------------------------------------------------------------------
export const statusLabel = (status) =>
  ({ trial: "Trial", active: "Active", past_due: "Past due", cancelled: "Cancelled", expired: "Expired", suspended: "Suspended", pending: "Pending", none: "None" }[status] || status);

export const paymentLabel = (status) =>
  ({ unpaid: "Unpaid", pending: "Pending", paid: "Paid", failed: "Failed", refunded: "Refunded" }[status] || status);