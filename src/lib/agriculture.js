// Agriculture operating core — shared constants and service helpers for
// seasons, crop cycles, activities, harvest and farm finance.
// All data access is organization-scoped via RLS; helpers here only attach the
// active organization and standardize payloads. No fabricated data.

import { base44 } from "@/api/base44Client";
import { getActiveOrgId } from "@/lib/org";

// --- Enum option lists (consumed by forms + filters) -------------------------
export const SEASON_STATUS = [
  { value: "planned", label: "Planned" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export const CROP_CYCLE_STATUS = [
  { value: "planned", label: "Planned" },
  { value: "planted", label: "Planted" },
  { value: "growing", label: "Growing" },
  { value: "flowering", label: "Flowering" },
  { value: "fruiting", label: "Fruiting" },
  { value: "ready_for_harvest", label: "Ready for harvest" },
  { value: "harvested", label: "Harvested" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export const ACTIVITY_TYPES = [
  { value: "land_preparation", label: "Land preparation" },
  { value: "planting", label: "Planting" },
  { value: "irrigation", label: "Irrigation" },
  { value: "fertilization", label: "Fertilization" },
  { value: "weeding", label: "Weeding" },
  { value: "spraying", label: "Spraying" },
  { value: "pruning", label: "Pruning" },
  { value: "scouting", label: "Scouting" },
  { value: "harvesting", label: "Harvesting" },
  { value: "storage", label: "Storage" },
  { value: "transport", label: "Transport" },
  { value: "other", label: "Other" },
];

export const ACTIVITY_STATUS = [
  { value: "planned", label: "Planned" },
  { value: "completed", label: "Completed" },
  { value: "skipped", label: "Skipped" },
];

export const QUALITY_GRADES = [
  { value: "grade_a", label: "Grade A" },
  { value: "grade_b", label: "Grade B" },
  { value: "grade_c", label: "Grade C" },
  { value: "ungraded", label: "Ungraded" },
];

export const EXPENSE_CATEGORIES = [
  { value: "seeds", label: "Seeds" },
  { value: "fertilizer", label: "Fertilizer" },
  { value: "chemicals", label: "Chemicals" },
  { value: "labor", label: "Labor" },
  { value: "equipment", label: "Equipment" },
  { value: "fuel", label: "Fuel" },
  { value: "irrigation", label: "Irrigation" },
  { value: "transport", label: "Transport" },
  { value: "storage", label: "Storage" },
  { value: "feed", label: "Feed" },
  { value: "veterinary", label: "Veterinary" },
  { value: "other", label: "Other" },
];

export const INCOME_CATEGORIES = [
  { value: "crop_sale", label: "Crop sale" },
  { value: "livestock_sale", label: "Livestock sale" },
  { value: "produce_sale", label: "Produce sale" },
  { value: "service", label: "Service" },
  { value: "grant", label: "Grant" },
  { value: "other", label: "Other" },
];

// --- Scope guard -------------------------------------------------------------
// Returns the active org id or throws so the caller can surface a clear message
// instead of attempting an unscoped (and RLS-rejected) write.
export function requireOrg(user) {
  const id = getActiveOrgId(user);
  if (!id) throw new Error("No active organization. Create or join an organization first.");
  return id;
}

// --- Generic list helper (single page) ---------------------------------------
async function listPage(entity, sort = "-created_date", limit = 100) {
  try {
    const res = await base44.entities[entity].list(sort, limit);
    return res || [];
  } catch {
    return [];
  }
}

// --- Seasons -----------------------------------------------------------------
export const listSeasons = (farmId) =>
  farmId
    ? base44.entities.FarmSeason.filter({ farm_id: farmId }, "-created_date", 100).then((r) => r || []).catch(() => [])
    : listPage("FarmSeason");

export const createSeason = (user, payload) => {
  const org = requireOrg(user);
  return base44.entities.FarmSeason.create({ organization_id: org, ...payload });
};

export const updateSeason = (id, payload) => base44.entities.FarmSeason.update(id, payload);
export const deleteSeason = (id) => base44.entities.FarmSeason.delete(id);

// --- Crop cycles -------------------------------------------------------------
export const listCropCycles = (farmId) =>
  farmId
    ? base44.entities.CropCycle.filter({ farm_id: farmId }, "-created_date", 100).then((r) => r || []).catch(() => [])
    : listPage("CropCycle");

export const createCropCycle = (user, payload) => {
  const org = requireOrg(user);
  return base44.entities.CropCycle.create({ organization_id: org, ...payload });
};

export const updateCropCycle = (id, payload) => base44.entities.CropCycle.update(id, payload);
export const deleteCropCycle = (id) => base44.entities.CropCycle.delete(id);

// --- Activities ---------------------------------------------------------------
export const listActivities = (farmId) =>
  farmId
    ? base44.entities.FarmActivity.filter({ farm_id: farmId }, "-date", 100).then((r) => r || []).catch(() => [])
    : listPage("FarmActivity", "-date");

export const createActivity = (user, payload) => {
  const org = requireOrg(user);
  return base44.entities.FarmActivity.create({ organization_id: org, ...payload });
};

export const updateActivity = (id, payload) => base44.entities.FarmActivity.update(id, payload);
export const deleteActivity = (id) => base44.entities.FarmActivity.delete(id);

// --- Harvest -----------------------------------------------------------------
export const listHarvest = (farmId) =>
  farmId
    ? base44.entities.HarvestRecord.filter({ farm_id: farmId }, "-harvest_date", 100).then((r) => r || []).catch(() => [])
    : listPage("HarvestRecord", "-harvest_date");

export const createHarvest = (user, payload) => {
  const org = requireOrg(user);
  return base44.entities.HarvestRecord.create({ organization_id: org, ...payload });
};

export const updateHarvest = (id, payload) => base44.entities.HarvestRecord.update(id, payload);
export const deleteHarvest = (id) => base44.entities.HarvestRecord.delete(id);

// --- Finance -----------------------------------------------------------------
export const listExpenses = (farmId) =>
  farmId
    ? base44.entities.FarmExpense.filter({ farm_id: farmId }, "-date", 100).then((r) => r || []).catch(() => [])
    : listPage("FarmExpense", "-date");

export const listIncome = (farmId) =>
  farmId
    ? base44.entities.FarmIncome.filter({ farm_id: farmId }, "-date", 100).then((r) => r || []).catch(() => [])
    : listPage("FarmIncome", "-date");

export const createExpense = (user, payload) => {
  const org = requireOrg(user);
  return base44.entities.FarmExpense.create({ organization_id: org, ...payload });
};

export const createIncome = (user, payload) => {
  const org = requireOrg(user);
  return base44.entities.FarmIncome.create({ organization_id: org, ...payload });
};

export const deleteExpense = (id) => base44.entities.FarmExpense.delete(id);
export const deleteIncome = (id) => base44.entities.FarmIncome.delete(id);

// --- Aggregations (server-side sums) -----------------------------------------
export async function financeTotals(farmId) {
  const q = farmId ? { farm_id: farmId } : {};
  try {
    const [exp, inc] = await Promise.all([
      base44.entities.FarmExpense.aggregate({ query: q, sum: "amount", groupBy: "category" }).catch(() => ({ rows: [] })),
      base44.entities.FarmIncome.aggregate({ query: q, sum: "amount", groupBy: "category" }).catch(() => ({ rows: [] })),
    ]);
    const totalExpense = (exp.rows || []).reduce((s, r) => s + (r.sum_amount || 0), 0);
    const totalIncome = (inc.rows || []).reduce((s, r) => s + (r.sum_amount || 0), 0);
    return {
      totalExpense,
      totalIncome,
      net: totalIncome - totalExpense,
      expensesByCategory: exp.rows || [],
      incomeByCategory: inc.rows || [],
    };
  } catch {
    return { totalExpense: 0, totalIncome: 0, net: 0, expensesByCategory: [], incomeByCategory: [] };
  }
}