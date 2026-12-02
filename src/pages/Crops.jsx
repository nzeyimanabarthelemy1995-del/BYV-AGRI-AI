import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { withOrg } from "@/lib/org";
import { useFarms, farmName } from "@/hooks/useFarms";
import { GROWTH_STAGES, CROP_STATUS, labelOf } from "@/lib/constants";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import CropForm from "@/components/crops/CropForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sprout, Plus, ChevronRight, Loader2 } from "lucide-react";

export default function Crops() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { farms } = useFarms();
  const [crops, setCrops] = useState([]);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("all");
  const [status, setStatus] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [c, f] = await Promise.all([
        base44.entities.Crop.list("-created_date", 200),
        base44.entities.Field.list("-created_date", 200).catch(() => []),
      ]);
      setCrops(c || []);
      setFields(f || []);
    } catch (err) {
      setError(err?.message || "Could not load crops.");
      setCrops([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return crops.filter((c) => {
      if (stage !== "all" && c.growth_stage !== stage) return false;
      if (status !== "all" && c.status !== status) return false;
      if (!q) return true;
      return [c.crop_name, c.variety, c.notes].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
  }, [crops, search, stage, status]);

  const handleCreate = async (data) => {
    await base44.entities.Crop.create(withOrg(user, data));
    setCreateOpen(false);
    await load();
  };

  const handleDelete = async () => {
    await base44.entities.Crop.delete(toDelete.id);
    setToDelete(null);
    await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <PageHeader title="Crops" subtitle="Plan, plant, monitor and harvest your crop cycles.">
        <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Record crop</Button>
      </PageHeader>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : crops.length === 0 ? (
        <EmptyState icon={Sprout} title="No crops recorded" description="Record your first crop cycle to start monitoring growth, irrigation and yield." action={<Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Record crop</Button>} />
      ) : (
        <>
          <SearchFilterBar search={search} onSearch={setSearch} searchPlaceholder="Search crops…">
            <FilterSelect value={stage} onChange={setStage} options={GROWTH_STAGES} label="Stage" />
            <FilterSelect value={status} onChange={setStatus} options={CROP_STATUS} label="Status" />
          </SearchFilterBar>

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">Crop</th>
                    <th className="px-4 py-3 font-semibold">Farm</th>
                    <th className="px-4 py-3 font-semibold">Stage</th>
                    <th className="px-4 py-3 font-semibold">Area</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((c) => (
                    <tr key={c.id} className="cursor-pointer hover:bg-accent/40" onClick={() => navigate(`/crops/${c.id}`)}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{c.crop_name}</p>
                        {c.variety && <p className="text-[11px] text-muted-foreground">{c.variety}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{farmName(farms, c.farm_id)}</td>
                      <td className="px-4 py-3 text-xs">{labelOf(GROWTH_STAGES, c.growth_stage)}</td>
                      <td className="px-4 py-3 text-xs tabular-nums">{c.area ? `${c.area} ${c.area_unit}` : "—"}</td>
                      <td className="px-4 py-3"><Badge variant="secondary" className="capitalize">{c.status}</Badge></td>
                      <td className="px-4 py-3 text-right">
                        <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filtered.length === 0 && <p className="py-8 text-center text-xs text-muted-foreground">No crops match your filters.</p>}
          </div>
        </>
      )}

      <CropForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} farms={farms} fields={fields} />
      <ConfirmDialog
        open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete crop record" description="This permanently removes the crop record. This action cannot be undone."
        confirmLabel="Delete" destructive onConfirm={handleDelete}
      />
    </div>
  );
}

function FilterSelect({ value, onChange, options, label }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
      aria-label={label}
    >
      <option value="all">All {label.toLowerCase()}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}