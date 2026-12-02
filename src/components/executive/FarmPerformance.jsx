import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Tractor, ChevronRight, Layers, Sprout, PawPrint, Loader2 } from "lucide-react";

// Enterprise → Organization → Farm → Field/Livestock → Record drill-down.
export default function FarmPerformance({ organizations, farms, fields, crops, livestock, loading }) {
  const [openFarm, setOpenFarm] = useState(null);
  const orgName = (id) => organizations.find((o) => o.id === id)?.name || "—";

  return (
    <section>
      <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
        Section 4 · Operational Performance · Farm Drill-down
      </h2>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3 font-semibold">Organization</th>
              <th className="px-4 py-3 font-semibold">Farm</th>
              <th className="px-4 py-3 font-semibold text-right">Fields</th>
              <th className="px-4 py-3 font-semibold text-right">Crops</th>
              <th className="px-4 py-3 font-semibold text-right">Livestock</th>
              <th className="px-4 py-3 font-semibold"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
            )}
            {!loading && farms.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-xs text-muted-foreground">No farms visible to your account.</td></tr>
            )}
            {!loading && farms.map((f) => {
              const fFields = fields.filter((x) => x.farm_id === f.id);
              const fCrops = crops.filter((x) => x.farm_id === f.id);
              const fLivestock = livestock.filter((x) => x.farm_id === f.id);
              const open = openFarm === f.id;
              return (
                <React.Fragment key={f.id}>
                  <tr
                    className="cursor-pointer hover:bg-accent/20"
                    onClick={() => setOpenFarm(open ? null : f.id)}
                  >
                    <td className="px-4 py-3 text-xs text-muted-foreground">{orgName(f.organization_id)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Tractor className="h-4 w-4 text-primary" />
                        <span className="font-medium text-foreground">{f.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{fFields.length}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{fCrops.length}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{fLivestock.length}</td>
                    <td className="px-4 py-3 text-right">
                      <ChevronRight className={`ml-auto h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`} />
                    </td>
                  </tr>
                  {open && (
                    <tr className="bg-sidebar-accent/30">
                      <td colSpan={6} className="px-4 py-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                          <DrillColumn icon={Layers} title="Fields" items={fFields} link="/crops" render={(x) => `${x.name}${x.current_crop ? " · " + x.current_crop : ""}`} />
                          <DrillColumn icon={Sprout} title="Crops" items={fCrops} link="/crops" render={(x) => `${x.crop_name}${x.variety ? " · " + x.variety : ""}`} />
                          <DrillColumn icon={PawPrint} title="Livestock" items={fLivestock} link="/livestock" render={(x) => `${x.species_label || x.species}${x.is_group ? " (group)" : ""}`} />
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function DrillColumn({ icon: Icon, title, items, link, render }) {
  return (
    <div className="rounded-lg border border-border bg-background p-3">
      <div className="mb-2 flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5" /> {title} · {items.length}
      </div>
      <ul className="space-y-1.5 text-xs">
        {items.slice(0, 6).map((x) => (
          <li key={x.id} className="truncate text-foreground">{render(x)}</li>
        ))}
        {items.length === 0 && <li className="text-muted-foreground">None recorded</li>}
        {items.length > 6 && (
          <li><Link to={link} className="text-primary hover:underline">View all ({items.length})</Link></li>
        )}
      </ul>
    </div>
  );
}