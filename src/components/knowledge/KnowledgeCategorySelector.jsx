import React from "react";
import FormSelect from "@/components/shared/FormSelect";
import { KNOWLEDGE_CATEGORIES } from "@/lib/knowledgeCategories";

// Extensible category dropdown. Add categories in knowledgeCategories.js.
export default function KnowledgeCategorySelector({ value, onValueChange, allowAll = false }) {
  const options = allowAll
    ? [{ value: "all", label: "All categories" }, ...KNOWLEDGE_CATEGORIES]
    : KNOWLEDGE_CATEGORIES;
  return <FormSelect value={value} onValueChange={onValueChange} options={options} />;
}