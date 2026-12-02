import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { createOrganization } from "@/lib/org";
import { ORG_ROLES, roleLabel } from "@/lib/permissions";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import FormSelect from "@/components/shared/FormSelect";
import { logAudit } from "@/lib/audit";
import { Building2, Users, Plus, Loader2, ShieldCheck } from "lucide-react";
import { ORG_TYPES, ORG_STATUS } from "@/lib/constants";

export default function Organization() {
  const { user, checkUserAuth } = useAuth();
  const [members, setMembers] = useState([]);
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [orgForm, setOrgForm] = useState({ name: "", organization_type: "farm_cooperative", country: "", primary_contact: "", currency: "USD", description: "", status: "active" });
  const [memberForm, setMemberForm] = useState({ user_email: "", user_name: "", role: "farmer" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const orgId = user?.data?.organization_id;

  const load = async () => {
    if (!orgId) { setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const m = await base44.entities.OrganizationMember.list("-created_date", 100);
      setMembers(m || []);
      try {
        const o = await base44.entities.Organization.get(orgId);
        setOrg(o);
      } catch { setOrg({ name: user?.data?.organization_name || "Organization" }); }
    } catch (err) { setError(err?.message || "Could not load organization."); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [orgId]);

  const handleCreateOrg = async (e) => {
    e.preventDefault();
    if (!orgForm.name.trim()) { setError("Organization name is required."); return; }
    setSaving(true); setError("");
    try {
      const org = await createOrganization(orgForm);
      await logAudit({ user, action: "organization.create", resource: "Organization", resource_id: org.id, organization_id: org.id });
      await checkUserAuth(); setCreateOpen(false);
    }
    catch (err) { setError(err?.message || "Could not create organization."); }
    finally { setSaving(false); }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!memberForm.user_email.trim()) { setError("Member email is required."); return; }
    setSaving(true); setError("");
    try {
      const member = await base44.entities.OrganizationMember.create({
        organization_id: orgId,
        organization_name: user?.data?.organization_name,
        user_id: "pending-" + Date.now(),
        user_email: memberForm.user_email.trim(),
        user_name: memberForm.user_name.trim(),
        role: memberForm.role,
        status: "invited",
      });
      await logAudit({ user, action: "member.invite", resource: "OrganizationMember", resource_id: member.id, organization_id: orgId });
      setMemberOpen(false);
      setMemberForm({ user_email: "", user_name: "", role: "farmer" });
      await load();
    } catch (err) { setError(err?.message || "Could not add member."); }
    finally { setSaving(false); }
  };

  const updateMemberRole = async (m, role) => {
    await base44.entities.OrganizationMember.update(m.id, { role });
    await load();
  };

  if (!orgId) {
    return (
      <div className="mx-auto max-w-2xl p-4 md:p-6">
        <EmptyState icon={Building2} title="No active organization" description="Create your organization to become its admin and unlock farm operations."
          action={<Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Create organization</Button>} />
        <OrgCreateDialog open={createOpen} onOpenChange={setCreateOpen} form={orgForm} setForm={setOrgForm} onSubmit={handleCreateOrg} saving={saving} error={error} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 md:p-6">
      <PageHeader title={org?.name || "Organization"} subtitle="Manage your organization, members and roles.">
        <Button onClick={() => setMemberOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Add member</Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <InfoCard label="Organization" value={org?.name || "—"} icon={Building2} />
        <InfoCard label="Your role" value={roleLabel(user?.data?.org_role)} icon={ShieldCheck} />
        <InfoCard label="Members" value={members.length} icon={Users} />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {loading && <div className="flex justify-center py-10 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>}

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 font-display text-sm font-bold text-foreground">Members</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="pb-2 font-semibold">Name</th>
                <th className="pb-2 font-semibold">Email</th>
                <th className="pb-2 font-semibold">Role</th>
                <th className="pb-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 font-medium text-foreground">{m.user_name || "—"}</td>
                  <td className="py-2.5 text-xs text-muted-foreground">{m.user_email}</td>
                  <td className="py-2.5">
                    {m.user_id === user?.id ? (
                      <span className="text-xs">{roleLabel(m.role)}</span>
                    ) : (
                      <select value={m.role} onChange={(e) => updateMemberRole(m, e.target.value)} className="rounded-lg border border-border bg-background px-2 py-1 text-xs">
                        {ORG_ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                    )}
                  </td>
                  <td className="py-2.5"><Badge variant={m.status === "active" ? "secondary" : "outline"} className="capitalize">{m.status}</Badge></td>
                </tr>
              ))}
              {members.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-xs text-muted-foreground">No members recorded.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Invited members are recorded here with status "invited". Linking an invited email to a real user account requires the user to register; an admin confirms membership afterwards.
        </p>
      </section>

      <OrgCreateDialog open={createOpen} onOpenChange={setCreateOpen} form={orgForm} setForm={setOrgForm} onSubmit={handleCreateOrg} saving={saving} error={error} />

      <Dialog open={memberOpen} onOpenChange={setMemberOpen}>
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader><DialogTitle>Add a member</DialogTitle></DialogHeader>
          <form onSubmit={handleAddMember} className="space-y-4">
            <div className="space-y-1.5"><Label>Email *</Label><Input type="email" value={memberForm.user_email} onChange={(e) => setMemberForm({ ...memberForm, user_email: e.target.value })} placeholder="member@farm.co" required /></div>
            <div className="space-y-1.5"><Label>Name</Label><Input value={memberForm.user_name} onChange={(e) => setMemberForm({ ...memberForm, user_name: e.target.value })} placeholder="Jane Doe" /></div>
            <div className="space-y-1.5"><Label>Role</Label><FormSelect value={memberForm.role} onValueChange={(v) => setMemberForm({ ...memberForm, role: v })} options={ORG_ROLES.filter((r) => r.value !== "platform_admin")} /></div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMemberOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Add member</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InfoCard({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />} {label}
      </div>
      <p className="mt-1 text-lg font-bold text-foreground">{value}</p>
    </div>
  );
}

function OrgCreateDialog({ open, onOpenChange, form, setForm, onSubmit, saving, error }) {
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-card sm:max-w-lg">
        <DialogHeader><DialogTitle>Create your organization</DialogTitle></DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5"><Label>Organization name *</Label><Input value={form.name} onChange={set("name")} placeholder="Greenfield Cooperative" required /></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Organization type</Label><FormSelect value={form.organization_type} onValueChange={(v) => setForm({ ...form, organization_type: v })} options={ORG_TYPES} /></div>
            <div className="space-y-1.5"><Label>Country</Label><Input value={form.country} onChange={set("country")} placeholder="Kenya" /></div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Primary contact</Label><Input value={form.primary_contact} onChange={set("primary_contact")} placeholder="Name / email / phone" /></div>
            <div className="space-y-1.5"><Label>Status</Label><FormSelect value={form.status} onValueChange={(v) => setForm({ ...form, status: v })} options={ORG_STATUS} /></div>
          </div>
          <div className="space-y-1.5"><Label>Description</Label><Input value={form.description} onChange={set("description")} placeholder="What does this organization do?" /></div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Create</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}