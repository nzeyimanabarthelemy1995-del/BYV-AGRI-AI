import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from "react";
import { useAuth } from "@/lib/AuthContext";
import en from "@/i18n/en";
import fr from "@/i18n/fr";
import sw from "@/i18n/sw";
import rn from "@/i18n/rn";

// Internationalization foundation.
// Language resolution order: user.data.language (persisted) → localStorage → "en".
// Changes call base44.auth.updateMe so the choice persists across devices and is
// associated with the user profile; also mirrored to localStorage for pre-login.

export const DICTIONARIES = { en, fr, sw, rn };
export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "sw", label: "Kiswahili" },
  { code: "rn", label: "Kirundi" },
];

const LS_KEY = "byv_lang";
const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const { user } = useAuth();
  const [lang, setLangState] = useState(() => localStorage.getItem(LS_KEY) || "en");

  // Sync from user profile once it loads.
  useEffect(() => {
    const pref = user?.data?.language;
    if (pref && pref !== lang) {
      localStorage.setItem(LS_KEY, pref);
      setLangState(pref);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.data?.language]);

  const setLang = useCallback(async (code) => {
    localStorage.setItem(LS_KEY, code);
    setLangState(code);
    try {
      const { base44 } = await import("@/api/base44Client");
      await base44.auth.updateMe({ language: code });
    } catch {
      // Non-blocking: localStorage keeps the preference for this session.
    }
  }, []);

  const t = useCallback(
    (key, vars) => {
      const dict = DICTIONARIES[lang] || en;
      let str = dict[key] ?? en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        }
      }
      return str;
    },
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export const useT = () => {
  const { t } = useI18n();
  return t;
};