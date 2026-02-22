"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/browser";

interface Flavor {
  id: number;
  created_datetime_utc: string | null;
  description: string | null;
  slug: string | null;
  step_count: number;
}

export default function FlavorsTable({ flavors }: { flavors: Flavor[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [editSlug, setEditSlug] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dupTarget, setDupTarget] = useState<Flavor | null>(null);
  const [dupSlug, setDupSlug] = useState("");

  const filtered = flavors.filter((f) => {
    const q = search.toLowerCase();
    return (
      !q ||
      (f.slug || "").toLowerCase().includes(q) ||
      (f.description || "").toLowerCase().includes(q) ||
      String(f.id).includes(q)
    );
  });

  const addFlavor = async () => {
    if (!newSlug.trim()) return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: e } = await supabase
      .from("humor_flavors")
      .insert({ slug: newSlug.trim(), description: newDesc.trim() || null });
    if (e) {
      setError(e.message);
    } else {
      setNewSlug("");
      setNewDesc("");
      setShowAdd(false);
      router.refresh();
    }
    setBusy(false);
  };

  const saveFlavor = async () => {
    if (editing === null) return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: e } = await supabase
      .from("humor_flavors")
      .update({ slug: editSlug.trim(), description: editDesc.trim() || null })
      .eq("id", editing);
    if (e) {
      setError(e.message);
    } else {
      setEditing(null);
      router.refresh();
    }
    setBusy(false);
  };

  const deleteFlavor = async (id: number) => {
    if (!confirm("Delete this flavor and all its steps?")) return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: e } = await supabase
      .from("humor_flavors")
      .delete()
      .eq("id", id);
    if (e) setError(e.message);
    else router.refresh();
    setBusy(false);
  };

  const duplicateFlavor = async () => {
    if (!dupTarget || !dupSlug.trim()) return;
    setBusy(true);
    setError("");
    const supabase = createClient();

    const { data: newFlavor, error: e1 } = await supabase
      .from("humor_flavors")
      .insert({
        slug: dupSlug.trim(),
        description: dupTarget.description,
      })
      .select("id")
      .single();

    if (e1 || !newFlavor) {
      setError(e1?.message || "Failed to create flavor");
      setBusy(false);
      return;
    }

    const { data: origSteps } = await supabase
      .from("humor_flavor_steps")
      .select(
        "order_by, humor_flavor_step_type_id, llm_model_id, llm_temperature, llm_system_prompt, llm_user_prompt, llm_input_type_id, llm_output_type_id, description"
      )
      .eq("humor_flavor_id", dupTarget.id)
      .order("order_by", { ascending: true });

    if (origSteps && origSteps.length > 0) {
      const copied = origSteps.map((s) => ({
        ...s,
        humor_flavor_id: newFlavor.id,
      }));
      const { error: e2 } = await supabase
        .from("humor_flavor_steps")
        .insert(copied);
      if (e2) {
        setError(e2.message);
        setBusy(false);
        return;
      }
    }

    setDupTarget(null);
    setDupSlug("");
    router.refresh();
    setBusy(false);
  };

  const startEdit = (f: Flavor) => {
    setEditing(f.id);
    setEditSlug(f.slug || "");
    setEditDesc(f.description || "");
  };

  return (
    <div className="space-y-4">
      {/* Search + Add */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Search flavors..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-4 py-2.5 text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent"
        />
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-xl transition-colors shadow-sm"
        >
          + New Flavor
        </button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Add form */}
      {showAdd && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Create New Flavor
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Slug (e.g. sarcastic-wit)"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={addFlavor}
              disabled={busy}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              Create
            </button>
            <button
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Duplicate modal */}
      {dupTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-6 w-full max-w-md mx-4 space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              Duplicate &ldquo;{dupTarget.slug}&rdquo;
            </h3>
            <input
              type="text"
              placeholder="New slug for the duplicate"
              value={dupSlug}
              onChange={(e) => setDupSlug(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDupTarget(null)}
                className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={duplicateFlavor}
                disabled={busy || !dupSlug.trim()}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg disabled:opacity-50"
              >
                Duplicate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flavors grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-slate-400 dark:text-slate-500">
          {flavors.length === 0
            ? "No flavors yet. Create one to get started."
            : "No flavors match your search."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((f) =>
            editing === f.id ? (
              <div
                key={f.id}
                className="bg-white dark:bg-slate-800 border-2 border-violet-500 rounded-xl p-5 space-y-3"
              >
                <input
                  type="text"
                  value={editSlug}
                  onChange={(e) => setEditSlug(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
                  placeholder="Slug"
                />
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
                  placeholder="Description"
                />
                <div className="flex gap-2">
                  <button
                    onClick={saveFlavor}
                    disabled={busy}
                    className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium rounded-lg disabled:opacity-50"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditing(null)}
                    className="px-3 py-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div
                key={f.id}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 hover:shadow-md transition-shadow group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {f.slug || "Untitled"}
                    </h3>
                    <span className="text-xs text-slate-400">ID: {f.id}</span>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300">
                    {f.step_count} step{f.step_count !== 1 ? "s" : ""}
                  </span>
                </div>
                {f.description && (
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">
                    {f.description}
                  </p>
                )}
                {f.created_datetime_utc && (
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">
                    {new Date(f.created_datetime_utc).toLocaleDateString()}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                  <Link
                    href={`/flavors/${f.id}/steps`}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                  >
                    Steps
                  </Link>
                  <Link
                    href={`/flavors/${f.id}/run`}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-900/50 transition-colors"
                  >
                    Run
                  </Link>
                  <Link
                    href={`/flavors/${f.id}/captions`}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors"
                  >
                    Captions
                  </Link>
                  <button
                    onClick={() => startEdit(f)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setDupTarget(f);
                      setDupSlug(`${f.slug}-copy`);
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                  >
                    Duplicate
                  </button>
                  <button
                    onClick={() => deleteFlavor(f.id)}
                    disabled={busy}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
