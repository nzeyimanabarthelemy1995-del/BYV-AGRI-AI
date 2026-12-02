// Onboarding configuration: step order, selectable options, and the experience
// / goal / interest vocabularies. Options that map onto UserProfile enum fields
// reuse existing enum values (see persona.js USER_TYPES / EXPERIENCE_LEVELS).
// Interest selections are stored as free strings — they never create Crop or
// Livestock records.

export const ONBOARDING_STEPS = [
  { id: "welcome", key: "onboarding.step.welcome" },
  { id: "user_type", key: "onboarding.step.user_type" },
  { id: "country", key: "onboarding.step.country" },
  { id: "language", key: "onboarding.step.language" },
  { id: "location", key: "onboarding.step.location" },
  { id: "interests", key: "onboarding.step.interests" },
  { id: "crop_interests", key: "onboarding.step.crop_interests" },
  { id: "livestock_interests", key: "onboarding.step.livestock_interests" },
  { id: "experience", key: "onboarding.step.experience" },
  { id: "goals", key: "onboarding.step.goals" },
  { id: "farm_status", key: "onboarding.step.farm_status" },
  { id: "subscription", key: "onboarding.step.subscription" },
  { id: "review", key: "onboarding.step.review" },
  { id: "complete", key: "onboarding.step.complete" },
];

// Step index by id (1-based, since welcome is informational).
export const stepIndex = (id) => ONBOARDING_STEPS.findIndex((s) => s.id === id);

// User-type options presented during onboarding (mapped to UserProfile enum).
export const ONBOARDING_USER_TYPES = [
  { value: "farmer", label: "Farmer" },
  { value: "livestock_keeper", label: "Livestock Keeper" },
  { value: "agronomist", label: "Agronomist" },
  { value: "veterinarian", label: "Veterinarian" },
  { value: "trainer", label: "Trainer" },
  { value: "student", label: "Student" },
  { value: "expert", label: "Expert" },
  { value: "cooperative", label: "Cooperative" },
  { value: "business", label: "Agribusiness" },
  { value: "supplier", label: "Supplier" },
  { value: "buyer", label: "Buyer" },
  { value: "other", label: "Other" },
];

// Experience levels (onboarding wording mapped to the UserProfile enum).
export const ONBOARDING_EXPERIENCE = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "experienced", label: "Advanced" },
  { value: "expert", label: "Professional" },
];

// Agricultural interests (multi-select → profile.interests).
export const AGRICULTURAL_INTERESTS = [
  { value: "crop_farming", label: "Crop Farming" },
  { value: "livestock", label: "Livestock" },
  { value: "poultry", label: "Poultry" },
  { value: "aquaculture", label: "Aquaculture" },
  { value: "beekeeping", label: "Beekeeping" },
  { value: "agro_processing", label: "Agro-processing" },
  { value: "agribusiness", label: "Agribusiness" },
  { value: "farm_management", label: "Farm Management" },
  { value: "agricultural_training", label: "Agricultural Training" },
  { value: "veterinary", label: "Veterinary" },
  { value: "markets", label: "Markets" },
  { value: "inputs", label: "Inputs" },
  { value: "equipment", label: "Equipment" },
  { value: "ai_in_agriculture", label: "AI in Agriculture" },
];

// Common crop interest suggestions (free text + suggestions → profile.crop_interests).
export const CROP_INTEREST_SUGGESTIONS = [
  "Maize", "Beans", "Rice", "Cassava", "Banana", "Potato", "Sweet Potato",
  "Coffee", "Tea", "Soybean", "Groundnut", "Wheat", "Sorghum", "Millet",
  "Tomato", "Onion", "Cabbage", "Carrot", "Pepper", "Vegetables", "Sugarcane",
];

// Livestock species interests (→ profile.livestock_interests).
export const LIVESTOCK_INTERESTS = [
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

// Onboarding goals (multi-select → profile.goals).
export const ONBOARDING_GOALS = [
  { value: "learn_farming", label: "Learn farming" },
  { value: "start_farm", label: "Start a farm" },
  { value: "improve_crops", label: "Improve crop production" },
  { value: "improve_livestock", label: "Improve livestock production" },
  { value: "prevent_losses", label: "Prevent losses" },
  { value: "learn_animal_health", label: "Learn animal health" },
  { value: "get_certified", label: "Get certified" },
  { value: "find_markets", label: "Find markets" },
  { value: "sell_products", label: "Sell products" },
  { value: "buy_inputs", label: "Buy inputs" },
  { value: "find_experts", label: "Find experts" },
  { value: "manage_farm", label: "Manage a farm" },
  { value: "use_ai", label: "Use AI" },
  { value: "start_agribusiness", label: "Start agribusiness" },
];

// Farm status options (step 11). "manage"/"create" set has_farm; "learning only"
// leaves it unset. Never forces farm creation.
export const FARM_STATUS_OPTIONS = [
  { value: "manage", label: "I already manage a farm" },
  { value: "create", label: "I want to create a farm" },
  { value: "organization", label: "I belong to an organization/cooperative" },
  { value: "learning", label: "I am learning only" },
  { value: "not_now", label: "Not now" },
];

export const userTypesByValue = (v) => ONBOARDING_USER_TYPES.find((o) => o.value === v);
export const experienceByValue = (v) => ONBOARDING_EXPERIENCE.find((o) => o.value === v);
export const farmStatusByValue = (v) => FARM_STATUS_OPTIONS.find((o) => o.value === v);