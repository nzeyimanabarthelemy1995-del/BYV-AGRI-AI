// Agriculture AI foundation (Phase 3.2).
//
// Builds a structured farm context from the user's real records and asks the
// platform LLM for guidance. The AI is NEVER given fabricated context: missing
// data is represented as null/empty and the prompt instructs the model to
// distinguish KNOWN DATA, RECOMMENDATION, UNCERTAINTY and MISSING INFORMATION,
// and to refuse unsafe chemical/diagnostic instructions when evidence is thin.
//
// This is a foundation, not an autonomous agronomist: it returns structured text
// the UI renders as guidance, and optionally suggests a Task the farmer can
// accept. No fake responses are generated when the LLM call is unavailable.

import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useEffect, useState, useCallback } from "react";
import { getActiveOrgId } from "@/lib/org";
import { useFarms } from "@/hooks/useFarms";
import { listSeasons, listCropCycles, listActivities } from "@/lib/agriculture";

export const AI_CATEGORIES = [
  { value: "planning", label: "Planning" },
  { value: "planting", label: "Planting" },
  { value: "irrigation", label: "Irrigation" },
  { value: "nutrition", label: "Nutrition" },
  { value: "pest_management", label: "Pest management" },
  { value: "disease_awareness", label: "Disease awareness" },
  { value: "crop_monitoring", label: "Crop monitoring" },
  { value: "harvest", label: "Harvest" },
  { value: "storage", label: "Storage" },
  { value: "marketing", label: "Marketing" },
];

// --- Context builders --------------------------------------------------------
// Each builder pulls a single page of real records. Missing context is left
// empty so the prompt honestly reflects what the farmer has recorded.

export function getFarmerContext(user, profile) {
  return {
    user_name: user?.full_name || profile?.full_name || "Farmer",
    user_type: profile?.user_type || user?.data?.user_type || "farmer",
    experience_level: profile?.experience_level || "",
    country: profile?.country || user?.data?.country || "",
    locality: profile?.locality || "",
    language: profile?.preferred_language || "en",
  };
}

export function getFarmContext(farms, farmId) {
  const farm = farmId ? farms.find((f) => f.id === farmId) : farms[0];
  if (!farm) return null;
  return {
    name: farm.name,
    type: farm.farm_type,
    size: farm.size,
    unit: farm.land_unit,
    country: farm.country,
    region: farm.region || farm.admin_level_1,
    locality: farm.locality,
  };
}

export async function getFieldContext(farmId) {
  if (!farmId) return [];
  try {
    const res = await base44.entities.Field.filter({ farm_id: farmId }, "-created_date", 50);
    return (res || []).map((f) => ({ name: f.name, size: f.size, unit: f.unit, current_crop: f.current_crop, growth_stage: f.growth_stage }));
  } catch {
    return [];
  }
}

export async function getCropContext(farmId) {
  if (!farmId) return [];
  try {
    const res = await base44.entities.Crop.filter({ status: "active", farm_id: farmId }, "-created_date", 50);
    return (res || []).map((c) => ({
      name: c.crop_name, variety: c.variety, stage: c.growth_stage, area: c.area, unit: c.area_unit,
      planted: c.planting_date, expected_harvest: c.expected_harvest,
    }));
  } catch {
    return [];
  }
}

export async function getSeasonContext(farmId) {
  if (!farmId) return [];
  const seasons = await listSeasons(farmId);
  return seasons.filter((s) => s.status === "active" || s.status === "planned").map((s) => ({
    name: s.name, year: s.year, status: s.status, start: s.start_date, end: s.end_date,
  }));
}

export async function getCropCycleContext(farmId) {
  if (!farmId) return [];
  const cycles = await listCropCycles(farmId);
  return cycles.filter((c) => c.status !== "cancelled" && c.status !== "completed").map((c) => ({
    crop: c.crop_name, variety: c.variety, status: c.status, planted: c.planting_date,
    expected_harvest: c.expected_harvest_date, area: c.area, unit: c.area_unit,
  }));
}

export async function getActivityContext(farmId) {
  if (!farmId) return [];
  const activities = await listActivities(farmId);
  return activities.slice(0, 10).map((a) => ({
    type: a.activity_type, title: a.title, status: a.status, date: a.date,
  }));
}

// Derive a simple crop stage label from a crop cycle status for the prompt.
export function getCropStage(cycle) {
  if (!cycle) return "unknown";
  const map = {
    planned: "planning", planted: "just planted", growing: "vegetative growth",
    flowering: "flowering", fruiting: "fruiting", ready_for_harvest: "ready for harvest",
    harvested: "harvested", completed: "completed", cancelled: "cancelled",
  };
  return map[cycle.status] || cycle.status || "unknown";
}

