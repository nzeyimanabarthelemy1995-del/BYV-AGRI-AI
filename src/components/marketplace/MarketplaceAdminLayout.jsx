import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { isPlatformAdmin } from "@/lib/access";
import { Store, ClipboardList, UserCheck, Star } from "lucide-react";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { getBreadcrumbsForPath } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "Dashboard", path: "/marketplace/admin", icon: Store },
  { label: "Listings", path: "/marketplace/admin/listings", icon: ClipboardList },
  { label: "Sellers", path: "/marketplace/admin/sellers", icon: UserCheck },
  { label: "Reviews", path: "/marketplace/admin/reviews", icon: Star },
];

export default function MarketplaceAdminLayout({ title, subtitle, children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const crumbs = getBreadcrumbsForPath(pathname);

  if (!isPlatformAdmin(user)) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center">
          <Store className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">Administrator access required</p>
          <p className="mt-1 text-xs text-muted-foreground">The marketplace admin console is restricted to platform administrators.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <Breadcrumbs items={crumbs} />
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      <nav className="flex flex-wrap gap-1.5 border-b border-border pb-2">
        {TABS.map((t) => {
          const active = pathname === t.path;
          return (
            <Link
              key={t.path}
              to={t.path}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}