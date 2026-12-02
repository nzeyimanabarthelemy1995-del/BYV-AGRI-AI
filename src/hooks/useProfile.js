import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/lib/AuthContext";
import {
  getMyProfile, ensureMyProfile, updateProfile, mirrorProfileToUser,
} from "@/lib/profile";

// Shared profile hook. Loads the current user's UserProfile once and exposes
// helpers to reload / patch it and mirror lightweight fields to the auth user.
// Components consuming this stay in sync because each mutation updates local
// state and optionally refreshes the auth user via checkUserAuth.
export function useProfile() {
  const { user, checkUserAuth } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const p = await getMyProfile();
      setProfile(p);
    } catch (e) {
      setError(e?.message || "Could not load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) { setProfile(null); setLoading(false); return; }
    reload();
  }, [user?.id, reload]);

  // Patch the profile record (and optionally mirror fields to the auth user).
  const save = useCallback(async (patch, { mirror, refreshAuth = false } = {}) => {
    if (!profile?.id) throw new Error("No profile loaded.");
    const updated = await updateProfile(profile.id, patch);
    setProfile(updated);
    if (mirror) {
      await mirrorProfileToUser(mirror);
      if (refreshAuth) await checkUserAuth?.();
    }
    return updated;
  }, [profile?.id, checkUserAuth]);

  // Ensure a pending profile exists (for onboarding start).
  const ensure = useCallback(async (seed) => {
    const p = await ensureMyProfile(seed);
    setProfile(p);
    return p;
  }, []);

  return { profile, loading, error, reload, save, ensure, setProfile };
}