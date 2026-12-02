import React from "react";
import { Badge } from "@/components/ui/badge";
import { Bell, Calendar } from "lucide-react";

// Executive top bar: identity, active scope, period, notifications.
export default function ExecutiveHeader({ user, scope, orgName, onBell }) {
  const today = new Date().toLocaleDateString(undefined, {
    year: "numeric", month: "short", day: "numeric",
  });
  const initials = (user?.full_name || user?.email || "U").charAt(0).toUpperCase();

  return (
    <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-sidebar-accent/40 p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
              Executive Command Center
            </span>
            <Badge variant="outline" className="capitalize">{scope}</Badge>
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-foreground">
            Welcome, {user?.full_name || "Executive"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {orgName ? `Scope: ${orgName}` : "Monitoring authorized organizations, farms and operations."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-foreground sm:flex">
            <Calendar className="h-4 w-4" /> {today}
          </div>
          <button
            onClick={onBell}
            className="relative rounded-lg border border-border bg-background p-2 text-muted-foreground hover:text-foreground"
          >
            <Bell className="h-5 w-5" />
          </button>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
            {initials}
          </div>
        </div>
      </div>
    </div>
  );
}