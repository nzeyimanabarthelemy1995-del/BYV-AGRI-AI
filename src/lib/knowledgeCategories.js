// Extensible agriculture knowledge + book category taxonomy.
//
// Kept as a plain module (not an entity enum) so it can grow without a schema
// migration. Consumed by knowledge authoring, the library filters and the
// global agriculture search. Add categories here; the UI picks them up.
export const KNOWLEDGE_CATEGORIES = [
  { value: "crop_production", label: "Crop Production" },
  { value: "livestock", label: "Livestock" },
  { value: "animal_health", label: "Animal Health" },
  { value: "soil", label: "Soil" },
  { value: "seeds", label: "Seeds" },
  { value: "irrigation", label: "Irrigation" },
  { value: "fertilization", label: "Fertilization" },
  { value: "pest_management", label: "Pest Management" },
  { value: "disease_prevention", label: "Disease Prevention" },
  { value: "harvest", label: "Harvest" },
  { value: "post_harvest", label: "Post-Harvest" },
  { value: "storage", label: "Storage" },
  { value: "agribusiness", label: "Agribusiness" },
  { value: "farm_management", label: "Farm Management" },
  { value: "climate_weather", label: "Climate / Weather" },
  { value: "agro_processing", label: "Agro-processing" },
  { value: "marketing", label: "Marketing" },
  { value: "finance", label: "Finance" },
  { value: "modern_farming", label: "Modern Farming" },
  { value: "sustainable_agriculture", label: "Sustainable Agriculture" },
  { value: "general", label: "General" },
];

export const KNOWLEDGE_STATUS = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In Review" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export const KNOWLEDGE_VISIBILITY = [
  { value: "public", label: "Public" },
  { value: "subscriber", label: "Subscriber" },
  { value: "private", label: "Private" },
];

export const BOOK_STATUS = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In Review" },
  { value: "approved", label: "Approved" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export const BOOK_VISIBILITY = [
  { value: "free", label: "Free" },
  { value: "subscription", label: "Subscription" },
  { value: "purchase", label: "Purchase" },
];

export const BOOK_ACCESS_TYPE = [
  { value: "free", label: "Free" },
  { value: "subscription", label: "Subscription" },
  { value: "purchased", label: "Purchased" },
  { value: "granted", label: "Granted" },
];

export const AUTHOR_ROLES = [
  { value: "author", label: "Author" },
  { value: "co_author", label: "Co-author" },
  { value: "editor", label: "Editor" },
  { value: "contributor", label: "Contributor" },
];

export const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "sw", label: "Kiswahili" },
  { value: "rn", label: "Kirundi" },
];

export const categoryLabel = (value) =>
  KNOWLEDGE_CATEGORIES.find((c) => c.value === value)?.label || value || "—";

export const bookStatusLabel = (value) =>
  BOOK_STATUS.find((s) => s.value === value)?.label || value || "—";

export const bookVisibilityLabel = (value) =>
  BOOK_VISIBILITY.find((v) => v.value === value)?.label || value || "—";

// Publishing workflow order (lower index → earlier stage).
export const BOOK_WORKFLOW = ["draft", "review", "approved", "published", "archived"];