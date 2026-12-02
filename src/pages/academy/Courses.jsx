import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { isPlatformAdmin } from "@/lib/access";
import { logAudit } from "@/lib/audit";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import SearchFilterBar from "@/components/shared/SearchFilterBar";
import Breadcrumbs from "@/components/shared/Breadcrumbs";
import CourseCard from "@/components/academy/CourseCard";
import CourseForm from "@/components/academy/CourseForm";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";

export default function Courses() {
  const { user } = useAuth();
  const admin = isPlatformAdmin(user);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await base44.entities.Course.list("-created_date", 200);
      setCourses(res || []);
    } catch (err) {
      setError(err?.message || "Could not load courses.");
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (category !== "all" && (c.category || "general") !== category) return false;
      if (!q) return true;
      return [c.title, c.description, c.category, c.instructor].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
  }, [courses, search, category]);

  const categories = useMemo(() => {
    const set = new Set(courses.map((c) => c.category || "general").filter(Boolean));
    return Array.from(set);
  }, [courses]);

  const handleCreate = async (data) => {
    const created = await base44.entities.Course.create(data);
    await logAudit({ user, action: "course.create", resource: "Course", resource_id: created.id });
    setCreateOpen(false);
    await load();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
      <Breadcrumbs items={[{ label: "Academy", to: "/academy" }, { label: "Courses" }]} />
      <PageHeader title="Courses" subtitle="Browse available courses and enroll to start learning.">
        {admin && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New course</Button>}
      </PageHeader>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Plus} title="No courses available" description={admin ? "Create your first course to launch the academy catalog." : "Courses will appear here once published by academy staff."} action={admin && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> New course</Button>} />
      ) : (
        <>
          <SearchFilterBar search={search} onSearch={setSearch} searchPlaceholder="Search courses…">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring" aria-label="Category">
              <option value="all">All categories</option>
              {categories.map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}
            </select>
          </SearchFilterBar>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
          {filtered.length === 0 && <p className="py-8 text-center text-xs text-muted-foreground">No courses match your filters.</p>}
        </>
      )}

      <CourseForm open={createOpen} onOpenChange={setCreateOpen} onSubmit={handleCreate} />
    </div>
  );
}