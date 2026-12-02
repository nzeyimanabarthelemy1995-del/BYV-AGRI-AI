import React from "react";
import { Outlet } from "react-router-dom";
import OrgGate from "@/components/shared/OrgGate";

// Layout route: shows the org-setup prompt until the user has an active org,
// then renders the nested operational module via <Outlet />.
export default function OrgGuard() {
  return <OrgGate><Outlet /></OrgGate>;
}