import React from "react";
import { Brain, Sparkles, TrendingUp, ShieldAlert } from "lucide-react";

// BYV AGRI AI INTELLIGENCE — honest placeholder. The AI architecture is prepared
// (see AI_ARCHITECTURE.md) but no AI backend is connected. We do NOT fabricate
// recommendations as if they came from a model.
export default function AiIntelligence() {
  const pillars = [
    { icon: Sparkles, label: "AI Recommendations", text: "Prepared" },
    { icon: TrendingUp, label: "Trend Analysis", text: "Prepared" },
    { icon: ShieldAlert, label: "Decision Support", text: "Prepared" },
    { icon: Brain, label: "Risk Signals", text: "Prepared" },
  ];
  return (
    <section>
      <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
        Section 8 · BYV AGRI AI Intelligence
      </h2>
      <div className="rounded-2xl border border-dashed border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Brain className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-base font-bold text-foreground">AI Intelligence integration pending</p>
            <p className="text-xs text-muted-foreground">The architecture is prepared and provider-agnostic. Connect an AI provider to activate live analysis.</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {pillars.map((p) => (
            <div key={p.label} className="rounded-lg border border-border bg-background p-3 text-center">
              <p.icon className="mx-auto h-5 w-5 text-muted-foreground" />
              <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">{p.label}</p>
              <p className="text-xs font-medium text-foreground">{p.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-muted-foreground">
          No AI recommendations, risk signals or insights are shown until a model is connected. BYV AGRI AI will never fabricate AI outputs.
        </p>
      </div>
    </section>
  );
}