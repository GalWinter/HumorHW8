import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function CaptionsPage({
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

  const { data: captions, error } = await supabase
    .from("captions")
    .select("id, created_datetime_utc, caption_text, image_id")
    .eq("humor_flavor_id", flavorId)
    .order("created_datetime_utc", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/flavors"
          className="text-sm text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 mb-2 inline-block"
        >
          &larr; Back to Flavors
        </Link>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Captions for &ldquo;{flavor.slug}&rdquo;
        </h2>
        {flavor.description && (
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            {flavor.description}
          </p>
        )}
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-sm">
          Error loading captions: {error.message}
        </div>
      )}

      {(!captions || captions.length === 0) && !error ? (
        <div className="text-center py-16 text-slate-400 dark:text-slate-500">
          <svg
            className="w-12 h-12 mx-auto mb-3 opacity-50"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"
            />
          </svg>
          <p>No captions generated yet for this flavor.</p>
          <Link
            href={`/flavors/${flavorId}/run`}
            className="inline-block mt-4 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl transition-colors"
          >
            Run Pipeline
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {captions?.map((c) => (
            <div
              key={c.id}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 space-y-2"
            >
              <p className="text-sm text-slate-800 dark:text-slate-200">
                {c.caption_text}
              </p>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span>ID: {c.id}</span>
                {c.image_id && <span>Image: {c.image_id}</span>}
                {c.created_datetime_utc && (
                  <span>
                    {new Date(c.created_datetime_utc).toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
