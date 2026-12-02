// RBAC architecture for BYV AGRI AI.
//
// Platform RLS enforces organization-scoped access at the data layer (a user
// only reads/writes records whose organization_id matches their own, plus
// platform admins). This file defines the role/permission matrix used by the
// UI for least-privilege gating. It is the prepared ABAC foundation; full
// per-permission enforcement at the backend is a later phase (documented in
// SECURITY.md). RLS remains the authoritative isolation control.

export const ORG_ROLES = [
  { value: "platform_admin", label: "Platform Admin" },
  { value: "org_admin", label: "Organization Admin" },
  { value: "farm_manager", label: "Farm Manager" },
  { value: "farmer", label: "Farmer" },
  { value: "livestock_keeper", label: "Livestock Keeper" },
  { value: "agronomist", label: "Agronomist" },
  { value: "veterinarian", label: "Veterinarian" },
  { value: "worker", label: "Worker" },
  { value: "trainer", label: "Trainer" },
  { value: "student", label: "Student" },
  { value: "buyer", label: "Buyer" },
  { value: "seller", label: "Seller" },
  { value: "supplier", label: "Supplier" },
];

export const PERMISSIONS = [
  "organization.read", "organization.manage",
  "farm.read", "farm.create", "farm.update", "farm.delete",
  "field.read", "field.create", "field.update", "field.delete",
  "crop.read", "crop.create", "crop.update", "crop.delete",
  "livestock.read", "livestock.create", "livestock.update", "livestock.delete",
  "health.read", "health.create", "health.update",
  "feed.read", "feed.create", "feed.update",
  "inventory.read", "inventory.create", "inventory.update",
  "task.read", "task.create", "task.update",
  "marketplace.read", "marketplace.sell", "marketplace.manage",
];

const ALL = PERMISSIONS;

// Least-privilege matrix. org_admin and platform_admin get everything.
const MATRIX = {
  platform_admin: ALL,
  org_admin: ALL,
  farm_manager: [
    "organization.read", "farm.read", "farm.update",
    "field.read", "field.create", "field.update", "field.delete",
    "crop.read", "crop.create", "crop.update", "crop.delete",
    "livestock.read", "livestock.create", "livestock.update", "livestock.delete",
    "health.read", "health.create", "health.update",
    "feed.read", "feed.create", "feed.update",
    "inventory.read", "inventory.create", "inventory.update",
    "task.read", "task.create", "task.update",
  ],
  farmer: [
    "organization.read", "farm.read",
    "field.read", "field.create", "field.update",
    "crop.read", "crop.create", "crop.update",
    "livestock.read", "livestock.create", "livestock.update",
    "feed.read", "feed.create", "feed.update",
    "inventory.read", "inventory.create", "inventory.update",
    "task.read", "task.create", "task.update",
  ],
  livestock_keeper: [
    "organization.read", "farm.read",
    "livestock.read", "livestock.create", "livestock.update",
    "health.read", "health.create", "health.update",
    "feed.read", "feed.create", "feed.update",
    "task.read", "task.create", "task.update",
  ],
  agronomist: [
    "organization.read", "farm.read",
    "field.read", "field.create", "field.update",
    "crop.read", "crop.create", "crop.update",
    "task.read", "task.create", "task.update",
  ],
  veterinarian: [
    "organization.read", "farm.read",
    "livestock.read",
    "health.read", "health.create", "health.update",
    "task.read", "task.create", "task.update",
  ],
  worker: [
    "organization.read", "farm.read",
    "crop.read", "livestock.read", "health.read", "feed.read", "inventory.read",
    "task.read", "task.update",
  ],
  trainer: ["organization.read", "farm.read", "task.read"],
  student: ["organization.read", "farm.read", "crop.read", "livestock.read"],
  seller: ["organization.read", "farm.read", "inventory.read", "task.read", "marketplace.read", "marketplace.sell"],
  supplier: ["organization.read", "farm.read", "inventory.read", "task.read", "marketplace.read", "marketplace.sell"],
  buyer: ["organization.read", "farm.read", "inventory.read", "task.read", "marketplace.read"],
};

export function can(user, permission) {
  if (!user) return false;
  if (user.role === "admin") return true;
  const role = user?.data?.org_role;
  if (!role) return false;
  if (role === "platform_admin" || role === "org_admin") return true;
  return (MATRIX[role] || []).includes(permission);
}

export const roleLabel = (value) =>
  ORG_ROLES.find((r) => r.value === value)?.label || value || "—";