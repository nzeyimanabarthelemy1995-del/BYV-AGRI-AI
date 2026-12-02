import React from "react";
import { cn } from "@/lib/utils";
import { Bot, ArrowRight } from "lucide-react";

const riskStyles = {
  low: "bg-primary/15 text-primary",
  medium: "bg-warning/15 text-warning",
  high: "bg-destructive/15 text-destructive",
  critical: "bg-destructive text-destructive-foreground",
};

const insights = [
  {
    title: "Goat weight loss pattern detected",
    confidence: 78,
    source: "Livestock records",
    risk: "medium",
    step: "Review feed intake for Herd B; schedule health observation.",
  },
  {
    title: "Maize field irrigation overdue",
    confidence: 91,
    source: "Field schedule",
    risk: "high",
    step: "Field 3 irrigation 4 days overdue — initiate watering cycle.",
  },
  {
    title: "Vaccination window opening for poultry",
    confidence: 85,
    source: "Health calendar",
    risk: "low",
    step: "Plan Newcastle booster within the next 7 days.",
  },
];

export default function AIRecommendationStage() {
  return (
    <section className="flex h-full flex-col rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Bot className="h-4.5 w-4.5" />
        </div>
        <div>
          <h2 className="font-display text-sm font-bold text-foreground">AI Recommendations</h2>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Decision support</p>
        </div>
      </div>
      <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
        {insights.map((ins, i) => (
          <div key={i} className="rounded-xl border border-border bg-background/50 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">{ins.title}</p>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide", riskStyles[ins.risk])}>
                {ins.risk}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="tabular-nums">Confidence {ins.confidence}%</span>
              <span className="h-1 w-1 rounded-full bg-muted-foreground/50" />
              <span>{ins.source}</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{ins.step}</p>
            <button className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              Take action <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[10px] text-muted-foreground">
        AI provider connection required for live analysis. Insights shown are illustrative.
      </p>
    </section>
  );
}