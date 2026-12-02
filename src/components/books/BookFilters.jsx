import React from "react";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import { KNOWLEDGE_CATEGORIES, LANGUAGES } from "@/lib/knowledgeCategories";

// Shared search + category + language filter bar for the books library.
export default function BookFilters({ search, onSearch, category, onCategory, language, onLanguage }) {
  return (
    <SearchFilterBar search={search} onSearch={onSearch} searchPlaceholder="Search books…">
      <select
        value={category}
        onChange={(e) => onCategory(e.target.value)}
        className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        aria-label="Category"
      >
        <option value="all">All categories</option>
        {KNOWLEDGE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
      </select>
      <select
        value={language}
        onChange={(e) => onLanguage(e.target.value)}
        className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        aria-label="Language"
      >
        <option value="all">All languages</option>
        {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
      </select>
    </SearchFilterBar>
  );
}