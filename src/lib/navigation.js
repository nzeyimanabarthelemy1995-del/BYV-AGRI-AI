import {
  LayoutDashboard, Tractor, Sprout, PawPrint, HeartPulse, Wheat, Boxes,
  ListChecks, CloudSun, Bot, GraduationCap, Award, Store, Factory, Wallet,
  Users, Settings, Building2, Crown, BookOpen, Route, LayoutGrid, Egg, Fish,
  Bug, Gavel, ScrollText, MapPin, Beef, ShoppingCart, User, CreditCard,
  CalendarClock, Repeat, Activity, ClipboardList, History, Library,
  BookMarked, Search, Package, Ticket, Receipt, BarChart3, Layers, Tag,
  ListOrdered, ShoppingBag,
} from "lucide-react";
import { resolvePersona } from "@/lib/persona";
import { isPlatformAdmin } from "@/lib/access";
import { hasActiveOrg } from "@/lib/org";
import { can } from "@/lib/permissions";

// ============================================================================
// CENTRAL NAVIGATION CONFIGURATION — BYV Global Matrix Navigation Foundation
// ----------------------------------------------------------------------------
// Single source of truth for application navigation. Visibility is role /
// permission / organization aware and is NOT a security boundary —
// ProtectedRoute, OrgGuard and RLS remain the real authorization controls.
//
// Group shape:
//   { id, label, icon, access, path?, children?: [{ id, label, path, icon?, status? }] }
// - A group with `path` and no `children` is a leaf link (e.g. Dashboard).
// - A group with `children` is a collapsible parent.
// - `access`: { authenticated?: bool, roles?: string[], permissions?: string[], orgRequired?: bool }
// - `status: "placeholder"` marks not-yet-built modules (rendered with a badge).
// ============================================================================

