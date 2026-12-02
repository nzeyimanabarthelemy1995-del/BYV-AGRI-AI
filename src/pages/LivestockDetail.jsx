import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useFarms, farmName } from "@/hooks/useFarms";
import { HEALTH_STATUS, labelOf, speciesLabel } from "@/lib/constants";
import PageHeader from "@/components/shared/PageHeader";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import EmptyState from "@/components/shared/EmptyState";
import LivestockForm from "@/components/livestock/LivestockForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Pencil, Trash2, Loader2, PawPrint, HeartPulse, Wheat, ListChecks, Plus } from "lucide-react";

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

export default function LivestockDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { farms } = useFarms();
  const [animal, setAnimal] = useState(null);
  const [health, setHealth] = useState([]);
  const [feed, setFeed] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const a = await base44.entities.Livestock.get(id);
      setAnimal(a);
      const [h, f, t] = await Promise.all([
        base44.entities.HealthRecord.filter({ livestock_id: id }, "-observation_date", 20).catch(() => []),
        base44.entities.FeedRecord.filter({ livestock_id: id }, "-feeding_date", 20).catch(() => []),
        base44.entities.Task.filter({ related_livestock_id: id }, "-created_date", 20).catch(() => []),
      ]);
      setHealth(h || []);
      setFeed(f || []);
      setTasks(t || []);
    } catch (err) {
      setError(err?.message || "Could not load livestock record.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [id]);

  const handleEdit = async (data) => { await base44.entities.Livestock.update(id, data); setEditOpen(false); await load(); };
  const handleDelete = async () => { await base44.entities.Livestock.delete(id); navigate("/livestock"); };

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (error || !animal) return (
    <div className="mx-auto max-w-3xl p-6">
      <p className="text-sm text-destructive">{error || "Livestock not found."}</p>
      <Button variant="outline" className="mt-4" onClick={() => navigate("/livestock")}>Back to livestock</Button>
    </div>
  );

  const name = animal.is_group ? (animal.group_name || "Group") : (animal.animal_id || speciesLabel(animal.species));

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6">
      <Link to="/livestock" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Livestock
      </Link>
      <PageHeader title={name} subtitle={`${speciesLabel(animal.species)}${animal.breed ? " · " + animal.breed : ""}${animal.is_group ? " · Group of " + (animal.count || 1) : ""}`}>
        <Button variant="outline" onClick={() => setEditOpen(true)}><Pencil className="mr-1.5 h-4 w-4" /> Edit</Button>
        <Button variant="outline" onClick={() => setDeleteOpen(true)}><Trash2 className="mr-1.5 h-4 w-4" /> Delete</Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Health" value={<span className="inline-flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${healthDot[animal.health_status]}`} />{labelOf(HEALTH_STATUS, animal.health_status)}</span>} />
        <Stat label="Age" value={ageFromBirth(animal.birth_date)} />
        <Stat label="Weight" value={animal.weight ? `${animal.weight} ${animal.weight_unit}` : "—"} />
        <Stat label="Farm" value={farmName(farms, animal.farm_id)} />
      </div>

      <Section title="Profile" icon={PawPrint}>
        <Row label="Animal ID" value={animal.animal_id || "—"} />
        <Row label="Sex" value={animal.sex || "—"} />
        <Row label="Birth date" value={animal.birth_date || "—"} />
        <Row label="Production type" value={animal.production_type || "—"} />
        <Row label="Production stage" value={animal.production_stage || "—"} />
        <Row label="Location" value={animal.location || "—"} />
        <Row label="Vaccination due" value={animal.vaccination_due || "—"} />
        <Row label="Status" value={<Badge variant="secondary" className="capitalize">{animal.status}</Badge>} />
      </Section>

      <Section title={`Health history (${health.length})`} icon={HeartPulse}>
        {health.length === 0 ? (
          <p className="text-xs text-muted-foreground">No health records yet. Health observations are recorded in the Health module.</p>
        ) : (
          <ul className="space-y-2">
            {health.map((h) => (
              <li key={h.id} className="flex items-center justify-between rounded-lg border border-border bg-background/40 px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-foreground">{h.observation_date}</p>
                  <p className="text-[11px] text-muted-foreground">{h.symptoms || h.observations || "Observation"}</p>
                </div>
                <Badge variant="outline" className="capitalize">{h.health_status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Feed records (${feed.length})`} icon={Wheat}>
        {feed.length === 0 ? (
          <p className="text-xs text-muted-foreground">No feeding records yet. Feed logs are recorded in the Feed module.</p>
        ) : (
          <ul className="space-y-2">
            {feed.map((f) => (
              <li key={f.id} className="flex items-center justify-between rounded-lg border border-border bg-background/40 px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-foreground">{f.feed_name || "Feed"}</p>
                  <p className="text-[11px] text-muted-foreground">{f.feeding_date}</p>
                </div>
                <span className="text-sm tabular-nums text-foreground">{f.quantity} {f.unit}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Related tasks (${tasks.length})`} icon={ListChecks}>
        {tasks.length === 0 ? <p className="text-xs text-muted-foreground">No tasks linked to this animal.</p> : (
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

      <LivestockForm open={editOpen} onOpenChange={setEditOpen} onSubmit={handleEdit} farms={farms} initial={animal} />
      <ConfirmDialog open={deleteOpen} onOpenChange={setDeleteOpen} title="Delete livestock record" description="This permanently removes the livestock record. Related health & feed history remain for traceability." confirmLabel="Delete" destructive onConfirm={handleDelete} />
    </div>
  );
}

function Stat({ label, value }) {
  return (<div className="rounded-xl border border-border bg-card p-4"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p><div className="mt-1 text-sm font-semibold text-foreground">{value}</div></div>);
}
function Section({ title, icon: Icon, children }) {
  return (<section className="rounded-2xl border border-border bg-card p-5"><h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-foreground">{Icon && <Icon className="h-4 w-4 text-primary" />} {title}</h2><div className="space-y-2">{children}</div></section>);
}
function Row({ label, value }) {
  return (<div className="flex items-start justify-between gap-4 text-sm"><span className="text-muted-foreground">{label}</span><span className="text-right font-medium text-foreground">{value}</span></div>);
}