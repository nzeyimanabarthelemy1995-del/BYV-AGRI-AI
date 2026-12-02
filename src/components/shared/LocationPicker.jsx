import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { COUNTRY_CONFIG, findCountryByCode } from "@/lib/countries";
import { useT } from "@/i18n";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

// Hierarchical administrative location picker.
//
// value shape: { country_code, admin_level_1..5, locality, gps_lat, gps_lng, location_id }
// onChange receives the full updated value object.
//
// Country + level labels are read from the Country record's admin_levels config
// (falling back to the static COUNTRY_CONFIG), so the UI never hard-codes
// "Province" / "District" terminology and supports per-country depth.
//
// Children for level N>1 are loaded by parent_id from AdministrativeUnit.
// GPS is optional and never mandatory. Exact coordinates are treated as private
// data and only ever leave via onChange — never exposed publicly by this picker.
export default function LocationPicker({ value = {}, onChange, withGps = true, disabled = false }) {
  const t = useT();
  const [countries, setCountries] = useState([]);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [unitsByLevel, setUnitsByLevel] = useState({}); // { 1: [...], 2: [...] }
  const [loadingLevel, setLoadingLevel] = useState(null);
  const [error, setError] = useState("");

  const countryCode = value.country_code || "";
  const countryConfig = useMemo(() => {
    const db = countries.find((c) => c.code === countryCode);
    if (db?.admin_levels?.length) return db;
    return findCountryByCode(countryCode) || null;
  }, [countries, countryCode]);

  const levels = countryConfig?.admin_levels || [];

  // Load countries (DB first, static fallback).
  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingCountries(true);
      let list = [];
      try {
        list = await base44.entities.Country.list("name", 50);
        if (!list || !list.length) list = COUNTRY_CONFIG;
      } catch {
        list = COUNTRY_CONFIG;
      }
      if (active) { setCountries(list); setLoadingCountries(false); }
    })();
    return () => { active = false; };
  }, []);

  // When the country changes, load level-1 units for that country.
  useEffect(() => {
    if (!countryCode) { setUnitsByLevel({}); return; }
    let active = true;
    (async () => {
      setLoadingLevel(1);
      try {
        const res = await base44.entities.AdministrativeUnit.filter(
          { country_code: countryCode, level: 1 },
          "name",
          200
        );
        if (active) setUnitsByLevel({ 1: res || [] });
      } catch {
        if (active) setUnitsByLevel({ 1: [] });
      } finally {
        if (active) setLoadingLevel(null);
      }
    })();
    return () => { active = false; };
  }, [countryCode]);

  // Load children (level N) for the selected parent unit id.
  const loadChildren = async (level, parentId) => {
    if (!parentId) return;
    setLoadingLevel(level);
    try {
      const res = await base44.entities.AdministrativeUnit.filter(
        { parent_id: parentId },
        "name",
        200
      );
      setUnitsByLevel((prev) => ({ ...prev, [level]: res || [] }));
    } catch {
      setUnitsByLevel((prev) => ({ ...prev, [level]: [] }));
      setError("Could not load subdivisions.");
    } finally {
      setLoadingLevel(null);
    }
  };

  // Resolve the selected unit object for a level from the current units list
  // (to obtain its id for cascading + its name for the stored value).
  const selectedUnit = (level) =>
    (unitsByLevel[level] || []).find((u) => u.name === value[`admin_level_${level}`]);

  const setCountry = (code) => {
    onChange({ country_code: code, admin_level_1: "", admin_level_2: "", admin_level_3: "", admin_level_4: "", admin_level_5: "", locality: "", location_id: "" });
    setUnitsByLevel({});
  };

  const setLevel = (level, unitName) => {
    const unit = (unitsByLevel[level] || []).find((u) => u.name === unitName);
    const next = { ...value };
    next[`admin_level_${level}`] = unitName;
    // Clear all deeper levels.
    for (let l = level + 1; l <= 5; l++) next[`admin_level_${l}`] = "";
    if (level === 1) next.location_id = unit?.id || "";
    onChange(next);
    if (unit?.id) {
      loadChildren(level + 1, unit.id);
    } else {
      setUnitsByLevel((prev) => ({ ...prev, [level + 1]: [] }));
    }
  };

  const setLocality = (locality) => onChange({ ...value, locality });
  const setGps = (field, v) => onChange({ ...value, [field]: v === "" ? undefined : Number(v) });

  return (
    <div className="space-y-4">
      {/* Country */}
      <div className="space-y-1.5">
        <Label>{t("location.country")}{disabled ? "" : ""}</Label>
        {loadingCountries ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}</div>
        ) : (
          <Select value={countryCode} onValueChange={setCountry} disabled={disabled}>
            <SelectTrigger><SelectValue placeholder={t("location.select_country")} /></SelectTrigger>
            <SelectContent className="bg-popover">
              {countries.map((c) => (
                <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Administrative levels — depth and labels from country config */}
      {countryCode && levels.map((lvl) => {
        const lvlNum = lvl.level;
        const options = unitsByLevel[lvlNum] || [];
        const showLocality = lvlNum === levels.length; // free text on the deepest level
        return (
          <div key={lvlNum}>
            <div className="space-y-1.5">
              <Label>{t("location.select_level", { label: lvl.label })}</Label>
              <Select
                value={value[`admin_level_${lvlNum}`] || ""}
                onValueChange={(v) => setLevel(lvlNum, v)}
                disabled={disabled || loadingLevel === lvlNum}
              >
                <SelectTrigger><SelectValue placeholder={t("common.select_placeholder")} /></SelectTrigger>
                <SelectContent className="bg-popover">
                  {options.map((u) => (
                    <SelectItem key={u.id} value={u.name}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {loadingLevel === lvlNum && (
                <p className="flex items-center gap-1 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" /> {t("location.loading_units")}</p>
              )}
              {!loadingLevel && options.length === 0 && (
                <p className="text-xs text-muted-foreground">{t("location.no_units")}</p>
              )}
            </div>
            {/* Locality free-text only after the deepest configured level is selected (or no units) */}
            {showLocality && (
              <div className="mt-3 space-y-1.5">
                <Label>{t("location.locality")}</Label>
                <Input value={value.locality || ""} onChange={(e) => setLocality(e.target.value)} disabled={disabled} placeholder={t("location.locality")} />
              </div>
            )}
          </div>
        );
      })}

      {/* Fallback locality when country has no configured admin_levels */}
      {countryCode && levels.length === 0 && (
        <div className="space-y-1.5">
          <Label>{t("location.locality")}</Label>
          <Input value={value.locality || ""} onChange={(e) => setLocality(e.target.value)} disabled={disabled} placeholder={t("location.locality")} />
        </div>
      )}

      {/* Optional GPS — never mandatory */}
      {withGps && countryCode && (
        <div className="space-y-1.5">
          <Label className="text-muted-foreground">{t("location.gps")}</Label>
          <div className="grid grid-cols-2 gap-3">
            <Input type="number" step="any" value={value.gps_lat ?? ""} onChange={(e) => setGps("gps_lat", e.target.value)} disabled={disabled} placeholder={t("location.gps_lat")} />
            <Input type="number" step="any" value={value.gps_lng ?? ""} onChange={(e) => setGps("gps_lng", e.target.value)} disabled={disabled} placeholder={t("location.gps_lng")} />
          </div>
        </div>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}