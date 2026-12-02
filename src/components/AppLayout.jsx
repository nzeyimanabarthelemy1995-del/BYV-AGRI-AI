import React, { useEffect, useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { getNavForUser, getMobileNav, isPathActive } from "@/lib/navigation";
import { useAuth } from "@/lib/AuthContext";
import { isPlatformAdmin, scopeLabel, getActiveScope } from "@/lib/access";
import OrgSwitcher from "@/components/shared/OrgSwitcher";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import NavBreadcrumbs from "@/components/shared/NavBreadcrumbs";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Bell, Search, ChevronLeft, ChevronRight, ChevronDown, X, Menu as MenuIcon, LogOut } from "lucide-react";

function PlaceholderBadge() {
  return (
    <span className="ml-auto rounded bg-warning/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-warning">
      Soon
    </span>
  );
}

function LeafItem({ item, collapsed, onClick }) {
  const location = useLocation();
  const Icon = item.icon;
  const active = isPathActive(item.path, location.pathname);
  return (
    <Link
      to={item.path}
      onClick={onClick}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        collapsed && "justify-center px-0",
        active ? "bg-sidebar-accent text-primary" : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && item.status === "placeholder" && <PlaceholderBadge />}
    </Link>
  );
}

function ChildItem({ item, onClick }) {
  const location = useLocation();
  const Icon = item.icon;
  const active = isPathActive(item.path, location.pathname);
  return (
    <Link
      to={item.path}
      onClick={onClick}
      className={cn(
        "flex items-center gap-2.5 rounded-lg py-1.5 pl-9 pr-3 text-sm transition-colors",
        active ? "bg-sidebar-accent font-medium text-primary" : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground"
      )}
    >
      {Icon ? <Icon className="h-4 w-4 shrink-0 opacity-80" /> : <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-40" />}
      <span className="truncate">{item.label}</span>
      {item.status === "placeholder" && <PlaceholderBadge />}
    </Link>
  );
}

function NavGroups({ user, collapsed, onItemClick, forceExpand }) {
  const location = useLocation();
  const groups = getNavForUser(user);
  const [collapsedGroups, setCollapsedGroups] = useState(() => {
    const active = new Set(groups.filter((g) => g.children?.some((c) => isPathActive(c.path, location.pathname))).map((g) => g.id));
    return new Set(groups.filter((g) => g.children?.length && !active.has(g.id)).map((g) => g.id));
  });

  // Auto-open the group containing the active route when navigating.
  useEffect(() => {
    const activeId = groups.find((g) => g.children?.some((c) => isPathActive(c.path, location.pathname)))?.id;
    if (activeId) setCollapsedGroups((prev) => (prev.has(activeId) ? new Set([...prev].filter((id) => id !== activeId)) : prev));
  }, [location.pathname]);

  const toggle = (id) => setCollapsedGroups((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const isOpen = (g) => forceExpand || collapsed || !collapsedGroups.has(g.id);

  return (
    <nav className="flex-1 overflow-y-auto p-2">
      {groups.map((g) => {
        // Leaf group (no children) → direct link
        if (!g.children || g.children.length === 0) {
          return (
            <div key={g.id} className="mb-1">
              <LeafItem item={g} collapsed={collapsed} onClick={onItemClick} />
            </div>
          );
        }
        const groupActive = g.children.some((c) => isPathActive(c.path, location.pathname));
        const open = isOpen(g);
        const GroupIcon = g.icon;
        return (
          <div key={g.id} className="mb-2">
            <button
              onClick={() => toggle(g.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                groupActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                collapsed && "justify-center px-0"
              )}
            >
              <GroupIcon className="h-5 w-5 shrink-0" />
              {!collapsed && <span className="truncate">{g.label}</span>}
              {!collapsed && (
                <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 transition-transform", open && "rotate-180")} />
              )}
            </button>
            {open && !collapsed && (
              <ul className="mt-0.5 space-y-0.5">
                {g.children.map((c) => (
                  <li key={c.id}>
                    <ChildItem item={c} onClick={onItemClick} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function ProfileFooter({ collapsed, onLogout }) {
  const { user } = useAuth();
  return (
    <div className="border-t border-sidebar-border p-2">
      <div className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5", collapsed && "justify-center px-0")}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
          {(user?.full_name || user?.email || "U").charAt(0).toUpperCase()}
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs font-semibold text-foreground">{user?.full_name || "Member"}</p>
            <p className="truncate text-[10px] uppercase tracking-wider text-muted-foreground">{user?.role || "user"}</p>
          </div>
        )}
        {!collapsed && (
          <button onClick={onLogout} title="Sign out" className="rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground">
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
      {collapsed && (
        <button onClick={onLogout} title="Sign out" className="mt-1 flex w-full items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground">
          <LogOut className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function DesktopRail() {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const handleLogout = async () => { await base44.auth.logout(); };
  return (
    <aside
      className={cn(
        "hidden md:flex flex-col border-r border-sidebar-border bg-sidebar-background transition-[width] duration-200",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground font-display font-extrabold">B</div>
        {!collapsed && (
          <div className="leading-tight">
            <p className="font-display text-sm font-extrabold tracking-tight text-foreground">BYV AGRI AI</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{isPlatformAdmin(user) ? "Executive" : "Operating System"}</p>
          </div>
        )}
      </div>
      <NavGroups user={user} collapsed={collapsed} />
      <ProfileFooter collapsed={collapsed} onLogout={handleLogout} />
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="flex h-12 items-center gap-2 border-t border-sidebar-border px-4 text-xs text-muted-foreground hover:text-foreground"
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        {!collapsed && <span>Collapse</span>}
      </button>
    </aside>
  );
}

function TopBar({ onOpenMenu }) {
  const { user } = useAuth();
  const scope = scopeLabel(getActiveScope(user));
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur md:px-6">
      <button onClick={onOpenMenu} className="md:hidden text-muted-foreground hover:text-foreground"><MenuIcon className="h-6 w-6" /></button>
      <OrgSwitcher />
      <span className="hidden rounded-md border border-border bg-card px-2 py-1 text-[10px] uppercase tracking-wider text-muted-foreground lg:inline">{scope}</span>
      <NavBreadcrumbs className="hidden min-w-0 flex-1 md:flex" />
      <div className="ml-auto flex items-center gap-2">
        <LanguageSwitcher />
        <button className="relative rounded-lg border border-border bg-card p-2 text-muted-foreground hover:text-foreground">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" />
        </button>
      </div>
    </header>
  );
}

function MobileBottomBar() {
  const { user } = useAuth();
  const items = getMobileNav(user);
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-border bg-sidebar-background/95 backdrop-blur md:hidden">
      {items.map((item) => {
        const Icon = item.icon;
        if (item.center) {
          return (
            <Link key={item.path} to={item.path} className="flex h-14 w-14 -translate-y-3 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30">
              <Icon className="h-6 w-6" />
            </Link>
          );
        }
        return (
          <Link key={item.path} to={item.path} className="flex flex-col items-center gap-0.5 text-[10px] font-medium text-muted-foreground">
            <Icon className="h-5 w-5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppLayout() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const handleLogout = async () => { await base44.auth.logout(); };
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <DesktopRail />
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="flex w-72 flex-col overflow-hidden border-sidebar-border bg-sidebar-background p-0">
          <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-display font-extrabold">B</div>
              <p className="font-display text-sm font-extrabold text-foreground">BYV AGRI AI</p>
            </div>
            <button onClick={() => setMenuOpen(false)} className="text-muted-foreground"><X className="h-5 w-5" /></button>
          </div>
          <NavGroups user={user} collapsed={false} onItemClick={() => setMenuOpen(false)} forceExpand />
          <ProfileFooter collapsed={false} onLogout={handleLogout} />
        </SheetContent>
      </Sheet>
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
          <Outlet />
        </main>
      </div>
      <MobileBottomBar />
    </div>
  );
}