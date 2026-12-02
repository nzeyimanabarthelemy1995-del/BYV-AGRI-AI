import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { withOrg } from "@/lib/org";
import { useFarms, farmName } from "@/hooks/useFarms";
import { HEALTH_STATUS, labelOf, speciesLabel } from "@/lib/constants";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import HealthForm from "@/components/health/HealthForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HeartPulse, Plus, Loader2 } from "lucide-react";

const healthColor = { healthy: "secondary", observation: "outline", treatment: "warning", critical: "destructive" };

export default function Health() {
  const { user } = useAuth();
  const { farms } = useFarms();
  const [records, setRecords] = useState([]);
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [r, a] = await Promise.all([
        base44.entities.HealthRecord.list("-observation_date", 200),
        base44.entities.Livestock.list("-created_date", 200).catch(() => []),
      ]);
      setRecords(r || []);
      setAnimals(a || []);
    } catch (err) {
      setError(err?.message || "Could not load health records.");
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const animalName = (id) => {
    const a = animals.find((x) => x.id === id);
    return a ? (a.is_group ? (a.group_name || "Group") : (a.animal_id || speciesLabel(a.species))) : "—";
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (status !== "all" && r.health_status !== status) return false;
      if (!q) return true;
      return [r.symptoms, r.observations, r.treatment_notes, animalName(r.livestock_id)].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [records, search, status, animals]);

  const handleCreate = async (data) => {
    await base44.entities.HealthRecord.create(withOrg(user, { ...data, created_by_name: user?.full_name || user?.email || "" }));
    setCreateOpen(false);
    await load();
  };
  const handleDelete = async () => {
    await base44.entities.HealthRecord.delete(toDelete.id);
    setToDelete(null);
    await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <PageHeader title="Health" subtitle="Observation-based records for livestock wellbeing. No diagnosis, no prescriptions.">
        <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Record observation</Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniStat label="Records" value={records.length} />
        <MiniStat label="Observation" value={records.filter((r) => r.health_status === "observation").length} />
        <MiniStat label="In treatment" value={records.filter((r) => r.health_status === "treatment").length} />
        <MiniStat label="Critical" value={records.filter((r) => r.health_status === "critical").length} />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : records.length === 0 ? (
        <EmptyState icon={HeartPulse} title="No health records" description="Record observations to build a traceable health history per animal and group." action={<Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Record observation</Button>} />
      ) : (
        <>
          <SearchFilterBar search={search} onSearch={setSearch} searchPlaceholder="Search observations…">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring" aria-label="Status">
              <option value="all">All status</option>
              {HEALTH_STATUS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </SearchFilterBar>

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Animal / group</th>
                    <th className="px-4 py-3 font-semibold">Farm</th>
                    <th className="px-4 py-3 font-semibold">Symptoms</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((r) => (
                    <tr key={r.id} className="hover:bg-accent/30">
                      <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground">{r.observation_date}</td>
                      <td className="px-4 py-3 font-medium text-foreground">{animalName(r.livestock_id)}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{farmName(farms, r.farm_id)}</td>
                      <td className="px-4 py-3 text-xs text-foreground max-w-[18rem] truncate">{r.symptoms || r.observations || "—"}</td>
                      <td className="px-4 py-3"><Badge variant={healthColor[r.health_status] || "secondary"} className="capitalize">{labelOf(HEALTH_STATUS, r.health_status)}</Badge></td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setToDelete(r)}>Delete</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filtered.length === 0 && <p className="py-8 text-center text-xs text-muted-foreground">No records match your filters.</p>}
          </div>
        </>
      )}

      <HealthForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} farms={farms} animals={animals} />
      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Delete health record" description="This permanently removes the observation record." confirmLabel="Delete" destructive onConfirm={handleDelete} />
    </div>
  );
}

function MiniStat({ label, value }) {
  return (<div className="rounded-xl border border-border bg-card p-4"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1 text-xl font-bold tabular-nums text-foreground">{value}</p></div>);
}