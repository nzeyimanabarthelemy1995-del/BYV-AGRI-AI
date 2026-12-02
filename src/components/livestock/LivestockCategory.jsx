import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useFarms, farmName } from "@/hooks/useFarms";
import { HEALTH_STATUS, speciesLabel } from "@/lib/constants";
import { findCategory } from "@/lib/livestockCategories";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import LivestockForm from "@/components/livestock/LivestockForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, ChevronRight, Loader2, Users, PawPrint } from "lucide-react";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "sold", label: "Sold" },
  { value: "deceased", label: "Deceased" },
];
const SEX_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "mixed", label: "Mixed" },
];
const healthDot = { healthy: "bg-primary", observation: "bg-warning", treatment: "bg-warning", critical: "bg-destructive" };

const ageFromBirth = (d) => {
  if (!d) return "—";
  const birth = new Date(d);
  const now = new Date();
  const months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (months <= 0) return "< 1 mo";
  if (months < 12) return `${months} mo`;
  return `${Math.floor(months / 12)}y ${months % 12}m`;
};

// Reusable livestock category view. Filters the existing Livestock entity by
// `species` server-side (RLS still enforces organization isolation on top).
export default function LivestockCategory({ species }) {
  const navigate = useNavigate();
  const { farms } = useFarms();
  const cat = findCategory(species);

  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sex, setSex] = useState("all");
  const [health, setHealth] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await base44.entities.Livestock.filter({ species }, "-created_date", 300);
      setAnimals(res || []);
    } catch (err) {
      setError(err?.message || `Could not load ${cat?.label || species}.`);
      setAnimals([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [species]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return animals.filter((a) => {
      if (status !== "all" && a.status !== status) return false;
      if (sex !== "all" && a.sex !== sex) return false;
      if (health !== "all" && a.health_status !== health) return false;
      if (!q) return true;
      return [a.animal_id, a.group_name, a.breed, a.location, a.notes].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
  }, [animals, search, status, sex, health]);

  const countOf = (a) => a.count || 1;
  const totalAnimals = filtered.reduce((s, a) => s + countOf(a), 0);
  const activeAnimals = filtered.filter((a) => a.status === "active").reduce((s, a) => s + countOf(a), 0);
  const healthyAnimals = filtered.filter((a) => a.health_status === "healthy").reduce((s, a) => s + countOf(a), 0);
  const inTreatment = filtered.filter((a) => a.health_status === "treatment").reduce((s, a) => s + countOf(a), 0);

  const handleCreate = async (data) => {
    await base44.entities.Livestock.create(data);
    setCreateOpen(false);
    await load();
  };

  const initialForCreate = { species, is_group: false, status: "active", health_status: "healthy", sex: "mixed" };

  if (!cat) {
    return <div className="mx-auto max-w-3xl p-6"><p className="text-sm text-destructive">Unknown livestock category.</p></div>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Livestock", to: "/livestock" }, { label: cat.label }]} />
      <PageHeader title={cat.label} subtitle={cat.description}>
        <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Add {cat.noun}</Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total animals" value={totalAnimals} />
        <Stat label="Active" value={activeAnimals} />
        <Stat label="Healthy" value={healthyAnimals} />
        <Stat label="Under treatment" value={inTreatment} />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : animals.length === 0 ? (
        <EmptyState
          icon={cat.icon}
          title={`No ${cat.label.toLowerCase()} found`}
          description={`There are currently no ${cat.label.toLowerCase()} records in this organization.`}
          action={<Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Add {cat.noun}</Button>}
        />
      ) : (
        <>
          <SearchFilterBar search={search} onSearch={setSearch} searchPlaceholder={`Search ${cat.label.toLowerCase()}…`}>
            <FilterSelect value={status} onChange={setStatus} options={STATUS_OPTIONS} label="Status" />
            <FilterSelect value={sex} onChange={setSex} options={SEX_OPTIONS} label="Gender" />
            <FilterSelect value={health} onChange={setHealth} options={HEALTH_STATUS} label="Health" />
          </SearchFilterBar>

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <table className="hidden w-full text-sm md:table">
              <thead className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Animal</th>
                  <th className="px-4 py-3">Breed</th>
                  <th className="px-4 py-3">Gender</th>
                  <th className="px-4 py-3">Age</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Health</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} className="cursor-pointer border-b border-border/60 transition-colors hover:bg-accent/30" onClick={() => navigate(`/livestock/${a.id}`)}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                          {a.is_group ? <Users className="h-4 w-4" /> : <PawPrint className="h-4 w-4" />}
                        </span>
                        <div>
                          <p className="font-medium text-foreground">{a.is_group ? (a.group_name || "Group") : (a.animal_id || speciesLabel(a.species))}</p>
                          <p className="text-[11px] text-muted-foreground">{farmName(farms, a.farm_id)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{a.breed || "—"}</td>
                    <td className="px-4 py-3 capitalize text-muted-foreground">{a.sex || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{ageFromBirth(a.birth_date)}</td>
                    <td className="px-4 py-3"><Badge variant="secondary" className="capitalize">{a.status}</Badge></td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <span className={`h-2 w-2 rounded-full ${healthDot[a.health_status] || "bg-muted-foreground"}`} />
                        <span className="capitalize">{a.health_status}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{a.location || "—"}</td>
                    <td className="px-4 py-3 text-right"><ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" /></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile card list */}
            <div className="divide-y divide-border md:hidden">
              {filtered.map((a) => (
                <button key={a.id} onClick={() => navigate(`/livestock/${a.id}`)} className="flex w-full items-center justify-between gap-2 p-4 text-left hover:bg-accent/30">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      {a.is_group ? <Users className="h-4 w-4" /> : <PawPrint className="h-4 w-4" />}
                    </span>
                    <div>
                      <p className="font-medium text-foreground">{a.is_group ? (a.group_name || "Group") : (a.animal_id || speciesLabel(a.species))}</p>
                      <p className="text-[11px] text-muted-foreground">{a.breed ? `${a.breed} · ` : ""}{farmName(farms, a.farm_id)}</p>
                    </div>
                  </div>
                  <span className={`h-2 w-2 rounded-full ${healthDot[a.health_status] || "bg-muted-foreground"}`} />
                </button>
              ))}
            </div>
          </div>
          {filtered.length === 0 && <p className="py-8 text-center text-xs text-muted-foreground">No {cat.label.toLowerCase()} match your filters.</p>}
        </>
      )}

      <LivestockForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} farms={farms} initial={initialForCreate} />
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{value}</p>
    </div>
  );
}
function FilterSelect({ value, onChange, options, label }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}
      className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring" aria-label={label}>
      <option value="all">All {label.toLowerCase()}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}