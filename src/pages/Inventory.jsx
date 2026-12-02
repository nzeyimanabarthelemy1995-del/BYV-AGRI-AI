import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { withOrg } from "@/lib/org";
import { useFarms, farmName } from "@/hooks/useFarms";
import { INVENTORY_CATEGORIES, INVENTORY_TX_TYPES, labelOf } from "@/lib/constants";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import InventoryItemForm from "@/components/inventory/InventoryItemForm";
import InventoryTransactionForm from "@/components/inventory/InventoryTransactionForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Boxes, Plus, Loader2, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, Scale } from "lucide-react";

const statusBadge = { in_stock: "secondary", low_stock: "warning", out_of_stock: "destructive" };
const txIcon = { stock_in: ArrowDownToLine, stock_out: ArrowUpFromLine, adjustment: Scale, transfer: ArrowLeftRight };
const txSign = { stock_in: +1, stock_out: -1, adjustment: 0, transfer: 0 };

export default function Inventory() {
  const { user } = useAuth();
  const { farms } = useFarms();
  const [items, setItems] = useState([]);
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [moveItem, setMoveItem] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    setLoading(true); setError("");
    try {
      const [i, t] = await Promise.all([
        base44.entities.InventoryItem.list("-created_date", 200),
        base44.entities.InventoryTransaction.list("-created_date", 100),
      ]);
      setItems(i || []); setTxs(t || []);
    } catch (err) { setError(err?.message || "Could not load inventory."); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (category !== "all" && it.category !== category) return false;
      if (!q) return true;
      return [it.name, it.location, it.supplier, it.notes].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
  }, [items, search, category]);

  const itemTxs = useMemo(
    () => (selectedItem ? txs.filter((t) => t.inventory_item_id === selectedItem.id) : []),
    [selectedItem, txs]
  );

  const handleCreate = async (data) => {
    await base44.entities.InventoryItem.create(withOrg(user, data));
    setCreateOpen(false); await load();
  };
  const handleEdit = async (data) => {
    await base44.entities.InventoryItem.update(editItem.id, data);
    setEditItem(null); await load();
  };
  const handleDelete = async () => {
    await base44.entities.InventoryItem.delete(toDelete.id);
    if (selectedItem?.id === toDelete.id) setSelectedItem(null);
    setToDelete(null); await load();
  };

  // Records a movement and updates the item's running balance + status.
  const handleMovement = async (data) => {
    const item = moveItem;
    const qty = data.quantity;
    let newQty = item.quantity || 0;
    if (data.type === "stock_in") newQty += qty;
    else if (data.type === "stock_out") newQty -= qty;
    else if (data.type === "adjustment") newQty = qty; // set absolute value
    else if (data.type === "transfer") { /* quantity unchanged, location moves */ }
    newQty = Math.max(0, newQty);
    const status = newQty <= 0 ? "out_of_stock" : newQty <= (item.reorder_level || 0) ? "low_stock" : "in_stock";
    await base44.entities.InventoryTransaction.create(withOrg(user, {
      ...data, inventory_item_id: item.id, item_name: item.name,
    }));
    await base44.entities.InventoryItem.update(item.id, { quantity: newQty, status });
    setMoveItem(null); await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <PageHeader title="Inventory" subtitle="Seeds, supplies, equipment and harvest products with traceable stock movements.">
        <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New item</Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniStat label="Items" value={items.length} />
        <MiniStat label="Low stock" value={items.filter((i) => i.status === "low_stock").length} />
        <MiniStat label="Out of stock" value={items.filter((i) => i.status === "out_of_stock").length} />
        <MiniStat label="Movements" value={txs.length} />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={Boxes} title="No inventory items" description="Add seeds, fertilizers, feed, equipment and supplies to track stock and movements." action={<Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New item</Button>} />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search items…" className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring sm:max-w-xs" />
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring">
                <option value="all">All categories</option>
                {INVENTORY_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                      <th className="px-4 py-3 font-semibold">Item</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">Stock</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map((it) => (
                      <tr key={it.id} className={`cursor-pointer hover:bg-accent/30 ${selectedItem?.id === it.id ? "bg-accent/40" : ""}`} onClick={() => setSelectedItem(it)}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">{it.name}</p>
                          {it.location && <p className="text-[11px] text-muted-foreground">{it.location}</p>}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{labelOf(INVENTORY_CATEGORIES, it.category)}</td>
                        <td className="px-4 py-3 text-xs tabular-nums text-foreground">{it.quantity} {it.unit}</td>
                        <td className="px-4 py-3"><Badge variant={statusBadge[it.status]} className="capitalize">{it.status.replace("_", " ")}</Badge></td>
                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => setMoveItem(it)}>Movement</Button>
                            <Button variant="ghost" size="sm" onClick={() => setEditItem(it)}>Edit</Button>
                            <Button variant="ghost" size="sm" onClick={() => setToDelete(it)}>Delete</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filtered.length === 0 && <p className="py-8 text-center text-xs text-muted-foreground">No items match your filters.</p>}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-display text-sm font-bold text-foreground">
                {selectedItem ? `Movements — ${selectedItem.name}` : "Select an item"}
              </h2>
              {!selectedItem ? (
                <p className="mt-3 text-xs text-muted-foreground">Choose an item to view its stock movement history.</p>
              ) : (
                <>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Current stock: <span className="font-semibold text-foreground">{selectedItem.quantity} {selectedItem.unit}</span></span>
                    <Button size="sm" variant="outline" onClick={() => setMoveItem(selectedItem)}><Plus className="mr-1 h-3.5 w-3.5" /> Movement</Button>
                  </div>
                  <ul className="mt-4 space-y-2">
                    {itemTxs.length === 0 && <li className="text-xs text-muted-foreground">No movements recorded yet.</li>}
                    {itemTxs.map((t) => {
                      const Icon = txIcon[t.type];
                      const sign = txSign[t.type];
                      return (
                        <li key={t.id} className="flex items-center justify-between rounded-lg border border-border bg-background/40 px-3 py-2">
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-sm font-medium text-foreground capitalize">{t.type.replace("_", " ")}</p>
                              <p className="text-[11px] text-muted-foreground">{t.reason || t.notes || "—"}</p>
                            </div>
                          </div>
                          <span className={`text-sm tabular-nums ${sign > 0 ? "text-primary" : sign < 0 ? "text-destructive" : "text-foreground"}`}>
                            {sign > 0 ? "+" : sign < 0 ? "−" : ""}{t.quantity} {t.unit}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <InventoryItemForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} farms={farms} />
      <InventoryItemForm open={!!editItem} onOpenChange={(o) => !o && setEditItem(null)} onSubmit={handleEdit} farms={farms} initial={editItem} />
      <InventoryTransactionForm open={!!moveItem} onOpenChange={(o) => !o && setMoveItem(null)} onSubmit={handleMovement} item={moveItem} />
      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Delete inventory item" description="This removes the item and its movement history." confirmLabel="Delete" destructive onConfirm={handleDelete} />
    </div>
  );
}

function MiniStat({ label, value }) {
  return (<div className="rounded-xl border border-border bg-card p-4"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-1 text-xl font-bold tabular-nums text-foreground">{value}</p></div>);
}