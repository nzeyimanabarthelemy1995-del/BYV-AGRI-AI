import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Store, Search, Layers, Users, Tag, ListOrdered, ShoppingBag } from "lucide-react";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { getBreadcrumbsForPath } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "Dashboard", path: "/marketplace", icon: Store },
  { label: "Products", path: "/marketplace/products", icon: Search },
  { label: "Categories", path: "/marketplace/categories", icon: Layers },
  { label: "Sellers", path: "/marketplace/sellers", icon: Users },
  { label: "Sell", path: "/marketplace/sell", icon: Tag },
  { label: "My Listings", path: "/marketplace/my-listings", icon: ListOrdered },
  { label: "Orders", path: "/marketplace/orders", icon: ShoppingBag },
];

export default function MarketplaceLayout({ title, subtitle, children, actions }) {
  const { pathname } = useLocation();
  const crumbs = getBreadcrumbsForPath(pathname);

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <Breadcrumbs items={crumbs} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <nav className="flex flex-wrap gap-1.5 border-b border-border pb-2">
        {TABS.map((t) => {
          const active = pathname === t.path || (t.path !== "/marketplace" && pathname.startsWith(t.path));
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