// --- Prompt builder ----------------------------------------------------------
export function buildAgriculturePrompt({ farmer, farm, fields, crops, seasons, cycles, activities, category, question }) {
  const known = (label, value) =>
    `\n- ${label}: ${value === null || value === undefined || value === "" ? "[not recorded]" : value}`;

  const block = (title, items) =>
    items && items.length
      ? `\n\n${title}:\n${items.map((it) => Object.entries(it).map(([k, v]) => `${k}: ${v ?? "[not recorded]"}`).join(" · ")).join("\n")}`
      : `\n\n${title}: [none recorded]`;

  return `You are BYV AgriAI, an agricultural advisory assistant for a real farmer.
Provide practical, safe guidance based ONLY on the context below. Structure your answer with these four sections clearly labelled:

KNOWN DATA — facts drawn from the farm records below.
RECOMMENDATION — actionable next steps appropriate to the crop stage and season.
UNCERTAINTY — assumptions you are making because data is thin or missing.
MISSING INFORMATION — specific data the farmer should record to improve guidance.

SAFETY RULES:
- Never give pesticide/chemical application rates or diagnoses without noting that the farmer must confirm with a local agronomist/veterinarian and follow product labels.
- Never claim a disease diagnosis from insufficient evidence.
- Keep advice concise and concrete.

Farmer:${known("Name", farmer?.user_name)}${known("Type", farmer?.user_type)}${known("Experience", farmer?.experience_level)}${known("Country", farmer?.country)}${known("Locality", farmer?.locality)}${known("Language", farmer?.language)}
Farm:${farm ? `${known("Name", farm.name)}${known("Type", farm.type)}${known("Size", farm.size ? `${farm.size} ${farm.unit}` : "")}${known("Region", farm.region)}${known("Locality", farm.locality)}` : "\nFarm: [no farm profile yet]"}${block("Fields", fields)}${block("Active crops", crops)}${block("Seasons", seasons)}${block("Crop cycles", cycles)}${block("Recent activities", activities)}

Guidance category: ${category || "general"}
Farmer question: ${question || "What should I focus on now given my farm's current state?"}

Answer in the farmer's preferred language when possible.`;
}

// --- LLM request -------------------------------------------------------------
export async function requestAgricultureGuidance({ user, profile, farmId, category, question }) {
  const farms = await base44.entities.Farm.list("-created_date", 50).catch(() => []);
  const [fields, crops, seasons, cycles, activities] = await Promise.all([
    getFieldContext(farmId), getCropContext(farmId), getSeasonContext(farmId),
    getCropCycleContext(farmId), getActivityContext(farmId),
  ]);
  const farmer = getFarmerContext(user, profile);
  const farm = getFarmContext(farms, farmId);
  const prompt = buildAgriculturePrompt({ farmer, farm, fields, crops, seasons, cycles, activities, category, question });

  const result = await base44.integrations.Core.InvokeLLM({
    prompt,
    add_context_from_internet: false,
    response_json_schema: {
      type: "object",
      properties: {
        known_data: { type: "string" },
        recommendation: { type: "string" },
        uncertainty: { type: "string" },
        missing_information: { type: "string" },
        suggested_task: { type: "object", properties: { title: { type: "string" }, due_date: { type: "string" }, module: { type: "string" } } },
      },
    },
  });
  return { ...result, _context: { farmer, farm, fields, crops, seasons, cycles, activities } };
}

// --- React hook (convenience for the AI Farmer page) -------------------------
export function useAgricultureAI() {
  const { user } = useAuth();
  const { farms } = useFarms();
  const orgId = getActiveOrgId(user);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const ask = useCallback(async ({ profile, farmId, category, question }) => {
    setLoading(true); setError("");
    try {
      const res = await requestAgricultureGuidance({ user, profile, farmId, category, question });
      setResult(res);
    } catch (e) {
      setError(e?.message || "Could not generate guidance. Try again later.");
    } finally {
      setLoading(false);
    }
  }, [user, orgId, farms]);

  return { ask, loading, result, error, farms };
}

// ============================================================================
// Knowledge-grounded AI (Phase 3.3)
// ----------------------------------------------------------------------------
// AI Farmer can use published AgricultureKnowledge and published Book chapters
// as evidence sources where permitted. The augmented prompt adds a SOURCES
// block and tightens the safety rules so the model cites what it draws on and
// never claims certainty when evidence is thin. No fabricated sources.
// ============================================================================

