import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useT } from "@/i18n";
import { logAudit } from "@/lib/audit";
import { findCountryByCode, LANGUAGES } from "@/lib/countries";
import { statusLabel, getUserSubscription } from "@/lib/subscription";
import { hasActiveOrg, getActiveOrgName } from "@/lib/org";
import { USER_TYPES, EXPERIENCE_LEVELS, personaLabel, resolvePersona } from "@/lib/persona";
import {
  AGRICULTURAL_INTERESTS, LIVESTOCK_INTERESTS, CROP_INTEREST_SUGGESTIONS,
} from "@/lib/onboarding";
import LocationPicker from "@/components/shared/LocationPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import FormSelect from "@/components/shared/FormSelect";
import PageHeader from "@/components/shared/PageHeader";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { Loader2, Check, MapPin, Building2, Tractor, CreditCard, ShieldCheck } from "lucide-react";

function Chip({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick}
      className={cn("rounded-full border px-3 py-1.5 text-sm transition-colors",
        active ? "border-primary bg-primary/15 text-primary" : "border-border bg-card text-muted-foreground hover:bg-accent/30")}>
      {active && <Check className="mr-1 inline h-3.5 w-3.5" />}{children}
    </button>
  );
}

function Card({ title, icon: Icon, children, action }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
          {Icon && <Icon className="h-4 w-4 text-primary" />}{title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const t = useT();
  const { toast } = useToast();
  const { profile, loading, save } = useProfile();
  const [subscription, setSubscription] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) getUserSubscription(user).then(setSubscription);
  }, [user]);

  useEffect(() => {
    if (profile) setDraft({
      full_name: profile.full_name || user?.full_name || "",
      phone: profile.phone || "",
      professional_role: profile.professional_role || "",
      user_type: profile.user_type || "farmer",
      experience_level: profile.experience_level || "beginner",
      preferred_language: profile.preferred_language || "en",
      currency: profile.currency || "USD",
      timezone: profile.timezone || "",
      country_code: profile.country_code || "",
      country: profile.country || "",
      admin_level_1: profile.admin_level_1 || "",
      admin_level_2: profile.admin_level_2 || "",
      admin_level_3: profile.admin_level_3 || "",
      admin_level_4: profile.admin_level_4 || "",
      admin_level_5: profile.admin_level_5 || "",
      locality: profile.locality || "",
      gps_lat: profile.gps_lat,
      gps_lng: profile.gps_lng,
      location_id: profile.location_id || "",
      interests: profile.interests || [],
      crop_interests: profile.crop_interests || [],
      livestock_interests: profile.livestock_interests || [],
      training_interests: profile.training_interests || [],
      goals: profile.goals || [],
    });
  }, [profile, user]);

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const toggleArray = (field, val) => setDraft((d) => {
    const arr = d[field] || [];
    return { ...d, [field]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val] };
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await save(draft, {
        mirror: { user_type: draft.user_type, language: draft.preferred_language, country_code: draft.country_code, full_name: draft.full_name },
        refreshAuth: true,
      });
      await logAudit({ user, action: "profile.update", resource: "UserProfile", resource_id: updated.id });
      toast({ title: t("profile.saved") });
    } catch (err) {
      toast({ title: err?.message || "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !draft) {
    return <div className="flex items-center justify-center py-24 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  const persona = resolvePersona(user);

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-4xl space-y-4 p-4 md:p-6">
      <PageHeader title={t("nav.profile")} subtitle={personaLabel(persona)} />

      {/* Complete onboarding prompt for legacy users with no profile */}
      {!profile && (
        <div className="rounded-xl border border-warning/40 bg-warning/10 p-4">
          <p className="text-sm font-medium text-foreground">{t("profile.complete_onboarding")}</p>
          <p className="text-xs text-muted-foreground">{t("profile.complete_onboarding_desc")}</p>
          <Link to="/onboarding" className="mt-2 inline-block"><Button size="sm" variant="outline">{t("common.get_started")}</Button></Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Personal information */}
        <Card title={t("profile.personal_info")} icon={ShieldCheck}>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>{t("profile.full_name")}</Label>
              <Input value={draft.full_name} onChange={(e) => set({ full_name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("profile.email")}</Label>
              <Input value={user?.email || ""} disabled className="opacity-60" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("profile.phone")}</Label>
              <Input value={draft.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+257 ..." />
            </div>
          </div>
        </Card>

        {/* Agricultural profile */}
        <Card title={t("profile.agricultural_profile")}>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>{t("profile.user_type")}</Label>
              <FormSelect value={draft.user_type} onValueChange={(v) => set({ user_type: v })} options={USER_TYPES} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("profile.professional_role")}</Label>
              <Input value={draft.professional_role} onChange={(e) => set({ professional_role: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("profile.experience")}</Label>
              <FormSelect value={draft.experience_level} onValueChange={(v) => set({ experience_level: v })} options={EXPERIENCE_LEVELS} />
            </div>
          </div>
        </Card>

        {/* Country & location */}
        <Card title={t("profile.country_location")} icon={MapPin}>
          <LocationPicker value={draft} onChange={(v) => {
            const cfg = findCountryByCode(v.country_code);
            set({ country_code: v.country_code, country: cfg?.name || draft.country, admin_level_1: v.admin_level_1, admin_level_2: v.admin_level_2, admin_level_3: v.admin_level_3, admin_level_4: v.admin_level_4, admin_level_5: v.admin_level_5, locality: v.locality, gps_lat: v.gps_lat, gps_lng: v.gps_lng, location_id: v.location_id });
          }} />
          <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t("profile.location_private")}</p>
        </Card>

        {/* Language & timezone */}
        <Card title={t("profile.preferences")}>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>{t("settings.language")}</Label>
              <FormSelect value={draft.preferred_language} onValueChange={(v) => set({ preferred_language: v })} options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("settings.timezone")}</Label>
              <Input value={draft.timezone} onChange={(e) => set({ timezone: e.target.value })} placeholder="Africa/Bujumbura" />
            </div>
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Input value={draft.currency} onChange={(e) => set({ currency: e.target.value })} placeholder="USD" />
            </div>
          </div>
        </Card>
      </div>

      {/* Interests (full width) */}
      <Card title={t("profile.agricultural_interests")}>
        <div className="flex flex-wrap gap-2">
          {AGRICULTURAL_INTERESTS.map((o) => (
            <Chip key={o.value} active={(draft.interests || []).includes(o.value)} onClick={() => toggleArray("interests", o.value)}>{o.label}</Chip>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title={t("profile.crop_interests")}>
          <div className="flex flex-wrap gap-2">
            {CROP_INTEREST_SUGGESTIONS.map((c) => (
              <Chip key={c} active={(draft.crop_interests || []).includes(c)} onClick={() => toggleArray("crop_interests", c)}>{c}</Chip>
            ))}
          </div>
          <Input className="mt-3" placeholder={t("profile.add_interest")} onKeyDown={(e) => {
            if (e.key === "Enter" && e.currentTarget.value.trim()) { e.preventDefault(); toggleArray("crop_interests", e.currentTarget.value.trim()); e.currentTarget.value = ""; }
          }} />
        </Card>
        <Card title={t("profile.livestock_interests")}>
          <div className="flex flex-wrap gap-2">
            {LIVESTOCK_INTERESTS.map((o) => (
              <Chip key={o.value} active={(draft.livestock_interests || []).includes(o.value)} onClick={() => toggleArray("livestock_interests", o.value)}>{o.label}</Chip>
            ))}
          </div>
        </Card>
      </div>

      {/* Organization / Farm / Subscription summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryTile icon={Building2} label={t("profile.organization")} value={hasActiveOrg(user) ? getActiveOrgName(user) : t("profile.no_org")} to="/organization" />
        <SummaryTile icon={Tractor} label={t("profile.farm")} value={profile?.has_farm ? t("profile.farm") : t("profile.no_farm")} to="/farm" />
        <SummaryTile icon={CreditCard} label={t("profile.subscription")} value={subscription ? `${subscription.plan_name} · ${statusLabel(subscription.status)}` : t("profile.no_subscription")} to="/subscription" />
      </div>

      {/* Security summary */}
      <Card title={t("profile.security_summary")} icon={ShieldCheck}>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">{t("header.role")}</span><Badge variant="secondary">{user?.role || "user"}</Badge></div>
          <p className="text-xs text-muted-foreground">{t("profile.role_locked")}</p>
        </div>
      </Card>

      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" disabled={saving} className="shadow-lg">
          {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {t("common.save_changes")}
        </Button>
      </div>
    </form>
  );
}

function SummaryTile({ icon: Icon, label, value, to }) {
  return (
    <Link to={to} className="block rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent/30">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground"><Icon className="h-3.5 w-3.5" /> {label}</div>
      <p className="mt-1 truncate font-medium text-foreground">{value}</p>
    </Link>
  );
}