export const navigation = [
  {
    id: "dashboard",
    label: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
    access: { authenticated: true },
  },
  {
    id: "executive",
    label: "Executive",
    icon: Building2,
    access: { roles: ["executive", "admin"] },
    children: [
      { id: "executive-command-center", label: "Command Center", path: "/executive", icon: Crown },
      { id: "organizations", label: "Organizations", path: "/organization", icon: Building2 },
    ],
  },
  {
    id: "farm-operations",
    label: "Farm Operations",
    icon: Wheat,
    access: { authenticated: true },
    children: [
      { id: "my-farm", label: "My Farm", path: "/farm", icon: Tractor },
      { id: "fields", label: "Fields", path: "/fields", icon: LayoutGrid },
      { id: "crops", label: "Crops", path: "/crops", icon: Sprout },
      { id: "livestock", label: "Livestock", path: "/livestock", icon: PawPrint },
      { id: "health", label: "Animal Health", path: "/health", icon: HeartPulse },
      { id: "feed", label: "Feed", path: "/feed", icon: Wheat },
      { id: "inventory", label: "Inventory", path: "/inventory", icon: Boxes },
      { id: "tasks", label: "Tasks", path: "/tasks", icon: ListChecks },
      { id: "weather", label: "Weather", path: "/weather", icon: CloudSun },
    ],
  },
  {
    id: "agriculture",
    label: "Agriculture",
    icon: Sprout,
    access: { authenticated: true },
    children: [
      { id: "agriculture-dashboard", label: "Agriculture Dashboard", path: "/agriculture", icon: Sprout },
      { id: "crop-knowledge", label: "Crop Knowledge", path: "/agriculture/knowledge", icon: BookOpen },
      { id: "books", label: "Books", path: "/agriculture/books", icon: Library },
      { id: "my-library", label: "My Library", path: "/agriculture/books/my-library", icon: BookMarked },
      { id: "agri-search", label: "Search", path: "/agriculture/books/search", icon: Search },
      { id: "farm-seasons", label: "Farm Seasons", path: "/agriculture/seasons", icon: CalendarClock },
      { id: "crop-cycles", label: "Crop Cycles", path: "/agriculture/cycles", icon: Repeat },
      { id: "farm-activities", label: "Farm Activities", path: "/agriculture/activities", icon: Activity },
      { id: "harvest", label: "Harvest", path: "/agriculture/harvest", icon: Wheat },
      { id: "farm-finance", label: "Farm Finance", path: "/agriculture/finance", icon: Wallet },
      { id: "farm-planning", label: "Farm Planning", path: "/agriculture/planning", icon: ClipboardList },
      { id: "ai-farmer", label: "AI Farmer", path: "/agriculture/ai", icon: Bot },
    ],
  },
  {
    id: "livestock",
    label: "Livestock",
    icon: Beef,
    access: { authenticated: true },
    children: [
      { id: "cattle", label: "Cattle", path: "/livestock/cattle", icon: PawPrint },
      { id: "goats", label: "Goats", path: "/livestock/goats", icon: PawPrint },
      { id: "sheep", label: "Sheep", path: "/livestock/sheep", icon: PawPrint },
      { id: "pigs", label: "Pigs", path: "/livestock/pigs", icon: PawPrint },
      { id: "poultry", label: "Poultry", path: "/livestock/poultry", icon: Egg },
      { id: "rabbits", label: "Rabbits", path: "/livestock/rabbits", icon: PawPrint },
      { id: "fish", label: "Fish", path: "/livestock/fish", icon: Fish },
      { id: "bees", label: "Bees", path: "/livestock/bees", icon: Bug },
    ],
  },
  {
    id: "academy",
    label: "Academy",
    icon: GraduationCap,
    access: { authenticated: true },
    children: [
      { id: "academy-dashboard", label: "Academy Dashboard", path: "/academy", icon: GraduationCap },
      { id: "courses", label: "Courses", path: "/academy/courses", icon: BookOpen },
      { id: "my-learning", label: "My Learning", path: "/academy/my-learning", icon: Route },
      { id: "certificates", label: "Certificates", path: "/academy/certificates", icon: Award },
    ],
  },
  {
    id: "ai",
    label: "AI",
    icon: Bot,
    access: { authenticated: true },
    children: [
      { id: "assistant", label: "AI Farmer", path: "/agriculture/ai", icon: Bot },
    ],
  },
  {
    id: "marketplace",
    label: "Marketplace",
    icon: ShoppingCart,
    access: { authenticated: true },
    children: [
      { id: "marketplace-dashboard", label: "Marketplace", path: "/marketplace", icon: Store },
      { id: "marketplace-products", label: "Products", path: "/marketplace/products", icon: Search },
      { id: "marketplace-categories", label: "Categories", path: "/marketplace/categories", icon: Layers },
      { id: "marketplace-sellers", label: "Sellers", path: "/marketplace/sellers", icon: Users },
      { id: "marketplace-sell", label: "Sell", path: "/marketplace/sell", icon: Tag },
      { id: "marketplace-my-listings", label: "My Listings", path: "/marketplace/my-listings", icon: ListOrdered },
      { id: "marketplace-orders", label: "Orders", path: "/marketplace/orders", icon: ShoppingBag },
      { id: "marketplace-admin", label: "Admin", path: "/marketplace/admin", icon: Gavel, access: { roles: ["admin"] } },
    ],
  },
  {
    id: "processing",
    label: "Processing",
    icon: Factory,
    access: { authenticated: true },
    children: [
      { id: "processing-dashboard", label: "Processing", path: "/m/processing", icon: Factory, status: "placeholder" },
    ],
  },
  {
    id: "finance",
    label: "Finance",
    icon: Wallet,
    access: { roles: ["executive", "admin", "finance"] },
    children: [
      { id: "finance-dashboard", label: "Finance", path: "/m/finance", icon: Wallet, status: "placeholder" },
    ],
  },
  {
    id: "community",
    label: "Community",
    icon: Users,
    access: { authenticated: true },
    children: [
      { id: "community-dashboard", label: "Community", path: "/m/community", icon: Users, status: "placeholder" },
    ],
  },
  {
    id: "account",
    label: "Account",
    icon: User,
    access: { authenticated: true },
    children: [
      { id: "profile", label: "Profile", path: "/profile", icon: User },
      { id: "subscription", label: "Subscription", path: "/subscription", icon: CreditCard },
      { id: "subscription-plans", label: "Subscription Plans", path: "/subscription/plans", icon: CreditCard },
      { id: "subscription-history", label: "Subscription History", path: "/subscription/history", icon: History },
      { id: "orders", label: "Orders", path: "/orders", icon: ShoppingCart },
      { id: "my-purchases", label: "My Purchases", path: "/my-purchases", icon: Package },
      { id: "settings", label: "Settings", path: "/settings", icon: Settings },
    ],
  },
  {
    id: "commerce-admin",
    label: "Commerce",
    icon: Store,
    access: { roles: ["admin"] },
    children: [
      { id: "commerce-dashboard", label: "Commerce Console", path: "/commerce", icon: Store },
      { id: "commerce-products", label: "Products", path: "/commerce/products", icon: Package },
      { id: "commerce-orders", label: "Orders", path: "/commerce/orders", icon: ClipboardList },
      { id: "commerce-payments", label: "Payments", path: "/commerce/payments", icon: CreditCard },
      { id: "commerce-entitlements", label: "Entitlements", path: "/commerce/entitlements", icon: Ticket },
      { id: "commerce-transactions", label: "Transactions", path: "/commerce/transactions", icon: ShoppingCart },
      { id: "commerce-invoices", label: "Invoices", path: "/commerce/invoices", icon: Receipt },
      { id: "commerce-revenue", label: "Revenue", path: "/commerce/revenue", icon: BarChart3 },
    ],
  },
  {
    id: "administration",
    label: "Administration",
    icon: Settings,
    access: { roles: ["admin"] },
    children: [
      { id: "organization-admin", label: "Organization", path: "/organization", icon: Building2 },
      { id: "users", label: "Users", path: "/m/users", icon: Users, status: "placeholder" },
      { id: "roles", label: "Roles", path: "/m/roles", icon: Gavel, status: "placeholder" },
      { id: "permissions", label: "Permissions", path: "/m/permissions", icon: ScrollText, status: "placeholder" },
      { id: "locations", label: "Locations", path: "/m/locations", icon: MapPin, status: "placeholder" },
      { id: "audit", label: "Audit", path: "/m/audit", icon: ScrollText, status: "placeholder" },
    ],
  },
];

