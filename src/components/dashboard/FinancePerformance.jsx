import React, { useMemo } from "react";
import { TrendingUp } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const demoSeries = [
  { month: "Apr", revenue: 4200, expense: 2600 },
  { month: "May", revenue: 5100, expense: 2900 },
  { month: "Jun", revenue: 4800, expense: 3100 },
  { month: "Jul", revenue: 6300, expense: 3400 },
  { month: "Aug", revenue: 7200, expense: 3800 },
  { month: "Sep", revenue: 6900, expense: 3500 },
];

export default function FinancePerformance() {
  const profit = useMemo(
    () => demoSeries.reduce((s, d) => s + (d.revenue - d.expense), 0),
    []
  );
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <TrendingUp className="h-4.5 w-4.5" />
          </div>
          <h2 className="font-display text-sm font-bold text-foreground">Farm Financial & Yield</h2>
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Net profit</p>
          <p className="font-display text-lg font-extrabold tabular-nums text-primary">${profit.toLocaleString()}</p>
        </div>
      </div>
      <div className="mt-4 h-44">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={demoSeries} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="exp" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--warning))" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(var(--warning))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#rev)" />
            <Area type="monotone" dataKey="expense" stroke="hsl(var(--warning))" strokeWidth={2} fill="url(#exp)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-[10px] text-muted-foreground">Demo financial data — connect finance records for live figures.</p>
    </section>
  );
}