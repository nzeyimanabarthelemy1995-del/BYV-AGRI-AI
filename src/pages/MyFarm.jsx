import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Tractor, MapPin, Loader2 } from "lucide-react";
import OrgGate from "@/components/shared/OrgGate";
import LocationPicker from "@/components/shared/LocationPicker";
import { findCountryByCode } from "@/lib/countries";
import { getActiveOrgId } from "@/lib/org";

const farmTypes = [
  { value: "mixed", label: "Mixed" },
  { value: "crop", label: "Crop" },
  { value: "livestock", label: "Livestock" },
  { value: "poultry", label: "Poultry" },
  { value: "dairy", label: "Dairy" },
  { value: "aquaculture", label: "Aquaculture" },
];

const emptyForm = {
  name: "", size: "", land_unit: "acres", farm_type: "mixed",
  country_code: "", country: "", admin_level_1: "", admin_level_2: "",
  admin_level_3: "", admin_level_4: "", admin_level_5: "", locality: "",
  gps_lat: undefined, gps_lng: undefined, location_id: "", region: "", location: "",
};

export default function MyFarm() {
  const { user } = useAuth();
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadFarms = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.Farm.list("-created_date", 50);
      setFarms(res);
    } catch {
      setFarms([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadFarms(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (!getActiveOrgId(user)) return;
    setSaving(true);
    try {
      const created = await base44.entities.Farm.create({
        name: form.name,
        farm_type: form.farm_type,
        land_unit: form.land_unit,
        size: form.size ? Number(form.size) : undefined,
        organization_id: getActiveOrgId(user),
        owner_name: user?.full_name || "",
        country: form.country,
        country_code: form.country_code,
        region: form.admin_level_1 || "",
        location: form.locality || "",
        admin_level_1: form.admin_level_1,
        admin_level_2: form.admin_level_2,
        admin_level_3: form.admin_level_3,
        admin_level_4: form.admin_level_4,
        admin_level_5: form.admin_level_5,
        locality: form.locality,
        gps_lat: form.gps_lat,
        gps_lng: form.gps_lng,
      });
      setFarms((prev) => [created, ...prev]);
      setForm(emptyForm);
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <OrgGate>
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">My Farm</h1>
          <p className="text-sm text-muted-foreground">Create and manage your farm profiles. Each farm is private to your workspace.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-1.5 h-4 w-4" /> Create Farm</Button>
          </DialogTrigger>
          <DialogContent className="border-border bg-card">
            <DialogHeader>
              <DialogTitle>Create a new farm</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Farm name *</Label>
                <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Greenfield Acres" required />
              </div>
              <div className="space-y-1.5">
                <Label>Location</Label>
                <LocationPicker
                  value={form}
                  onChange={(v) => {
                    const cfg = findCountryByCode(v.country_code);
                    setForm({
                      ...form,
                      country_code: v.country_code,
                      country: cfg?.name || "",
                      admin_level_1: v.admin_level_1,
                      admin_level_2: v.admin_level_2,
                      admin_level_3: v.admin_level_3,
                      admin_level_4: v.admin_level_4,
                      admin_level_5: v.admin_level_5,
                      locality: v.locality,
                      gps_lat: v.gps_lat,
                      gps_lng: v.gps_lng,
                      location_id: v.location_id,
                      region: v.admin_level_1 || "",
                      location: v.locality || "",
                    });
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="size">Size</Label>
                  <Input id="size" type="number" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} placeholder="10" />
                </div>
                <div className="space-y-1.5">
                  <Label>Farm type</Label>
                  <Select value={form.farm_type} onValueChange={(v) => setForm({ ...form, farm_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-card">
                      {farmTypes.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Create
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : farms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
          <Tractor className="mx-auto h-10 w-10 text-muted-foreground" />
          <h3 className="mt-3 font-display text-lg font-bold text-foreground">No farms yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">Create your first farm profile to start managing crops, livestock and operations.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {farms.map((farm) => (
            <div key={farm.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Tractor className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  {farm.farm_type}
                </span>
              </div>
              <h3 className="mt-3 font-display text-lg font-bold text-foreground">{farm.name}</h3>
              {farm.location && (
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" /> {[farm.location, farm.region, farm.country].filter(Boolean).join(", ")}
                </p>
              )}
              {farm.size && (
                <p className="mt-3 text-sm tabular-nums text-foreground">{farm.size} {farm.land_unit}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
    </OrgGate>
  );
}