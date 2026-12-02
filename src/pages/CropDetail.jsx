import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useFarms, farmName } from "@/hooks/useFarms";
import { GROWTH_STAGES, CROP_STATUS, labelOf } from "@/lib/constants";
import PageHeader from "@/components/shared/PageHeader";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import CropForm from "@/components/crops/CropForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Pencil, Trash2, Loader2, Sprout, ListChecks } from "lucide-react";

export default function CropDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { farms } = useFarms();
  const [crop, setCrop] = useState(null);
  const [fields, setFields] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const c = await base44.entities.Crop.get(id);
      setCrop(c);
      const [f, t] = await Promise.all([
        base44.entities.Field.list("-created_date", 200).catch(() => []),
        base44.entities.Task.filter({ related_crop_id: id }, "-created_date", 20).catch(() => []),
      ]);
      setFields(f || []);
      setTasks(t || []);
    } catch (err) {
      setError(err?.message || "Could not load crop.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleEdit = async (data) => {
    await base44.entities.Crop.update(id, data);
    setEditOpen(false);
    await load();
  };
  const handleDelete = async () => {
    await base44.entities.Crop.delete(id);
    navigate("/crops");
  };

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (error || !crop) return (
    <div className="mx-auto max-w-3xl p-6">
      <p className="text-sm text-destructive">{error || "Crop not found."}</p>
      <Button variant="outline" className="mt-4" onClick={() => navigate("/crops")}>Back to crops</Button>
    </div>
  );

  const field = fields.find((f) => f.id === crop.field_id);

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6">
      <Link to="/crops" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Crops
      </Link>
      <PageHeader title={crop.crop_name} subtitle={crop.variety ? `Variety: ${crop.variety}` : "Crop record"}>
        <Button variant="outline" onClick={() => setEditOpen(true)}><Pencil className="mr-1.5 h-4 w-4" /> Edit</Button>
        <Button variant="outline" onClick={() => setDeleteOpen(true)}><Trash2 className="mr-1.5 h-4 w-4" /> Delete</Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Growth stage" value={labelOf(GROWTH_STAGES, crop.growth_stage)} />
        <Stat label="Status" value={<Badge variant="secondary" className="capitalize">{crop.status}</Badge>} />
        <Stat label="Area" value={crop.area ? `${crop.area} ${crop.area_unit}` : "—"} />
        <Stat label="Farm" value={farmName(farms, crop.farm_id)} />
      </div>

      <Section title="Crop information">
        <Row label="Planting date" value={crop.planting_date || "—"} />
        <Row label="Expected harvest" value={crop.expected_harvest || "—"} />
        <Row label="Harvest date" value={crop.harvest_date || "—"} />
        <Row label="Seed quantity" value={crop.seed_quantity ? `${crop.seed_quantity} ${crop.seed_unit}` : "—"} />
        <Row label="Expected yield" value={crop.expected_yield ? `${crop.expected_yield} ${crop.yield_unit}` : "—"} />
        <Row label="Actual yield" value={crop.actual_yield ? `${crop.actual_yield} ${crop.yield_unit}` : "—"} />
        <Row label="Field" value={field?.name || "—"} />
      </Section>

      <Section title="Agronomy">
        <Row label="Irrigation method" value={crop.irrigation_method || "—"} />
        <Row label="Fertilizer" value={crop.fertilizer || "—"} />
        <Row label="Pest management" value={crop.pest_management || "—"} />
        <Row label="Disease observations" value={crop.disease_observations || "—"} />
      </Section>

      <Section title="Notes">
        <p className="text-sm text-foreground whitespace-pre-wrap">{crop.notes || "—"}</p>
      </Section>

      <Section title={`Related tasks (${tasks.length})`} icon={ListChecks}>
        {tasks.length === 0 ? (
          <p className="text-xs text-muted-foreground">No tasks linked to this crop yet.</p>
        ) : (
          <ul className="space-y-2">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-center justify-between rounded-lg border border-border bg-background/40 px-3 py-2">
                <span className="text-sm text-foreground">{t.title}</span>
                <Badge variant="outline" className="capitalize">{t.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <CropForm open={editOpen} onOpenChange={setEditOpen} onSubmit={handleEdit} farms={farms} fields={fields} initial={crop} />
      <ConfirmDialog open={deleteOpen} onOpenChange={setDeleteOpen} title="Delete crop record" description="This permanently removes the crop record." confirmLabel="Delete" destructive onConfirm={handleDelete} />
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="mt-1 text-sm font-semibold text-foreground">{value}</div>
    </div>
  );
}
function Section({ title, icon: Icon, children }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-foreground">
        {Icon && <Icon className="h-4 w-4 text-primary" />} {title}
      </h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  );
}