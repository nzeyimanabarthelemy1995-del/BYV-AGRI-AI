import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { isPlatformAdmin, setActiveOrganization, listAccessibleOrganizations } from "@/lib/access";
import { logAudit } from "@/lib/audit";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Building2, ChevronDown, Check, Globe, Plus, Loader2 } from "lucide-react";

// Top-bar organization / scope selector. Reflects the active scope (Platform /
// Organization). Switching persists the active org on the user record so RLS
// scoping changes. Platform admins can return to "All Organizations" (Platform View).
export default function OrgSwitcher() {
  const { user, checkUserAuth } = useAuth();
  const navigate = useNavigate();
  const [orgs, setOrgs] = useState([]);
  const [busy, setBusy] = useState(false);
  const platform = isPlatformAdmin(user);
  const activeId = user?.data?.organization_id;

  useEffect(() => {
    let active = true;
    (async () => {
      const list = await listAccessibleOrganizations(user);
      if (active) setOrgs(list);
    })();
    return () => { active = false; };
  }, [user?.role, activeId]);

  const label = platform && !activeId
    ? "All Organizations"
    : user?.data?.organization_name || "Personal Workspace";

  const select = async (org) => {
    setBusy(true);
    try {
      await setActiveOrganization(user, org);
      await logAudit({ user, action: org ? "scope.set_organization" : "scope.set_platform", resource: "Organization", resource_id: org?.id || "", organization_id: org?.id || "" });
      await checkUserAuth();
    } finally {
      setBusy(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm transition-colors hover:bg-accent/30">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">{platform && !activeId ? "Scope" : "Org"}</span>
          {platform && !activeId ? <Globe className="h-4 w-4 text-primary" /> : <Building2 className="h-4 w-4 text-primary" />}
          <span className="max-w-[160px] truncate font-semibold text-foreground">{label}</span>
          {busy ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 border-border bg-popover">
        <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Active scope</DropdownMenuLabel>
        {platform && (
          <DropdownMenuItem onClick={() => select(null)} className="gap-2">
            <Globe className="h-4 w-4 text-primary" /> Platform View
            {!activeId && <Check className="ml-auto h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        )}
        {orgs.length > 0 && <DropdownMenuSeparator />}
        {orgs.map((o) => (
          <DropdownMenuItem key={o.id} onClick={() => select(o)} className="gap-2">
            <Building2 className="h-4 w-4 text-primary" />
            <span className="truncate">{o.name}</span>
            {o.id === activeId && <Check className="ml-auto h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
        {orgs.length === 0 && !platform && (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">No organization — create one to begin.</p>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/organization")} className="gap-2">
          <Plus className="h-4 w-4" /> Create / manage organization
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}