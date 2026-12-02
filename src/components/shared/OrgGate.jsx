import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { createOrganization, hasActiveOrg } from "@/lib/org";
import { isPlatformAdmin } from "@/lib/access";
import { logAudit } from "@/lib/audit";
import { ORG_TYPES, ORG_STATUS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import FormSelect from "@/components/shared/FormSelect";
import LocationPicker from "@/components/shared/LocationPicker";
import { findCountryByCode, LANGUAGES, CURRENCIES } from "@/lib/countries";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Building2, Crown, Loader2 } from "lucide-react";

const DEFAULT_FORM = {
  name: "", organization_type: "farm_cooperative",
  country: "", country_code: "", admin_level_1: "", admin_level_2: "",
  admin_level_3: "", locality: "", language: "", timezone: "",
  primary_contact: "", currency: "USD", description: "", status: "active",
};

// Wraps operational pages. Renders a setup prompt when the user has no active
// organization. Platform admins bypass the setup and get an Executive welcome
// (they may still create an org to enter operational mode).
export default function OrgGate({ children }) {
  const { user, checkUserAuth } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (hasActiveOrg(user)) return children;

  const platform = isPlatformAdmin(user);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError("Organization name is required."); return; }
    setSaving(true);
    setError("");
    try {
      const org = await createOrganization(form);
      await logAudit({ user, action: "organization.create", resource: "Organization", resource_id: org.id, organization_id: org.id });
      await checkUserAuth();
      setOpen(false);
      setForm(DEFAULT_FORM);
    } catch (err) {
      setError(err?.message || "Could not create organization.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl p-4 md:p-6">
      <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary/15 text-primary">
          {platform ? <Crown className="h-7 w-7" /> : <Building2 className="h-7 w-7" />}
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-foreground">
          {platform ? "Platform Executive Access" : "Set up your organization"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {platform
            ? "You have platform-level access. Open the Executive Command Center to monitor all organizations, or create an organization to enter operational mode."
            : "BYV AGRI AI isolates every farm, crop, livestock and inventory record by organization. Create your organization to unlock operational modules — you will become its organization admin."}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {platform && (
            <Button onClick={() => navigate("/executive")}>
              <Crown className="mr-1.5 h-4 w-4" /> Executive Command Center
            </Button>
          )}
          <Button variant={platform ? "outline" : "default"} onClick={() => setOpen(true)}>
            <Building2 className="mr-1.5 h-4 w-4" /> Create organization
          </Button>
        </div>
      </div>

      <OrgCreateDialog open={open} onOpenChange={setOpen} form={form} setForm={setForm}
        onSubmit={handleCreate} saving={saving} error={error} />
    </div>
  );
}

function OrgCreateDialog({ open, onOpenChange, form, setForm, onSubmit, saving, error }) {
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create your organization</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Organization name *</Label>
            <Input value={form.name} onChange={set("name")} placeholder="Greenfield Cooperative" required />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Organization type</Label>
              <FormSelect value={form.organization_type} onValueChange={(v) => setForm({ ...form, organization_type: v })} options={ORG_TYPES} />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <FormSelect value={form.status} onValueChange={(v) => setForm({ ...form, status: v })} options={ORG_STATUS} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Location</Label>
            <LocationPicker
              value={form}
              withGps={false}
              onChange={(v) => {
                const cfg = findCountryByCode(v.country_code);
                setForm({
                  ...form,
                  country_code: v.country_code,
                  country: cfg?.name || "",
                  admin_level_1: v.admin_level_1,
                  admin_level_2: v.admin_level_2,
                  admin_level_3: v.admin_level_3,
                  locality: v.locality,
                  language: form.language || cfg?.default_language || "",
                  currency: form.currency && form.currency !== "USD" ? form.currency : (cfg?.default_currency || "USD"),
                  timezone: form.timezone || cfg?.timezone || "",
                });
              }}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Language</Label>
              <FormSelect value={form.language} onValueChange={(v) => setForm({ ...form, language: v })} options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <FormSelect value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })} options={CURRENCIES.map((c) => ({ value: c.code, label: c.code }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Timezone</Label>
              <Input value={form.timezone} onChange={set("timezone")} placeholder="Africa/Nairobi" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Primary contact</Label>
            <Input value={form.primary_contact} onChange={set("primary_contact")} placeholder="Name / email / phone" />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={set("description")} placeholder="What does this organization do?" rows={2} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Create organization
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}