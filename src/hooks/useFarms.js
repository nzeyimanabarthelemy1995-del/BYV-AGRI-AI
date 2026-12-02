import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { hasActiveOrg } from "@/lib/org";

// Loads the active organization's farms (RLS already scopes to the org).
export function useFarms() {
  const { user } = useAuth();
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const orgId = user?.data?.organization_id;

  useEffect(() => {
    if (!hasActiveOrg(user)) { setFarms([]); setLoading(false); return; }
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await base44.entities.Farm.list("-created_date", 100);
        if (active) setFarms(res || []);
      } catch {
        if (active) setFarms([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [orgId]);

  return { farms, loading };
}

export const farmName = (farms, id) => farms.find((f) => f.id === id)?.name || "—";