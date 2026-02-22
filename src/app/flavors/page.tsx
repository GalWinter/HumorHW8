import { createClient } from "@/lib/supabase/server";
import FlavorsTable from "@/components/FlavorsTable";

export default async function FlavorsPage() {
  const supabase = await createClient();

  const { data: flavors, error } = await supabase
    .from("humor_flavors")
    .select("id, created_datetime_utc, description, slug")
    .order("created_datetime_utc", { ascending: false })
    .limit(200);

  const { data: steps } = await supabase
    .from("humor_flavor_steps")
    .select("humor_flavor_id");

  const stepCounts: Record<number, number> = {};
  steps?.forEach((s) => {
    stepCounts[s.humor_flavor_id] = (stepCounts[s.humor_flavor_id] || 0) + 1;
  });

  const flavorsWithCounts = (flavors || []).map((f) => ({
    ...f,
    step_count: stepCounts[f.id] || 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Humor Flavors
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          Create, edit, and manage humor flavor pipelines and their LLM steps.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-sm">
          Error loading flavors: {error.message}
        </div>
      )}

      <FlavorsTable flavors={flavorsWithCounts} />
    </div>
  );
}
