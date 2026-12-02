import React from "react";
import { Languages } from "lucide-react";
import { useI18n, SUPPORTED_LANGUAGES } from "@/i18n";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// Compact language switcher for the top bar. Persists the choice to the user
// profile (via the i18n provider) and to localStorage for pre-login sessions.
export default function LanguageSwitcher({ className }) {
  const { lang, setLang } = useI18n();
  const current = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "flex items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground",
            className
          )}
          aria-label="Change language"
        >
          <Languages className="h-4 w-4" />
          <span className="hidden uppercase sm:inline">{current?.code || lang}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {SUPPORTED_LANGUAGES.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onClick={() => setLang(l.code)}
            className={cn(lang === l.code && "font-semibold text-primary")}
          >
            {l.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}