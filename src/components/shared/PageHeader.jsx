import React from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function SearchFilterBar({ search, onSearch, searchPlaceholder = "Search…", children }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex w-full items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 sm:max-w-xs">
        <Search className="h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-6 border-0 bg-transparent px-0 py-0 text-sm focus-visible:ring-0"
        />
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}