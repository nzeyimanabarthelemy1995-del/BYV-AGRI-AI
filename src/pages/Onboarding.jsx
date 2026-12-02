import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useI18n, useT } from "@/i18n";
import { logAudit } from "@/lib/audit";
import {
  ONBOARDING_STEPS, stepIndex, ONBOARDING_USER_TYPES, ONBOARDING_EXPERIENCE,
  AGRICULTURAL_INTERESTS, CROP_INTEREST_SUGGESTIONS, LIVESTOCK_INTERESTS,
  ONBOARDING_GOALS, FARM_STATUS_OPTIONS, userTypesByValue,
} from "@/lib/onboarding";
import { LANGUAGES, findCountryByCode } from "@/lib/countries";
import { listPlans, subscribeToPlan, getUserSubscription, statusLabel } from "@/lib/subscription";
import { postOnboardingPath } from "@/lib/profile";
import LocationPicker from "@/components/shared/LocationPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Check, ChevronLeft, ChevronRight, Loader2, Sprout, PawPrint, MapPin,
  GraduationCap, Globe, Target, Trophy, Tractor, CreditCard, ClipboardCheck,
  Rocket, User, Flag,
} from "lucide-react";

const STEP_ICONS = {
  welcome: Rocket, user_type: User, country: Flag, language: Globe, location: MapPin,
  interests: Sprout, crop_interests: Sprout, livestock_interests: PawPrint,
  experience: Target, goals: Trophy, farm_status: Tractor, subscription: CreditCard,
  review: ClipboardCheck, complete: Check,
};

function Chip({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-sm transition-colors",
        active ? "border-primary bg-primary/15 text-primary" : "border-border bg-card text-muted-foreground hover:bg-accent/30"
      )}>
      {active && <Check className="mr-1 inline h-3.5 w-3.5" />}{children}
    </button>
  );
}

function OptionCard({ active, onClick, label, icon: Icon }) {
  return (
    <button type="button" onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors",
        active ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-accent/30"
      )}>
      {Icon && <span className={cn("flex h-10 w-10 items-center justify-center rounded-lg", active ? "bg-primary/20 text-primary" : "bg-secondary text-muted-foreground")}><Icon className="h-5 w-5" /></span>}
      <span className="flex-1 font-medium text-foreground">{label}</span>
      {active && <Check className="h-5 w-5 text-primary" />}
    </button>
  );
}

function StepShell({ icon: Icon, title, help, children, step, total }) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary"><Icon className="h-5 w-5" /></span>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{useT()("onboarding.step_of", { current: step, total })}</p>
          <h2 className="font-display text-xl font-bold text-foreground">{title}</h2>
        </div>
      </div>
      {help && <p className="mb-5 text-sm text-muted-foreground">{help}</p>}
      {children}
    </div>
  );
}

