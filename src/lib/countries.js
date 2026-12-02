// Country configuration foundation for BYV AGRI AI.
//
// Reference data for the 6 initial launch countries. Each country declares its
// own administrative hierarchy (level count + labels differ per country) so the
// UI never hard-codes "Province" / "District" terminology. The data model supports
// adding more countries later by inserting Country + AdministrativeUnit records.
//
// This module is the single source of truth for country config used by the UI
// (location picker labels, defaults). Persisted copies live in the Country and
// AdministrativeUnit entities.

export const LANGUAGES = [
  { code: "en", label: "English", label_fr: "Anglais" },
  { code: "fr", label: "Français", label_fr: "Français" },
  { code: "sw", label: "Kiswahili", label_fr: "Kiswahili" },
  { code: "rn", label: "Kirundi", label_fr: "Kirundi" },
];

export const CURRENCIES = [
  { code: "USD", label: "USD", symbol: "$" },
  { code: "BIF", label: "Burundian Franc", symbol: "FBu" },
  { code: "RWF", label: "Rwandan Franc", symbol: "FRw" },
  { code: "TZS", label: "Tanzanian Shilling", symbol: "TSh" },
  { code: "KES", label: "Kenyan Shilling", symbol: "KSh" },
  { code: "UGX", label: "Ugandan Shilling", symbol: "USh" },
  { code: "ZMW", label: "Zambian Kwacha", symbol: "ZK" },
];

// Initial launch countries. admin_levels is the configurable hierarchy metadata.
export const COUNTRY_CONFIG = [
  {
    name: "Burundi",
    code: "BI",
    iso3: "BDI",
    default_language: "rn",
    supported_languages: ["rn", "fr", "en"],
    default_currency: "BIF",
    supported_currencies: ["BIF", "USD"],
    timezone: "Africa/Bujumbura",
    admin_levels: [
      { level: 1, label: "Province", label_plural: "Provinces" },
      { level: 2, label: "Commune", label_plural: "Communes" },
      { level: 3, label: "Colline", label_plural: "Collines" },
    ],
  },
  {
    name: "Rwanda",
    code: "RW",
    iso3: "RWA",
    default_language: "fr",
    supported_languages: ["fr", "en", "rn"],
    default_currency: "RWF",
    supported_currencies: ["RWF", "USD"],
    timezone: "Africa/Kigali",
    admin_levels: [
      { level: 1, label: "Province", label_plural: "Provinces" },
      { level: 2, label: "District", label_plural: "Districts" },
      { level: 3, label: "Sector", label_plural: "Sectors" },
      { level: 4, label: "Cell", label_plural: "Cells" },
      { level: 5, label: "Umudugudu", label_plural: "Umudugudu" },
    ],
  },
  {
    name: "Tanzania",
    code: "TZ",
    iso3: "TZA",
    default_language: "sw",
    supported_languages: ["sw", "en"],
    default_currency: "TZS",
    supported_currencies: ["TZS", "USD"],
    timezone: "Africa/Dar_es_Salaam",
    admin_levels: [
      { level: 1, label: "Region", label_plural: "Regions" },
      { level: 2, label: "District", label_plural: "Districts" },
      { level: 3, label: "Ward", label_plural: "Wards" },
      { level: 4, label: "Village", label_plural: "Villages" },
    ],
  },
  {
    name: "Kenya",
    code: "KE",
    iso3: "KEN",
    default_language: "en",
    supported_languages: ["en", "sw"],
    default_currency: "KES",
    supported_currencies: ["KES", "USD"],
    timezone: "Africa/Nairobi",
    admin_levels: [
      { level: 1, label: "County", label_plural: "Counties" },
      { level: 2, label: "Sub-County", label_plural: "Sub-Counties" },
      { level: 3, label: "Ward", label_plural: "Wards" },
      { level: 4, label: "Village", label_plural: "Villages" },
    ],
  },
  {
    name: "Uganda",
    code: "UG",
    iso3: "UGA",
    default_language: "en",
    supported_languages: ["en", "sw"],
    default_currency: "UGX",
    supported_currencies: ["UGX", "USD"],
    timezone: "Africa/Kampala",
    admin_levels: [
      { level: 1, label: "District", label_plural: "Districts" },
      { level: 2, label: "County", label_plural: "Counties" },
      { level: 3, label: "Sub-County", label_plural: "Sub-Counties" },
      { level: 4, label: "Parish", label_plural: "Parishes" },
      { level: 5, label: "Village", label_plural: "Villages" },
    ],
  },
  {
    name: "Zambia",
    code: "ZM",
    iso3: "ZMB",
    default_language: "en",
    supported_languages: ["en"],
    default_currency: "ZMW",
    supported_currencies: ["ZMW", "USD"],
    timezone: "Africa/Lusaka",
    admin_levels: [
      { level: 1, label: "Province", label_plural: "Provinces" },
      { level: 2, label: "District", label_plural: "Districts" },
      { level: 3, label: "Ward", label_plural: "Wards" },
    ],
  },
];

