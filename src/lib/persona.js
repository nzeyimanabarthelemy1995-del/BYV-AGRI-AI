// Persona resolution for role-aware navigation and dashboards.
//
// The platform distinguishes the Base44 *platform role* (user.role === "admin")
// from the BYV *user_type* (chosen during onboarding, stored on the profile /
// user.data) and the *org_role* (membership role within an organization). The
// navigation and role-aware dashboards use a single resolved "persona" string.

export const PERSONAS = [
  { value: "platform_admin", label: "Platform Administrator" },
  { value: "executive", label: "Executive" },
  { value: "org_admin", label: "Organization Admin" },
  { value: "farmer", label: "Farmer" },
  { value: "livestock_keeper", label: "Livestock Keeper" },
  { value: "agronomist", label: "Agronomist" },
  { value: "veterinarian", label: "Veterinarian" },
  { value: "trainer", label: "Trainer" },
  { value: "expert", label: "Expert" },
  { value: "student", label: "Student" },
  { value: "buyer", label: "Buyer" },
  { value: "seller", label: "Seller" },
  { value: "supplier", label: "Supplier" },
  { value: "business", label: "Business" },
  { value: "processor", label: "Processor" },
  { value: "ngo", label: "NGO" },
  { value: "government", label: "Government" },
  { value: "byv_staff", label: "BYV Staff" },
  { value: "worker", label: "Worker" },
  { value: "member", label: "Member" },
];

export const USER_TYPES = [
  { value: "farmer", label: "Farmer" },
  { value: "livestock_keeper", label: "Livestock Keeper" },
  { value: "student", label: "Agricultural Student" },
  { value: "trainer", label: "Agricultural Trainer" },
  { value: "veterinarian", label: "Veterinary Professional" },
  { value: "agronomist", label: "Agronomist" },
  { value: "expert", label: "Agricultural Expert" },
  { value: "cooperative", label: "Cooperative" },
  { value: "business", label: "Agricultural Business" },
  { value: "processor", label: "Processor" },
  { value: "supplier", label: "Input Supplier" },
  { value: "buyer", label: "Buyer" },
  { value: "ngo", label: "NGO / Development" },
  { value: "government", label: "Government / Institutional" },
  { value: "byv_staff", label: "BYV Staff" },
  { value: "executive", label: "Executive" },
];

export const EXPERIENCE_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "experienced", label: "Experienced" },
  { value: "expert", label: "Expert" },
];

export const ONBOARDING_GOALS = [
  "learn_farming", "improve_crops", "improve_livestock", "prevent_diseases",
  "find_markets", "sell_products", "buy_inputs", "get_training",
  "get_certificates", "find_experts", "manage_farm", "use_ai", "start_farm_business",
];

// Resolve the single persona string used for nav/dashboard gating.
export function resolvePersona(user) {
  if (!user) return "member";
  if (user.role === "admin") return "platform_admin";
  const ut = user?.data?.user_type;
  if (ut) return ut;
  const or = user?.data?.org_role;
  if (or) return or;
  return "farmer";
}

export const personaLabel = (value) =>
  PERSONAS.find((p) => p.value === value)?.label || value || "—";