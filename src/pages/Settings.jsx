import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useI18n, useT } from "@/i18n";
import { useProfile } from "@/hooks/useProfile";
import { logAudit } from "@/lib/audit";
import { findCountryByCode, LANGUAGES, CURRENCIES } from "@/lib/countries";
import LocationPicker from "@/components/shared/LocationPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FormSelect from "@/components/shared/FormSelect";
import PageHeader from "@/components/shared/PageHeader";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, Globe, MapPin, Clock, Bell, Lock, Sliders } from "lucide-react";

function Card({ title, icon: Icon, desc, children }) {
  const t = useT();
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
        {Icon && <Icon className="h-4 w-4 text-primary" />}{title}
      </h2>
      {desc && <p className="mt-1 text-xs text-muted-foreground">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { toast } = useToast();
  const { profile, loading, save } = useProfile();
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) setDraft({
      preferred_language: profile.preferred_language || lang,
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
      timezone: profile.timezone || "",
      currency: profile.currency || "USD",
    });
    else if (profile === null && !loading) setDraft({ preferred_language: lang, country_code: "", timezone: "", currency: "USD" });
  }, [profile, loading, lang]);

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (profile) {
        const updated = await save(draft, { mirror: { language: draft.preferred_language, country_code: draft.country_code }, refreshAuth: true });
        await logAudit({ user, action: "settings.update", resource: "UserProfile", resource_id: updated.id });
      }
      if (draft.preferred_language !== lang) await setLang(draft.preferred_language);
      toast({ title: t("settings.saved") });
    } catch (err) {
      toast({ title: err?.message || "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !draft) {
    return <div className="flex items-center justify-center py-24 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
      <PageHeader title={t("settings.title")} />

      <Card title={t("settings.language")} icon={Globe}>
        <FormSelect value={draft.preferred_language} onValueChange={(v) => set({ preferred_language: v })} options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))} />
      </Card>

      <Card title={t("settings.country") + " & " + t("settings.location")} icon={MapPin} desc={t("profile.location_private")}>
        <LocationPicker value={draft} onChange={(v) => {
          const cfg = findCountryByCode(v.country_code);
          set({ country_code: v.country_code, country: cfg?.name || draft.country, admin_level_1: v.admin_level_1, admin_level_2: v.admin_level_2, admin_level_3: v.admin_level_3, admin_level_4: v.admin_level_4, admin_level_5: v.admin_level_5, locality: v.locality, gps_lat: v.gps_lat, gps_lng: v.gps_lng, location_id: v.location_id, currency: cfg?.default_currency || draft.currency, timezone: cfg?.timezone || draft.timezone });
        }} />
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card title={t("settings.timezone")} icon={Clock}>
          <Input value={draft.timezone} onChange={(e) => set({ timezone: e.target.value })} placeholder="Africa/Bujumbura" />
        </Card>
        <Card title="Currency">
          <FormSelect value={draft.currency} onValueChange={(v) => set({ currency: v })} options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} — ${c.label}` }))} />
        </Card>
      </div>

      <Card title={t("settings.notifications")} icon={Bell} desc={t("settings.notifications_desc")}>
        <div className="space-y-2 text-sm text-muted-foreground">
          <label className="flex items-center gap-2 opacity-60"><input type="checkbox" disabled /> Email notifications</label>
          <label className="flex items-center gap-2 opacity-60"><input type="checkbox" disabled /> Push notifications</label>
        </div>
      </Card>

      <Card title={t("settings.privacy")} icon={Lock} desc={t("settings.privacy_desc")}>
        <p className="text-sm text-muted-foreground">{t("settings.privacy_desc")}</p>
      </Card>

      <Card title={t("settings.display")} icon={Sliders} desc={t("settings.notifications_desc")}>
        <p className="text-sm text-muted-foreground">Theme and density preferences will be available in a future update.</p>
      </Card>

      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" disabled={saving} className="shadow-lg">
          {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} {t("common.save_changes")}
        </Button>
      </div>
    </form>
  );
}