import { listPublishedKnowledge } from "@/lib/knowledgeService";
import { listChapters } from "@/lib/bookService";

// Pull a small, relevant set of published knowledge records to ground the AI.
// Relevance is a simple category/crop/keyword match — no invented context.
export async function getKnowledgeContext({ category, crop, query, limit = 5 } = {}) {
  try {
    const items = await listPublishedKnowledge({ category, limit: 50 });
    const q = (query || "").toLowerCase();
    const c = (crop || "").toLowerCase();
    return items
      .map((k) => ({
        title: k.title,
        category: k.category,
        crop: k.crop || "",
        summary: k.summary || k.description || "",
        source: k.source || "[unspecified]",
      }))
      .filter((k) => {
        if (!q && !c) return true;
        const hay = `${k.title} ${k.crop} ${k.summary}`.toLowerCase();
        return (c && hay.includes(c)) || (q && hay.includes(q.split(" ")[0]));
      })
      .slice(0, limit);
  } catch {
    return [];
  }
}

// Pull published chapter summaries from a book, for grounding. Only published
// books are reachable; the caller picks the book id.
export async function getBookChapterContext(bookId, { limit = 5 } = {}) {
  if (!bookId) return [];
  try {
    const chapters = await listChapters(bookId, { onlyPublished: true });
    return chapters.slice(0, limit).map((ch) => ({
      title: ch.title,
      summary: ch.summary || "",
    }));
  } catch {
    return [];
  }
}

export function buildKnowledgePrompt({
  farmer, farm, fields, crops, seasons, cycles, activities, knowledge, category, question,
}) {
  const base = buildAgriculturePrompt({ farmer, farm, fields, crops, seasons, cycles, activities, category, question });
  const sources = (knowledge || [])
    .map((k, i) => `\n[${i + 1}] ${k.title}${k.crop ? ` (crop: ${k.crop})` : ""}${k.category ? ` — ${k.category}` : ""}\n    ${k.summary || "(no summary)"}\n    Source: ${k.source}`)
    .join("");
  const sourcesBlock = knowledge && knowledge.length
    ? `\n\nPUBLISHED KNOWLEDGE SOURCES (verified, cite by number when used):${sources}\n`
    : `\n\nPUBLISHED KNOWLEDGE SOURCES: [none matched — rely on general agronomy only]\n`;

  return base.replace(
    "Answer in the farmer's preferred language when possible.",
    `When you draw on the PUBLISHED KNOWLEDGE SOURCES below, cite the source number and mark that as SOURCE / VERIFIED KNOWLEDGE. If the sources do not cover the question, say so under UNCERTAINTY. Never fabricate sources, doses, diagnoses or prices.${sourcesBlock}\nAnswer in the farmer's preferred language when possible.`
  );
}

// Full request with knowledge grounding. Optional bookId adds chapter context.
export async function requestAgricultureGuidanceWithKnowledge({
  user, profile, farmId, category, question, bookId,
}) {
  const farms = await base44.entities.Farm.list("-created_date", 50).catch(() => []);
  const [fields, crops, seasons, cycles, activities, knowledge, bookChapters] = await Promise.all([
    getFieldContext(farmId), getCropContext(farmId), getSeasonContext(farmId),
    getCropCycleContext(farmId), getActivityContext(farmId),
    getKnowledgeContext({ category, crop: (crops[0] || {}).name, query: question }),
    getBookChapterContext(bookId),
  ]);
  const farmer = getFarmerContext(user, profile);
  const farm = getFarmContext(farms, farmId);
  const grounded = [...knowledge, ...bookChapters.map((c) => ({ title: c.title, summary: c.summary, source: "Book chapter", category: "", crop: "" }))];
  const prompt = buildKnowledgePrompt({ farmer, farm, fields, crops, seasons, cycles, activities, knowledge: grounded, category, question });

  const result = await base44.integrations.Core.InvokeLLM({
    prompt,
    add_context_from_internet: false,
    response_json_schema: {
      type: "object",
      properties: {
        verified_knowledge: { type: "string", description: "Facts drawn from the PUBLISHED KNOWLEDGE SOURCES, cited by number" },
        known_data: { type: "string", description: "Facts drawn from the farm records" },
        recommendation: { type: "string", description: "Next action" },
        uncertainty: { type: "string" },
        missing_information: { type: "string" },
        next_action: { type: "string" },
        suggested_task: { type: "object", properties: { title: { type: "string" }, due_date: { type: "string" }, module: { type: "string" } } },
      },
    },
  });
  return { ...result, _context: { farmer, farm, fields, crops, seasons, cycles, activities, knowledge: grounded } };
}