// Level-1 administrative units seed (real names). Representative subset for
// countries with many level-1 units; the hierarchy is fully extensible.
export const ADMIN_UNITS_SEED = [
  // Burundi — Provinces
  { country_code: "BI", level: 1, name: "Bubanza" }, { country_code: "BI", level: 1, name: "Bujumbura Mairie" },
  { country_code: "BI", level: 1, name: "Bujumbura Rural" }, { country_code: "BI", level: 1, name: "Bururi" },
  { country_code: "BI", level: 1, name: "Cankuzo" }, { country_code: "BI", level: 1, name: "Cibitoke" },
  { country_code: "BI", level: 1, name: "Gitega" }, { country_code: "BI", level: 1, name: "Karuzi" },
  { country_code: "BI", level: 1, name: "Kayanza" }, { country_code: "BI", level: 1, name: "Kirundo" },
  { country_code: "BI", level: 1, name: "Makamba" }, { country_code: "BI", level: 1, name: "Muramvya" },
  { country_code: "BI", level: 1, name: "Muyinga" }, { country_code: "BI", level: 1, name: "Mwaro" },
  { country_code: "BI", level: 1, name: "Ngozi" }, { country_code: "BI", level: 1, name: "Rutana" },
  { country_code: "BI", level: 1, name: "Ruyigi" }, { country_code: "BI", level: 1, name: "Rumonge" },
  // Rwanda — Provinces
  { country_code: "RW", level: 1, name: "Kigali City" }, { country_code: "RW", level: 1, name: "Northern Province" },
  { country_code: "RW", level: 1, name: "Southern Province" }, { country_code: "RW", level: 1, name: "Eastern Province" },
  { country_code: "RW", level: 1, name: "Western Province" },
  // Tanzania — Regions
  { country_code: "TZ", level: 1, name: "Arusha" }, { country_code: "TZ", level: 1, name: "Dar es Salaam" },
  { country_code: "TZ", level: 1, name: "Dodoma" }, { country_code: "TZ", level: 1, name: "Geita" },
  { country_code: "TZ", level: 1, name: "Kagera" }, { country_code: "TZ", level: 1, name: "Kigoma" },
  { country_code: "TZ", level: 1, name: "Kilimanjaro" }, { country_code: "TZ", level: 1, name: "Lindi" },
  { country_code: "TZ", level: 1, name: "Manyara" }, { country_code: "TZ", level: 1, name: "Mara" },
  { country_code: "TZ", level: 1, name: "Mbeya" }, { country_code: "TZ", level: 1, name: "Morogoro" },
  { country_code: "TZ", level: 1, name: "Mwanza" }, { country_code: "TZ", level: 1, name: "Shinyanga" },
  { country_code: "TZ", level: 1, name: "Tabora" }, { country_code: "TZ", level: 1, name: "Tanga" },
  // Kenya — Counties
  { country_code: "KE", level: 1, name: "Nairobi" }, { country_code: "KE", level: 1, name: "Mombasa" },
  { country_code: "KE", level: 1, name: "Nakuru" }, { country_code: "KE", level: 1, name: "Kisumu" },
  { country_code: "KE", level: 1, name: "Kiambu" }, { country_code: "KE", level: 1, name: "Meru" },
  { country_code: "KE", level: 1, name: "Nyeri" }, { country_code: "KE", level: 1, name: "Kakamega" },
  { country_code: "KE", level: 1, name: "Bungoma" }, { country_code: "KE", level: 1, name: "Uasin Gishu" },
  { country_code: "KE", level: 1, name: "Trans Nzoia" }, { country_code: "KE", level: 1, name: "Narok" },
  { country_code: "KE", level: 1, name: "Kajiado" }, { country_code: "KE", level: 1, name: "Machakos" },
  { country_code: "KE", level: 1, name: "Makueni" },
  // Uganda — Districts
  { country_code: "UG", level: 1, name: "Kampala" }, { country_code: "UG", level: 1, name: "Wakiso" },
  { country_code: "UG", level: 1, name: "Mukono" }, { country_code: "UG", level: 1, name: "Jinja" },
  { country_code: "UG", level: 1, name: "Mbale" }, { country_code: "UG", level: 1, name: "Gulu" },
  { country_code: "UG", level: 1, name: "Lira" }, { country_code: "UG", level: 1, name: "Mbarara" },
  { country_code: "UG", level: 1, name: "Masaka" }, { country_code: "UG", level: 1, name: "Kasese" },
  { country_code: "UG", level: 1, name: "Hoima" }, { country_code: "UG", level: 1, name: "Arua" },
  // Zambia — Provinces
  { country_code: "ZM", level: 1, name: "Central" }, { country_code: "ZM", level: 1, name: "Copperbelt" },
  { country_code: "ZM", level: 1, name: "Eastern" }, { country_code: "ZM", level: 1, name: "Luapula" },
  { country_code: "ZM", level: 1, name: "Lusaka" }, { country_code: "ZM", level: 1, name: "Muchinga" },
  { country_code: "ZM", level: 1, name: "Northern" }, { country_code: "ZM", level: 1, name: "North-Western" },
  { country_code: "ZM", level: 1, name: "Southern" }, { country_code: "ZM", level: 1, name: "Western" },
];

export const findCountryByCode = (code) => COUNTRY_CONFIG.find((c) => c.code === code);
export const languageLabel = (code) => LANGUAGES.find((l) => l.code === code)?.label || code;
export const currencyLabel = (code) => CURRENCIES.find((c) => c.code === code)?.label || code;