// --- Access resolution -------------------------------------------------------
// "admin" maps to the Base44 platform admin role; other role tokens match the
// resolved persona, the org role, or the onboarding user_type. This reuses the
// existing role/permission helpers — no parallel RBAC system is introduced.
function hasRole(user, role) {
  if (!user) return false;
  if (role === "admin") return isPlatformAdmin(user);
  const persona = resolvePersona(user);
  return persona === role || user?.data?.org_role === role || user?.data?.user_type === role;
}

function accessAllowed(access, user, permissions) {
  if (!access) return true;
  if (access.authenticated && !user) return false;
  if (access.roles?.length && !access.roles.some((r) => hasRole(user, r))) return false;
  if (access.permissions?.length && !access.permissions.every((p) => can(user, p))) return false;
  if (access.orgRequired && !hasActiveOrg(user)) return false;
  return true;
}

// --- Public filter helper ----------------------------------------------------
// filterNavigationForUser(navigation, user, organization, permissions)
// Returns the groups (and their visible children) the user may see.
export function filterNavigationForUser(navigationArr, user, _organization, _permissions) {
  if (!user) return [];
  return navigationArr
    .filter((g) => accessAllowed(g.access, user, _permissions))
    .map((g) => ({
      ...g,
      children: (g.children || []).filter((c) => accessAllowed(c.access, user, _permissions)),
    }))
    .filter((g) => !g.children || g.children.length > 0 || g.path);
}

// --- Active-route helpers ----------------------------------------------------
export function isPathActive(path, currentPath) {
  if (!path || !currentPath) return false;
  if (path === "/") return currentPath === "/";
  return currentPath === path || currentPath.startsWith(path + "/");
}

// Longest-prefix child match within a group (so /livestock/cattle activates
// "Cattle", not the broader "Livestock Dashboard" /livestock).
export function bestChildForPath(group, currentPath) {
  if (!group.children) return null;
  const matches = group.children
    .filter((c) => isPathActive(c.path, currentPath))
    .sort((a, b) => b.path.length - a.path.length);
  return matches[0] || null;
}

export function findGroupByChildPath(path) {
  return navigation.find((g) => g.children?.some((c) => isPathActive(c.path, path)));
}

// Best (longest-prefix) nav item match across all groups → { item, group }.
export function findNavItemByPath(path) {
  let best = null;
  for (const g of navigation) {
    if (g.children) {
      const c = bestChildForPath(g, path);
      if (c && (!best || c.path.length > best.item.path.length)) best = { item: c, group: g };
    } else if (isPathActive(g.path, path) && (!best || g.path.length > best.item.path.length)) {
      best = { item: { ...g, path: g.path }, group: null };
    }
  }
  return best;
}

// Exact path match (used by ModulePlaceholder label resolution + search).
export function findNavByPath(path) {
  for (const g of navigation) {
    if (g.children) {
      const c = g.children.find((x) => x.path === path);
      if (c) return { ...c, category: g.label };
    } else if (g.path === path) return { ...g, category: g.label };
  }
  return null;
}

// Breadcrumb trail derived from central labels: Home → [group] → child.
// Consecutive duplicate labels are collapsed.
export function getBreadcrumbsForPath(path) {
  const trail = [{ label: "Dashboard", to: "/" }];
  if (!path || path === "/") return trail;
  const match = findNavItemByPath(path);
  if (!match) return trail;
  if (match.group && match.group.label !== "Dashboard" && match.group.label !== match.item.label) {
    trail.push({ label: match.group.label, to: match.group.path || match.item.path });
  }
  trail.push({ label: match.item.label, to: match.item.path });
  return trail;
}

// --- Back-compat consumers (AppLayout, mobile bar, legacy) ------------------
export function getNavForUser(user) {
  return filterNavigationForUser(navigation, user);
}

export function flatNavList() {
  return navigation.flatMap((g) =>
    (g.children || [{ ...g }]).map((item) => ({ ...item, category: g.label }))
  );
}

export function getPrimaryNav(user) {
  return getNavForUser(user).flatMap((g) => g.children || [{ ...g }]);
}

// Mobile bottom-bar quick destinations (center elevated).
export function getMobileNav(user) {
  const persona = resolvePersona(user);
  const isExec = persona === "platform_admin" || persona === "executive";
  if (isExec) {
    return [
      { label: "Home", path: "/", icon: LayoutDashboard },
      { label: "Executive", path: "/executive", icon: Crown, center: true },
      { label: "Academy", path: "/academy", icon: GraduationCap },
      { label: "Menu", path: "/m/menu", icon: Settings },
    ];
  }
  return [
    { label: "Home", path: "/", icon: LayoutDashboard },
    { label: "Operations", path: "/farm", icon: Tractor },
    { label: "Ask AI", path: "/agriculture/ai", icon: Bot, center: true },
    { label: "Academy", path: "/academy", icon: GraduationCap },
    { label: "Menu", path: "/m/menu", icon: Settings },
  ];
}

export default navigation;