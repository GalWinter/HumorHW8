import { createClient } from "@/lib/supabase/server";
import PipelineRunner from "@/components/PipelineRunner";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function RunPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const flavorId = Number(id);
  if (isNaN(flavorId)) notFound();

  const supabase = await createClient();

  const { data: flavor } = await supabase
    .from("humor_flavors")
    .select("id, slug, description")
    .eq("id", flavorId)
    .single();

  if (!flavor) notFound();

  const { data: steps } = await supabase
    .from("humor_flavor_steps")
    .select("id, order_by, description, llm_system_prompt, llm_user_prompt")
    .eq("humor_flavor_id", flavorId)
    .order("order_by", { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/flavors/${flavorId}/steps`}
          className="text-sm text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 mb-2 inline-block"
        >
          &larr; Back to Steps
        </Link>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Run &ldquo;{flavor.slug}&rdquo;
        </h2>
        {flavor.description && (
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            {flavor.description}
          </p>
        )}
      </div>

      <PipelineRunner
        flavorId={flavorId}
        flavorSlug={flavor.slug || ""}
        steps={steps || []}
      />
    </div>
  );
}
