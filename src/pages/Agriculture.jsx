import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { listFeaturedKnowledge } from "@/lib/knowledgeService";
import { listMyBooks } from "@/lib/bookService";
import { getCurrentSubscription, statusLabel } from "@/lib/subscription";
import { categoryLabel } from "@/lib/knowledgeCategories";
import PageHeader from "@/components/shared/PageHeader";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import {
  Sprout, BookOpen, CalendarClock, Layers, Droplets, FlaskConical,
  Bug, Wheat, Package, Tractor, ChevronRight, Loader2, Repeat, Activity as ActivityIcon,
  Wallet, ClipboardList, Bot,
} from "lucide-react";

// Agriculture workspace hub. Real sections are navigable; planned sections are
// clearly labelled "Planned" and route to the module placeholder (no fake data).
const SECTIONS = [
  { label: "Crop Knowledge", to: "/agriculture/knowledge", icon: BookOpen, desc: "Reviewed practices and crop-specific guidance.", status: "live" },
  { label: "Farm Seasons", to: "/agriculture/seasons", icon: CalendarClock, desc: "Plan seasonal cycles and dates.", status: "live" },
  { label: "Crop Cycles", to: "/agriculture/cycles", icon: Repeat, desc: "Track each planting from sowing to harvest.", status: "live" },
  { label: "Farm Activities", to: "/agriculture/activities", icon: ActivityIcon, desc: "Log every field operation.", status: "live" },
  { label: "Harvest", to: "/agriculture/harvest", icon: Wheat, desc: "Record yield, quality and storage.", status: "live" },
  { label: "Farm Finance", to: "/agriculture/finance", icon: Wallet, desc: "Track expenses, income and net result.", status: "live" },
  { label: "Farm Planning", to: "/agriculture/planning", icon: ClipboardList, desc: "Plan season, fields, crops and tasks together.", status: "live" },
  { label: "AI Farmer", to: "/agriculture/ai", icon: Bot, desc: "Guidance grounded in your real farm records.", status: "live" },
  { label: "Soil", to: "/m/soil", icon: Layers, desc: "Soil health, testing and management.", status: "planned" },
  { label: "Irrigation", to: "/m/irrigation", icon: Droplets, desc: "Water management and scheduling.", status: "planned" },
  { label: "Fertilization", to: "/m/fertilization", icon: FlaskConical, desc: "Nutrient programs and application.", status: "planned" },
  { label: "Pest & Disease", to: "/m/pest-disease", icon: Bug, desc: "Scouting and integrated pest management.", status: "planned" },
  { label: "Post-Harvest", to: "/m/post-harvest", icon: Package, desc: "Storage, handling and losses.", status: "planned" },
  { label: "Modern Farming", to: "/m/modern-farming", icon: Tractor, desc: "Conservation, precision and climate-smart methods.", status: "planned" },
];

export default function Agriculture() {
  const { user } = useAuth();
  const [knowledgeCount, setKnowledgeCount] = useState(null);
  const [publishedKnowledge, setPublishedKnowledge] = useState(null);
  const [publishedBooks, setPublishedBooks] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [myBooks, setMyBooks] = useState(null);
  const [sub, setSub] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [pk, pb, feat, mine, subscription] = await Promise.all([
          base44.entities.AgricultureKnowledge.count({ status: "published" }).catch(() => 0),
          base44.entities.Book.count({ status: "published" }).catch(() => 0),
          listFeaturedKnowledge(4).catch(() => []),
          user?.id ? listMyBooks(user, { limit: 1 }).then((r) => r.length).catch(() => 0) : Promise.resolve(0),
          getCurrentSubscription(user).catch(() => null),
        ]);
        if (!active) return;
        setPublishedKnowledge(pk);
        setPublishedBooks(pb);
        setFeatured(feat);
        setMyBooks(mine);
        setSub(subscription);
        // Total knowledge records (incl. drafts the viewer can see) for the legacy stat.
        const total = await base44.entities.AgricultureKnowledge.count({}).catch(() => pk);
        if (active) setKnowledgeCount(total);
      } catch {
        if (active) setPublishedKnowledge(0);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Agriculture" }]} />
      <PageHeader title="Agriculture" subtitle="Your farming knowledge and operations workspace — from planning to post-harvest." />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Published knowledge" value={loading ? "—" : String(publishedKnowledge ?? 0)} />
        <Stat label="Published books" value={loading ? "—" : String(publishedBooks ?? 0)} to="/agriculture/books" link="Browse" />
        <Stat label="My books" value={loading ? "—" : String(myBooks ?? 0)} to="/agriculture/books/my-library" link="Open" />
        <Stat label="Subscription" value={sub ? statusLabel(sub.status) : "None"} to="/subscription" link="Manage" />
      </div>

      {featured.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-display text-lg font-bold text-foreground">Featured knowledge</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((k) => (
              <Link key={k.id} to={`/agriculture/knowledge/${k.id}/edit`} className="rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/50">
                <p className="font-display text-sm font-bold text-foreground line-clamp-2">{k.title}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{categoryLabel(k.category)}{k.crop ? ` · ${k.crop}` : ""}</p>
                {k.summary && <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{k.summary}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3 text-xs text-muted-foreground">
        <span>Total knowledge records (incl. drafts): {loading ? "—" : String(knowledgeCount ?? 0)}</span>
        <span className="text-muted-foreground/50">·</span>
        <Link to="/agriculture/books/search" className="text-primary hover:underline">Search knowledge & books</Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          const live = s.status === "live";
          return (
            <Link
              key={s.label}
              to={s.to}
              className="group flex h-full flex-col rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-accent/30"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                {live ? (
                  <Badge className="bg-primary/15 text-primary">Live</Badge>
                ) : (
                  <Badge variant="secondary" className="text-muted-foreground">Planned</Badge>
                )}
              </div>
              <h3 className="mt-3 font-display font-bold text-foreground">{s.label}</h3>
              <p className="mt-1 flex-1 text-xs text-muted-foreground">{s.desc}</p>
              <div className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">
                {live ? "Open" : "Coming soon"} <ChevronRight className="h-3 w-3" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value, to, link }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      {to ? (
        <Link to={to} className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-primary">
          {link} <ChevronRight className="h-3 w-3" />
        </Link>
      ) : (
        <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{value}</p>
      )}
    </div>
  );
}