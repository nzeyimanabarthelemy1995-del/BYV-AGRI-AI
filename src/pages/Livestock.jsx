import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { withOrg } from "@/lib/org";
import { useFarms, farmName } from "@/hooks/useFarms";
import { SPECIES_OPTIONS, HEALTH_STATUS, speciesLabel, labelOf } from "@/lib/constants";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import LivestockForm from "@/components/livestock/LivestockForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PawPrint, Plus, ChevronRight, Loader2, Users, Circle } from "lucide-react";

const healthDot = { healthy: "bg-primary", observation: "bg-warning", treatment: "bg-warning", critical: "bg-destructive" };

export default function Livestock() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { farms } = useFarms();
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [species, setSpecies] = useState("all");
  const [health, setHealth] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await base44.entities.Livestock.list("-created_date", 200);
      setAnimals(res || []);
    } catch (err) {
      setError(err?.message || "Could not load livestock.");
      setAnimals([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return animals.filter((a) => {
      if (species !== "all" && a.species !== species) return false;
      if (health !== "all" && a.health_status !== health) return false;
      if (!q) return true;
      return [a.animal_id, a.group_name, a.breed, a.species_label, a.notes].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
  }, [animals, search, species, health]);

  const totalCount = filtered.reduce((s, a) => s + (a.count || 1), 0);

  const handleCreate = async (data) => {
    await base44.entities.Livestock.create(withOrg(user, data));
    setCreateOpen(false);
    await load();
  };
  const handleDelete = async () => {
    await base44.entities.Livestock.delete(toDelete.id);
    setToDelete(null);
    await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <PageHeader title="Livestock" subtitle="Individual animals, herds and flocks across your farms.">
        <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Record livestock</Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniStat label="Records" value={filtered.length} />
        <MiniStat label="Total animals" value={totalCount} />
        <MiniStat label="In treatment" value={animals.filter((a) => a.health_status === "treatment").length} />
        <MiniStat label="Critical" value={animals.filter((a) => a.health_status === "critical").length} />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : animals.length === 0 ? (
        <EmptyState icon={PawPrint} title="No livestock recorded" description="Record an individual animal or a group (herd, flock) to start tracking health, feed and production." action={<Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Record livestock</Button>} />
      ) : (
        <>
          <SearchFilterBar search={search} onSearch={setSearch} searchPlaceholder="Search animals & groups…">
            <FilterSelect value={species} onChange={setSpecies} options={SPECIES_OPTIONS} label="Species" />
            <FilterSelect value={health} onChange={setHealth} options={HEALTH_STATUS} label="Health" />
          </SearchFilterBar>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((a) => (
              <button key={a.id} onClick={() => navigate(`/livestock/${a.id}`)}
                className="rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/30">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      {a.is_group ? <Users className="h-4 w-4" /> : <PawPrint className="h-4 w-4" />}
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">{a.is_group ? (a.group_name || "Group") : (a.animal_id || speciesLabel(a.species))}</p>
                      <p className="text-[11px] text-muted-foreground">{speciesLabel(a.species)}{a.breed ? ` · ${a.breed}` : ""}</p>
                    </div>
                  </div>
                  <span className={`h-2 w-2 rounded-full ${healthDot[a.health_status] || "bg-muted-foreground"}`} />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{farmName(farms, a.farm_id)}</span>
                  {a.is_group && <Badge variant="secondary">{a.count} animals</Badge>}
                </div>
              </button>
            ))}
          </div>
          {filtered.length === 0 && <p className="py-8 text-center text-xs text-muted-foreground">No livestock match your filters.</p>}
        </>
      )}

      <LivestockForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} farms={farms} />
      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Delete livestock record" description="This permanently removes the livestock record." confirmLabel="Delete" destructive onConfirm={handleDelete} />
    </div>
  );
}

function MiniStat({ label, value }) {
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