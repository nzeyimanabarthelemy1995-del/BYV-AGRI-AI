import React from "react";
import { Outlet, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { needsOnboarding } from "@/lib/profile";
import { Loader2 } from "lucide-react";

// Layout route gate. Authenticated users with an INCOMPLETE onboarding profile
// are redirected to /onboarding — except platform admins (who never need
// onboarding) and legacy users with NO profile yet (legacy-safe: they get an
// optional completion prompt on the dashboard instead of a hard lock-out).
export default function OnboardingGuard() {
  const { user } = useAuth();
  const { profile, loading } = useProfile();
  const location = useLocation();

  if (loading || !user) {
    return (
      <div className="flex h-full items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (needsOnboarding(user, profile)) {
    return <Navigate to="/onboarding" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}