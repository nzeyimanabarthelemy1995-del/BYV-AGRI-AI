import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

// Free-form tag input. Tags are stored as a string[] on the entity.
export default function KnowledgeTagSelector({ value = [], onValueChange, placeholder = "Add a tag and press Enter" }) {
  const [draft, setDraft] = useState("");
  const tags = Array.isArray(value) ? value : [];

  const add = () => {
    const t = draft.trim();
    if (!t) return;
    if (tags.includes(t)) { setDraft(""); return; }
    onValueChange([...tags, t]);
    setDraft("");
  };
  const remove = (t) => onValueChange(tags.filter((x) => x !== t));

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder={placeholder}
        />
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <Badge key={t} variant="secondary" className="gap-1 pr-1.5">
              {t}
              <button type="button" onClick={() => remove(t)} className="rounded-full hover:bg-background/50" aria-label={`Remove ${t}`}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}