export default function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t, lang, setLang } = useI18n();
  const { profile, loading, ensure, save } = useProfile();
  const [plans, setPlans] = useState([]);
  const [currentSub, setCurrentSub] = useState(null);
  const [draft, setDraft] = useState(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const total = ONBOARDING_STEPS.length;

  // Ensure a profile exists, then seed draft + resume step.
  useEffect(() => {
    if (loading || !user) return;
    (async () => {
      const p = profile || await ensure({ user_id: user.id });
      setDraft({
        full_name: p.full_name || user.full_name || "",
        phone: p.phone || "",
        preferred_language: p.preferred_language || lang,
        country_code: p.country_code || "",
        country: p.country || "",
        currency: p.currency || "USD",
        timezone: p.timezone || "",
        user_type: p.user_type || "farmer",
        experience_level: p.experience_level || "beginner",
        professional_role: p.professional_role || "",
        admin_level_1: p.admin_level_1 || "",
        admin_level_2: p.admin_level_2 || "",
        admin_level_3: p.admin_level_3 || "",
        admin_level_4: p.admin_level_4 || "",
        admin_level_5: p.admin_level_5 || "",
        locality: p.locality || "",
        gps_lat: p.gps_lat,
        gps_lng: p.gps_lng,
        location_id: p.location_id || "",
        interests: p.interests || [],
        crop_interests: p.crop_interests || [],
        livestock_interests: p.livestock_interests || [],
        training_interests: p.training_interests || [],
        goals: p.goals || [],
        has_farm: !!p.has_farm,
        has_livestock: !!p.has_livestock,
        farm_status_choice: p.farm_status_choice || "",
        subscription_id: p.subscription_id || "",
      });
      const resume = Math.min(p.onboarding_step || 0, ONBOARDING_STEPS.length - 1);
      setStep(resume);
      if (!profile) logAudit({ user, action: "onboarding.start", resource: "UserProfile" });
    })();
  }, [loading, user, profile]);

  useEffect(() => {
    listPlans().then(setPlans);
    if (user) getUserSubscription(user).then(setCurrentSub);
  }, [user]);

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const toggleArray = (field, val) => setDraft((d) => {
    const arr = d[field] || [];
    return { ...d, [field]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val] };
  });

  const validate = () => {
    const s = ONBOARDING_STEPS[step].id;
    if (s === "user_type" && !draft.user_type) return t("onboarding.complete_required");
    if (s === "country" && !draft.country_code) return t("onboarding.complete_required");
    if (s === "language" && !draft.preferred_language) return t("onboarding.complete_required");
    return "";
  };

  const persistStep = async (newStep) => {
    if (!profile?.id) return;
    await save(
      { ...draft, onboarding_status: "in_progress", onboarding_step: newStep },
      { mirror: { user_type: draft.user_type, language: draft.preferred_language, country_code: draft.country_code } }
    );
  };

  const next = async () => {
    setErr("");
    const v = validate();
    if (v) { setErr(v); return; }
    setSaving(true);
    try {
      const nextStep = step + 1;
      await persistStep(nextStep);
      logAudit({ user, action: "onboarding.step_complete", resource: "UserProfile", resource_id: profile?.id, meta: ONBOARDING_STEPS[step].id });
      if (draft.preferred_language && draft.preferred_language !== lang) {
        // i18n setLang persists to user.data; it will re-sync on reload.
      }
      setStep(nextStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setErr(e?.message || "Could not save step.");
    } finally {
      setSaving(false);
    }
  };

  const back = () => { setErr(""); setStep((s) => Math.max(0, s - 1)); window.scrollTo({ top: 0 }); };

  const finish = async () => {
    setSaving(true); setErr("");
    try {
      await save(
        { ...draft, onboarding_status: "complete", onboarding_step: ONBOARDING_STEPS.length - 1 },
        { mirror: { user_type: draft.user_type, language: draft.preferred_language, country_code: draft.country_code }, refreshAuth: true }
      );
      await logAudit({ user, action: "onboarding.complete", resource: "UserProfile", resource_id: profile?.id });
      navigate(postOnboardingPath(user, draft), { replace: true });
    } catch (e) {
      setErr(e?.message || "Could not complete onboarding.");
    } finally {
      setSaving(false);
    }
  };

  const choosePlan = async (plan) => {
    setSaving(true); setErr("");
    try {
      let sub = currentSub;
      if (!sub || sub.plan_code !== plan.code) {
        sub = await subscribeToPlan({ user, plan, billing_period: "monthly", country: draft.country_code, currency: draft.currency });
        setCurrentSub(sub);
        set({ subscription_id: sub.id });
        await save({ subscription_id: sub.id });
        await logAudit({ user, action: "subscription.select", resource: "Subscription", resource_id: sub.id, meta: plan.code });
      }
    } catch (e) {
      setErr(e?.message || "Could not select plan.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !draft) {
    return <div className="flex h-full items-center justify-center py-24 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  const StepIcon = STEP_ICONS[ONBOARDING_STEPS[step].id];
  const stepMeta = ONBOARDING_STEPS[step];
  const isLast = step === ONBOARDING_STEPS.length - 1;
  const isReview = ONBOARDING_STEPS[step].id === "review";
  const isComplete = ONBOARDING_STEPS[step].id === "complete";

  return (
    <div className="min-h-screen bg-background">
      {/* Progress header */}
      <div className="border-b border-border bg-card/50">
        <div className="mx-auto max-w-3xl px-4 py-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-sm font-extrabold tracking-tight text-foreground">BYV AGRI AI</span>
            <span className="text-xs text-muted-foreground">{t("onboarding.step_of", { current: step + 1, total })}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((step + 1) / total) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-8 md:py-12">
        {/* --- STEP RENDER --- */}
        {ONBOARDING_STEPS[step].id === "welcome" && (
          <StepShell icon={StepIcon} step={1} total={total} title={t("onboarding.welcome_title")}>
            <p className="text-sm leading-relaxed text-muted-foreground">{t("onboarding.welcome_body")}</p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[Sprout, PawPrint, GraduationCap, Globe].map((Ic, i) => (
                <div key={i} className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 text-center">
                  <Ic className="h-7 w-7 text-primary" />
                  <span className="text-xs text-muted-foreground">{[t("nav.crops"), t("nav.livestock"), t("nav.academy"), t("settings.language")][i]}</span>
                </div>
              ))}
            </div>
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "user_type" && (
          <StepShell icon={StepIcon} step={2} total={total} title={t("onboarding.step.user_type")} help={t("onboarding.user_type_help")}>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ONBOARDING_USER_TYPES.map((o) => (
                <OptionCard key={o.value} active={draft.user_type === o.value} onClick={() => set({ user_type: o.value })} label={o.label} />
              ))}
            </div>
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "country" && (
          <StepShell icon={StepIcon} step={3} total={total} title={t("onboarding.step.country")} help={t("onboarding.country_help")}>
            <LocationPicker value={draft} onChange={(v) => {
              const cfg = findCountryByCode(v.country_code);
              set({ country_code: v.country_code, country: cfg?.name || "", currency: cfg?.default_currency || "USD", timezone: cfg?.timezone || "", admin_level_1: v.admin_level_1, admin_level_2: v.admin_level_2, admin_level_3: v.admin_level_3, admin_level_4: v.admin_level_4, admin_level_5: v.admin_level_5, locality: v.locality, gps_lat: v.gps_lat, gps_lng: v.gps_lng, location_id: v.location_id });
            }} withGps={false} />
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "language" && (
          <StepShell icon={StepIcon} step={4} total={total} title={t("onboarding.step.language")} help={t("onboarding.language_help")}>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {LANGUAGES.map((l) => (
                <OptionCard key={l.code} active={draft.preferred_language === l.code} onClick={async () => {
                  set({ preferred_language: l.code });
                  await setLang(l.code);
                }} label={l.label} icon={Globe} />
              ))}
            </div>
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "location" && (
          <StepShell icon={StepIcon} step={5} total={total} title={t("onboarding.step.location")} help={t("onboarding.location_help")}>
            <LocationPicker value={draft} onChange={(v) => set({ admin_level_1: v.admin_level_1, admin_level_2: v.admin_level_2, admin_level_3: v.admin_level_3, admin_level_4: v.admin_level_4, admin_level_5: v.admin_level_5, locality: v.locality, gps_lat: v.gps_lat, gps_lng: v.gps_lng, location_id: v.location_id })} />
            <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t("profile.location_private")}</p>
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "interests" && (
          <StepShell icon={StepIcon} step={6} total={total} title={t("onboarding.step.interests")} help={t("onboarding.interests_help")}>
            <div className="flex flex-wrap gap-2">
              {AGRICULTURAL_INTERESTS.map((o) => (
                <Chip key={o.value} active={(draft.interests || []).includes(o.value)} onClick={() => toggleArray("interests", o.value)}>{o.label}</Chip>
              ))}
            </div>
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "crop_interests" && (
          <StepShell icon={StepIcon} step={7} total={total} title={t("onboarding.step.crop_interests")} help={t("onboarding.crop_interests_help")}>
            <div className="flex flex-wrap gap-2">
              {CROP_INTEREST_SUGGESTIONS.map((c) => (
                <Chip key={c} active={(draft.crop_interests || []).includes(c)} onClick={() => toggleArray("crop_interests", c)}>{c}</Chip>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Input id="crop-custom" placeholder={t("profile.add_interest")} onKeyDown={(e) => {
                if (e.key === "Enter" && e.currentTarget.value.trim()) { e.preventDefault(); toggleArray("crop_interests", e.currentTarget.value.trim()); e.currentTarget.value = ""; }
              }} />
            </div>
            {draft.crop_interests?.filter((c) => !CROP_INTEREST_SUGGESTIONS.includes(c)).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {draft.crop_interests.filter((c) => !CROP_INTEREST_SUGGESTIONS.includes(c)).map((c) => (
                  <Chip key={c} active onClick={() => toggleArray("crop_interests", c)}>{c}</Chip>
                ))}
              </div>
            )}
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "livestock_interests" && (
          <StepShell icon={StepIcon} step={8} total={total} title={t("onboarding.step.livestock_interests")} help={t("onboarding.livestock_interests_help")}>
            <div className="flex flex-wrap gap-2">
              {LIVESTOCK_INTERESTS.map((o) => (
                <Chip key={o.value} active={(draft.livestock_interests || []).includes(o.value)} onClick={() => toggleArray("livestock_interests", o.value)}>{o.label}</Chip>
              ))}
            </div>
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "experience" && (
          <StepShell icon={StepIcon} step={9} total={total} title={t("onboarding.step.experience")} help={t("onboarding.experience_help")}>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ONBOARDING_EXPERIENCE.map((o) => (
                <OptionCard key={o.value} active={draft.experience_level === o.value} onClick={() => set({ experience_level: o.value })} label={o.label} />
              ))}
            </div>
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "goals" && (
          <StepShell icon={StepIcon} step={10} total={total} title={t("onboarding.step.goals")} help={t("onboarding.goals_help")}>
            <div className="flex flex-wrap gap-2">
              {ONBOARDING_GOALS.map((o) => (
                <Chip key={o.value} active={(draft.goals || []).includes(o.value)} onClick={() => toggleArray("goals", o.value)}>{o.label}</Chip>
              ))}
            </div>
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "farm_status" && (
          <StepShell icon={StepIcon} step={11} total={total} title={t("onboarding.step.farm_status")} help={t("onboarding.farm_status_help")}>
            <div className="grid grid-cols-1 gap-2">
              {FARM_STATUS_OPTIONS.map((o) => (
                <OptionCard key={o.value} active={draft.farm_status_choice === o.value} onClick={() => set({
                  farm_status_choice: o.value,
                  has_farm: o.value === "manage" || o.value === "create",
                  has_livestock: o.value === "manage",
                })} label={o.label} icon={Tractor} />
              ))}
            </div>
          </StepShell>
        )}

        {ONBOARDING_STEPS[step].id === "subscription" && (
          <StepShell icon={StepIcon} step={12} total={total} title={t("onboarding.step.subscription")} help={t("onboarding.subscription_help")}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {plans.map((plan) => {
                const isCurrent = currentSub?.plan_code === plan.code;
                const isPaid = plan.code !== "free";
                return (
                  <div key={plan.id} className={cn("rounded-xl border p-4", isCurrent ? "border-primary bg-primary/10" : "border-border bg-card")}>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-foreground">{plan.name}</h3>
                      {isCurrent && <Badge>{t("subscription.selected")}</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{plan.description}</p>
                    {isPaid && <p className="mt-2 text-xs font-medium text-warning">{t("onboarding.payment_pending")}</p>}
                    <Button size="sm" variant={isCurrent ? "secondary" : "default"} className="mt-3 w-full" disabled={saving || isCurrent} onClick={() => choosePlan(plan)}>
                      {isCurrent ? t("subscription.selected") : t("subscription.choose")}
                    </Button>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{t("onboarding.payment_pending_desc")}</p>
          </StepShell>
        )}

        {isReview && (
          <StepShell icon={StepIcon} step={13} total={total} title={t("onboarding.step.review")} help={t("onboarding.review_help")}>
            <div className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
              <ReviewRow label={t("profile.user_type")} value={userTypesByValue(draft.user_type)?.label} onEdit={() => setStep(stepIndex("user_type"))} />
              <ReviewRow label={t("location.country")} value={draft.country || "—"} onEdit={() => setStep(stepIndex("country"))} />
              <ReviewRow label={t("settings.language")} value={LANGUAGES.find((l) => l.code === draft.preferred_language)?.label} onEdit={() => setStep(stepIndex("language"))} />
              <ReviewRow label={t("location.locality")} value={[draft.locality, draft.admin_level_1].filter(Boolean).join(", ") || "—"} onEdit={() => setStep(stepIndex("location"))} />
              <ReviewRow label={t("profile.experience")} value={ONBOARDING_EXPERIENCE.find((e) => e.value === draft.experience_level)?.label} onEdit={() => setStep(stepIndex("experience"))} />
              <ReviewRow label={t("profile.goals")} value={(draft.goals || []).length} onEdit={() => setStep(stepIndex("goals"))} />
              <ReviewRow label={t("subscription.title")} value={currentSub ? `${currentSub.plan_name} · ${statusLabel(currentSub.status)}` : t("subscription.no_subscription")} onEdit={() => setStep(stepIndex("subscription"))} />
            </div>
          </StepShell>
        )}

        {isComplete && (
          <StepShell icon={StepIcon} step={14} total={total} title={t("onboarding.complete_title")}>
            <p className="text-sm text-muted-foreground">{t("onboarding.complete_body")}</p>
          </StepShell>
        )}

        {/* Footer nav */}
        {err && <p className="mt-4 text-sm text-destructive">{err}</p>}
        <div className="mt-8 flex items-center justify-between">
          <Button variant="ghost" onClick={back} disabled={step === 0 || saving}>
            <ChevronLeft className="mr-1 h-4 w-4" /> {t("common.back")}
          </Button>
          {isLast ? (
            <Button onClick={finish} disabled={saving}>
              {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {t("onboarding.go_dashboard")}
            </Button>
          ) : (
            <Button onClick={next} disabled={saving}>
              {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {t("common.next")} <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function ReviewRow({ label, value, onEdit }) {
  const t = useT();
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-muted-foreground">{label}</span>
      <span className="flex items-center gap-2 font-medium text-foreground">
        {value}
        <button onClick={onEdit} className="text-xs text-primary hover:underline">{t("onboarding.edit_step")}</button>
      </span>
    </div>
  );
}