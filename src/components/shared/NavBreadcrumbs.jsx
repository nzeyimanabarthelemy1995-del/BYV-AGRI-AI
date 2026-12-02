import React from "react";
import { useLocation } from "react-router-dom";
import { getBreadcrumbsForPath } from "@/lib/navigation";
import Breadcrumbs from "@/components/shared/Breadcrumbs";

// Auto-derived breadcrumb trail from the centralized navigation labels.
// Drop into any page to show: Dashboard → [Group] → [Item] for the current path.
export default function NavBreadcrumbs({ className }) {
  const location = useLocation();
  const items = getBreadcrumbsForPath(location.pathname);
  return <Breadcrumbs items={items} className={className} />;
}