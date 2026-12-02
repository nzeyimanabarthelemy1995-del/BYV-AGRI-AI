// Centralized enums & option lists for BYV AGRI AI operational modules.
// Species is intentionally a free string (extensible) — these are suggestions only.

export const SPECIES_OPTIONS = [
  { value: "cattle", label: "Cattle" },
  { value: "goats", label: "Goats" },
  { value: "sheep", label: "Sheep" },
  { value: "pigs", label: "Pigs" },
  { value: "poultry", label: "Poultry" },
  { value: "rabbits", label: "Rabbits" },
  { value: "fish", label: "Fish" },
  { value: "bees", label: "Bees" },
  { value: "other", label: "Other" },
];

export const GROWTH_STAGES = [
  { value: "planning", label: "Planning" },
  { value: "land_preparation", label: "Land Preparation" },
  { value: "planted", label: "Planted" },
  { value: "vegetative", label: "Vegetative" },
  { value: "flowering", label: "Flowering" },
  { value: "maturation", label: "Maturation" },
  { value: "harvested", label: "Harvested" },
];

export const CROP_STATUS = [
  { value: "active", label: "Active" },
  { value: "harvested", label: "Harvested" },
  { value: "cancelled", label: "Cancelled" },
];

export const HEALTH_STATUS = [
  { value: "healthy", label: "Healthy" },
  { value: "observation", label: "Observation" },
  { value: "treatment", label: "Treatment" },
  { value: "critical", label: "Critical" },
];

export const APPETITE = [
  { value: "normal", label: "Normal" },
  { value: "reduced", label: "Reduced" },
  { value: "none", label: "None" },
  { value: "increased", label: "Increased" },
];

export const BEHAVIOR = [
  { value: "normal", label: "Normal" },
  { value: "lethargic", label: "Lethargic" },
  { value: "agitated", label: "Agitated" },
  { value: "isolated", label: "Isolated" },
];

export const FEED_CATEGORIES = [
  { value: "roughage", label: "Roughage" },
  { value: "concentrate", label: "Concentrate" },
  { value: "minerals", label: "Minerals" },
  { value: "supplements", label: "Supplements" },
  { value: "mixed", label: "Mixed" },
  { value: "other", label: "Other" },
];

export const INVENTORY_CATEGORIES = [
  { value: "seeds", label: "Seeds" },
  { value: "fertilizers", label: "Fertilizers" },
  { value: "feed", label: "Feed" },
  { value: "animal_health_supplies", label: "Animal Health Supplies" },
  { value: "equipment", label: "Equipment" },
  { value: "tools", label: "Tools" },
  { value: "packaging", label: "Packaging" },
  { value: "harvest_products", label: "Harvest Products" },
  { value: "other", label: "Other" },
];

export const INVENTORY_TX_TYPES = [
  { value: "stock_in", label: "Stock In" },
  { value: "stock_out", label: "Stock Out" },
  { value: "adjustment", label: "Adjustment" },
  { value: "transfer", label: "Transfer" },
];

export const INVENTORY_STATUS = [
  { value: "in_stock", label: "In Stock" },
  { value: "low_stock", label: "Low Stock" },
  { value: "out_of_stock", label: "Out of Stock" },
];

export const TASK_PRIORITY = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

export const TASK_STATUS = [
  { value: "pending", label: "Pending" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "verified", label: "Verified" },
  { value: "cancelled", label: "Cancelled" },
];

export const TASK_MODULES = [
  { value: "general", label: "General" },
  { value: "crops", label: "Crops" },
  { value: "livestock", label: "Livestock" },
  { value: "health", label: "Health" },
  { value: "feed", label: "Feed" },
  { value: "inventory", label: "Inventory" },
];

export const FARM_TYPES = [
  { value: "mixed", label: "Mixed" },
  { value: "crop", label: "Crop" },
  { value: "livestock", label: "Livestock" },
  { value: "poultry", label: "Poultry" },
  { value: "dairy", label: "Dairy" },
  { value: "aquaculture", label: "Aquaculture" },
];

export const LAND_UNITS = [
  { value: "acres", label: "Acres" },
  { value: "hectares", label: "Hectares" },
  { value: "square_meters", label: "m²" },
];

export const labelOf = (options, value) =>
  options.find((o) => o.value === value)?.label || (value ? value : "—");

export const speciesLabel = (value) => labelOf(SPECIES_OPTIONS, value);

export const ORG_TYPES = [
  { value: "farm_cooperative", label: "Farm Cooperative" },
  { value: "commercial_farm", label: "Commercial Farm" },
  { value: "smallholder", label: "Smallholder" },
  { value: "enterprise", label: "Enterprise" },
  { value: "government", label: "Government" },
  { value: "ngo", label: "NGO" },
  { value: "research", label: "Research" },
  { value: "other", label: "Other" },
];

export const ORG_STATUS = [
  { value: "active", label: "Active" },
  { value: "trial", label: "Trial" },
  { value: "suspended", label: "Suspended" },
  { value: "archived", label: "Archived" },
];