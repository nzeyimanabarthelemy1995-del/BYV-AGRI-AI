import { base44 } from "@/api/base44Client";

// UserProfile helpers. The full agricultural profile lives in the UserProfile
// entity (owner-scoped via RLS). A few lightweight fields (language, user_type,
// country_code) are mirrored onto the auth user's data via base44.auth.updateMe
// so existing navigation / persona / i18n helpers (which read user.data.*) keep
// working without a parallel resolution system.

// Fetch the current user's profile record (or null).
export async function getMyProfile() {
  try {
    const me = await base44.auth.me();
    const res = await base44.entities.UserProfile.filter(
      { user_id: me.id },
      "-created_date",
      5
    );
    return (res && res[0]) || null;
  } catch {
    return null;
  }
}

// Fetch another user's profile by id (admin). Best-effort.
export async function getProfileByUserId(userId) {
  try {
    const res = await base44.entities.UserProfile.filter({ user_id: userId }, "-created_date", 5);
    return (res && res[0]) || null;
  } catch {
    return null;
  }
}

// Create a fresh profile row for the current user (pending onboarding).
export async function createMyProfile(seed = {}) {
  const me = await base44.auth.me();
  const profile = await base44.entities.UserProfile.create({
    user_id: me.id,
    full_name: me.full_name || "",
    email: me.email || "",
    onboarding_status: "pending",
    onboarding_step: 0,
    ...seed,
  });
  return profile;
}

// Get the current user's profile, creating a pending one if none exists.
export async function ensureMyProfile(seed = {}) {
  const existing = await getMyProfile();
  if (existing) return existing;
  return createMyProfile(seed);
}

// Patch the profile record and return the updated record.
export async function updateProfile(profileId, patch) {
  return base44.entities.UserProfile.update(profileId, patch);
}

// Mirror lightweight persona / locale fields onto the auth user record so the
// existing navigation, persona resolver and i18n provider react immediately.
// Only fields present in `data` are written; unknown keys are ignored.
export async function mirrorProfileToUser(data) {
  if (!data) return;
  try {
    await base44.auth.updateMe(data);
  } catch {
    // Non-blocking — the profile record is the source of truth.
  }
}

// Does this user still need to complete onboarding? Platform admins never do.
// A user with NO profile yet is treated as legacy-safe (not blocked) — they get
// an optional completion prompt instead of a hard redirect.
export function needsOnboarding(user, profile) {
  if (!user) return false;
  if (user.role === "admin") return false;
  if (!profile) return false; // legacy-safe: no profile → optional prompt
  return profile.onboarding_status !== "complete";
}

// Where to send the user after onboarding completes, based on persona.
export function postOnboardingPath(user, profile) {
  const ut = profile?.user_type || user?.data?.user_type;
  if (ut === "student" || ut === "trainer") return "/academy";
  if (ut === "executive") return "/executive";
  return "/";
}