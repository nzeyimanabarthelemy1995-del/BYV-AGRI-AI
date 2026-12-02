import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useFarms } from "@/hooks/useFarms";
import { logAudit } from "@/lib/audit";
import {
  EXPENSE_CATEGORIES, INCOME_CATEGORIES, listExpenses, listIncome,
  createExpense, createIncome, deleteExpense, deleteIncome, financeTotals,
} from "@/lib/agriculture";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import FormField from "@/components/shared/FormField";
import FormSelect from "@/components/shared/FormSelect";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Wallet, Plus, Loader2, Trash2, TrendingUp, TrendingDown } from "lucide-react";
import { FarmPicker } from "@/pages/farm/Seasons";

const emptyExpense = { category: "seeds", description: "", amount: "", currency: "USD", date: "", supplier: "", reference: "", notes: "" };
const emptyIncome = { category: "crop_sale", description: "", amount: "", currency: "USD", date: "", buyer: "", reference: "", notes: "" };
const catLabel = (opts, v) => opts.find((o) => o.value === v)?.label || v;

export default function FarmFinance() {
  const { user } = useAuth();
  const { farms } = useFarms();
  const [farmId, setFarmId] = useState("");
  const [tab, setTab] = useState("expense");
  const [expenses, setExpenses] = useState([]);
  const [income, setIncome] = useState([]);
  const [totals, setTotals] = useState({ totalExpense: 0, totalIncome: 0, net: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyExpense);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => { if (farms.length && !farmId) setFarmId(farms[0].id); }, [farms]);

  const load = async () => {
    if (!farmId) { setExpenses([]); setIncome([]); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const [e, i, t] = await Promise.all([listExpenses(farmId), listIncome(farmId), financeTotals(farmId)]);
      setExpenses(e); setIncome(i); setTotals(t);
    } catch (err) {
      setError(err?.message || "Could not load finance records.");
      setExpenses([]); setIncome([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [farmId]);

  const openCreate = (which) => {
    setTab(which); setForm(which === "expense" ? emptyExpense : emptyIncome); setOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.amount || !farmId) return;
    setSaving(true);
    try {
      const payload = { ...form, farm_id: farmId, amount: Number(form.amount) };
      if (tab === "expense") {
        const rec = await createExpense(user, payload);
        await logAudit({ user, action: "farm_expense.create", resource: "FarmExpense", resource_id: rec.id });
      } else {
        const rec = await createIncome(user, payload);
        await logAudit({ user, action: "farm_income.create", resource: "FarmIncome", resource_id: rec.id });
      }
      setOpen(false); await load();
    } catch (err) {
      setError(err?.message || "Could not save record.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (tab === "expense") await deleteExpense(toDelete.id);
    else await deleteIncome(toDelete.id);
    setToDelete(null); await load();
  };

  const list = tab === "expense" ? expenses : income;

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <PageHeader title="Farm Finance" subtitle="Track operational expenses and income at the farm level.">
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => openCreate("expense")} disabled={!farmId}><Plus className="mr-1.5 h-4 w-4" /> Expense</Button>
          <Button onClick={() => openCreate("income")} disabled={!farmId}><Plus className="mr-1.5 h-4 w-4" /> Income</Button>
        </div>
      </PageHeader>

      <FarmPicker farms={farms} value={farmId} onChange={setFarmId} />

      {!loading && farmId && (
        <div className="grid grid-cols-3 gap-3">
          <Summary tone="down" icon={TrendingDown} label="Total expenses" value={totals.totalExpense} />
          <Summary tone="up" icon={TrendingUp} label="Total income" value={totals.totalIncome} />
          <Summary tone={totals.net >= 0 ? "up" : "down"} icon={Wallet} label="Net" value={totals.net} />
        </div>
      )}

      <div className="flex gap-2">
        <TabBtn active={tab === "expense"} onClick={() => setTab("expense")}>Expenses</TabBtn>
        <TabBtn active={tab === "income"} onClick={() => setTab("income")}>Income</TabBtn>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : list.length === 0 ? (
        <EmptyState icon={Wallet} title={tab === "expense" ? "No expenses recorded" : "No income recorded"} description="Add farm-level financial records to see your net position." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">{tab === "expense" ? "Supplier" : "Buyer"}</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {list.map((r) => (
                  <tr key={r.id} className="hover:bg-accent/40">
                    <td className="px-4 py-3 text-xs text-muted-foreground">{r.date || "—"}</td>
                    <td className="px-4 py-3"><Badge variant="secondary">{catLabel(tab === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES, r.category)}</Badge></td>
                    <td className="px-4 py-3 text-xs text-foreground">{r.description || "—"}</td>
                    <td className="px-4 py-3 tabular-nums font-semibold text-foreground">{r.amount} {r.currency}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{tab === "expense" ? r.supplier || "—" : r.buyer || "—"}</td>
                    <td className="px-4 py-3 text-right"><Button size="icon" variant="ghost" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-border bg-card">
          <DialogHeader><DialogTitle>{tab === "expense" ? "Add expense" : "Add income"}</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Category"><FormSelect value={form.category} onValueChange={(v) => setForm({ ...form, category: v })} options={tab === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES} /></FormField>
              <FormField label="Amount" required><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></FormField>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Date"><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></FormField>
              <FormField label="Currency"><Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} /></FormField>
            </div>
            <FormField label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></FormField>
            <FormField label={tab === "expense" ? "Supplier" : "Buyer"}><Input value={tab === "expense" ? form.supplier : form.buyer} onChange={(e) => setForm({ ...form, [tab === "expense" ? "supplier" : "buyer"]: e.target.value })} /></FormField>
            <FormField label="Reference"><Input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></FormField>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Delete record" description="This permanently removes the financial record." confirmLabel="Delete" destructive onConfirm={remove} />
    </div>
  );
}

function Summary({ tone, icon: Icon, label, value }) {
  const c = tone === "up" ? "text-primary" : "text-destructive";
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground"><Icon className="h-3.5 w-3.5" /> {label}</div>
      <p className={`mt-1 text-xl font-bold tabular-nums ${c}`}>{Number(value || 0).toFixed(2)}</p>
    </div>
  );
}

function TabBtn({ active, onClick, children }) {
  return <Button variant={active ? "default" : "outline"} size="sm" onClick={onClick}>{children}</Button>;
}