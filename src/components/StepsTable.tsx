"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

interface Step {
  id: number;
  created_datetime_utc: string | null;
  humor_flavor_id: number;
  llm_temperature: number | null;
  order_by: number | null;
  llm_input_type_id: number | null;
  llm_output_type_id: number | null;
  llm_model_id: number | null;
  humor_flavor_step_type_id: number | null;
  llm_system_prompt: string | null;
  llm_user_prompt: string | null;
  description: string | null;
}

interface Lookup {
  id: number;
  name?: string;
  slug?: string;
  description?: string;
}

interface Props {
  steps: Step[];
  flavorId: number;
  flavorSlug: string;
  models: Lookup[];
  stepTypes: Lookup[];
  inputTypes: Lookup[];
  outputTypes: Lookup[];
}

const empty = {
  order_by: 1,
  humor_flavor_step_type_id: null as number | null,
  llm_model_id: null as number | null,
  llm_input_type_id: null as number | null,
  llm_output_type_id: null as number | null,
  llm_temperature: 0.7,
  llm_system_prompt: "",
  llm_user_prompt: "",
  description: "",
};

export default function StepsTable({
  steps,
  flavorId,
  models,
  stepTypes,
  inputTypes,
  outputTypes,
}: Props) {
  const router = useRouter();
  const [showAdd, setShowAdd] = useState(false);
  const [newData, setNewData] = useState({ ...empty });
  const [editing, setEditing] = useState<number | null>(null);
  const [editData, setEditData] = useState({ ...empty });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const addStep = async () => {
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: e } = await supabase.from("humor_flavor_steps").insert({
      humor_flavor_id: flavorId,
      order_by: newData.order_by,
      humor_flavor_step_type_id: newData.humor_flavor_step_type_id,
      llm_model_id: newData.llm_model_id,
      llm_input_type_id: newData.llm_input_type_id,
      llm_output_type_id: newData.llm_output_type_id,
      llm_temperature: newData.llm_temperature,
      llm_system_prompt: newData.llm_system_prompt || null,
      llm_user_prompt: newData.llm_user_prompt || null,
      description: newData.description || null,
    });
    if (e) setError(e.message);
    else {
      setNewData({ ...empty, order_by: steps.length + 2 });
      setShowAdd(false);
      router.refresh();
    }
    setBusy(false);
  };

  const saveStep = async () => {
    if (editing === null) return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: e } = await supabase
      .from("humor_flavor_steps")
      .update({
        order_by: editData.order_by,
        humor_flavor_step_type_id: editData.humor_flavor_step_type_id,
        llm_model_id: editData.llm_model_id,
        llm_input_type_id: editData.llm_input_type_id,
        llm_output_type_id: editData.llm_output_type_id,
        llm_temperature: editData.llm_temperature,
        llm_system_prompt: editData.llm_system_prompt || null,
        llm_user_prompt: editData.llm_user_prompt || null,
        description: editData.description || null,
      })
      .eq("id", editing);
    if (e) setError(e.message);
    else {
      setEditing(null);
      router.refresh();
    }
    setBusy(false);
  };

  const deleteStep = async (id: number) => {
    if (!confirm("Delete this step?")) return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: e } = await supabase
      .from("humor_flavor_steps")
      .delete()
      .eq("id", id);
    if (e) setError(e.message);
    else router.refresh();
    setBusy(false);
  };

  const moveStep = async (stepId: number, direction: "up" | "down") => {
    const idx = steps.findIndex((s) => s.id === stepId);
    if (idx < 0) return;
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= steps.length) return;

    setBusy(true);
    setError("");
    const supabase = createClient();
    const a = steps[idx];
    const b = steps[swapIdx];

    const [r1, r2] = await Promise.all([
      supabase
        .from("humor_flavor_steps")
        .update({ order_by: b.order_by })
        .eq("id", a.id),
      supabase
        .from("humor_flavor_steps")
        .update({ order_by: a.order_by })
        .eq("id", b.id),
    ]);

    if (r1.error || r2.error) {
      setError(r1.error?.message || r2.error?.message || "Reorder failed");
    } else {
      router.refresh();
    }
    setBusy(false);
  };

  const startEdit = (s: Step) => {
    setEditing(s.id);
    setEditData({
      order_by: s.order_by ?? 1,
      humor_flavor_step_type_id: s.humor_flavor_step_type_id,
      llm_model_id: s.llm_model_id,
      llm_input_type_id: s.llm_input_type_id,
      llm_output_type_id: s.llm_output_type_id,
      llm_temperature: s.llm_temperature ?? 0.7,
      llm_system_prompt: s.llm_system_prompt || "",
      llm_user_prompt: s.llm_user_prompt || "",
      description: s.description || "",
    });
  };

  const lookupName = (list: Lookup[], id: number | null) => {
    if (id === null) return "—";
    const item = list.find((l) => l.id === id);
    return item?.name || item?.slug || `#${id}`;
  };

  const renderForm = (
    data: typeof empty,
    setData: (d: typeof empty) => void,
    onSave: () => void,
    onCancel: () => void,
    label: string
  ) => (
    <div className="bg-white dark:bg-slate-800 border-2 border-violet-500 rounded-xl p-5 space-y-4">
      <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
        {label}
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Order
          </label>
          <input
            type="number"
            value={data.order_by}
            onChange={(e) =>
              setData({ ...data, order_by: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Step Type
          </label>
          <select
            value={data.humor_flavor_step_type_id ?? ""}
            onChange={(e) =>
              setData({
                ...data,
                humor_flavor_step_type_id: e.target.value
                  ? Number(e.target.value)
                  : null,
              })
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
          >
            <option value="">Select...</option>
            {stepTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.slug}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            LLM Model
          </label>
          <select
            value={data.llm_model_id ?? ""}
            onChange={(e) =>
              setData({
                ...data,
                llm_model_id: e.target.value ? Number(e.target.value) : null,
              })
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
          >
            <option value="">Select...</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Input Type
          </label>
          <select
            value={data.llm_input_type_id ?? ""}
            onChange={(e) =>
              setData({
                ...data,
                llm_input_type_id: e.target.value
                  ? Number(e.target.value)
                  : null,
              })
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
          >
            <option value="">Select...</option>
            {inputTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.slug}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Output Type
          </label>
          <select
            value={data.llm_output_type_id ?? ""}
            onChange={(e) =>
              setData({
                ...data,
                llm_output_type_id: e.target.value
                  ? Number(e.target.value)
                  : null,
              })
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
          >
            <option value="">Select...</option>
            {outputTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.slug}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
            Temperature
          </label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="2"
            value={data.llm_temperature}
            onChange={(e) =>
              setData({ ...data, llm_temperature: Number(e.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
          Description
        </label>
        <input
          type="text"
          value={data.description}
          onChange={(e) => setData({ ...data, description: e.target.value })}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
          System Prompt
        </label>
        <textarea
          rows={3}
          value={data.llm_system_prompt}
          onChange={(e) =>
            setData({ ...data, llm_system_prompt: e.target.value })
          }
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm font-mono"
        />
      </div>
      <div>
        <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
          User Prompt
        </label>
        <textarea
          rows={3}
          value={data.llm_user_prompt}
          onChange={(e) =>
            setData({ ...data, llm_user_prompt: e.target.value })
          }
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white px-3 py-2 text-sm font-mono"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={onSave}
          disabled={busy}
          className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
        >
          Save
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm rounded-lg transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => {
            setNewData({ ...empty, order_by: steps.length + 1 });
            setShowAdd(!showAdd);
          }}
          className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium rounded-xl transition-colors shadow-sm"
        >
          + Add Step
        </button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {showAdd &&
        renderForm(
          newData,
          setNewData,
          addStep,
          () => setShowAdd(false),
          "Add New Step"
        )}

      {steps.length === 0 && !showAdd ? (
        <div className="text-center py-12 text-slate-400 dark:text-slate-500">
          No steps yet. Add one to build the pipeline.
        </div>
      ) : (
        <div className="space-y-3">
          {steps.map((s, i) =>
            editing === s.id ? (
              <div key={s.id}>
                {renderForm(
                  editData,
                  setEditData,
                  saveStep,
                  () => setEditing(null),
                  `Edit Step #${s.order_by}`
                )}
              </div>
            ) : (
              <div
                key={s.id}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 flex flex-col lg:flex-row lg:items-start gap-4"
              >
                {/* Order badge + arrows */}
                <div className="flex lg:flex-col items-center gap-1 lg:gap-0.5 shrink-0">
                  <button
                    onClick={() => moveStep(s.id, "up")}
                    disabled={i === 0 || busy}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 text-slate-500 dark:text-slate-400"
                    title="Move up"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 15l7-7 7 7"
                      />
                    </svg>
                  </button>
                  <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 text-sm font-bold">
                    {s.order_by}
                  </span>
                  <button
                    onClick={() => moveStep(s.id, "down")}
                    disabled={i === steps.length - 1 || busy}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 text-slate-500 dark:text-slate-400"
                    title="Move down"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      {lookupName(stepTypes, s.humor_flavor_step_type_id)}
                    </span>
                    <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      {lookupName(models, s.llm_model_id)}
                    </span>
                    <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      In: {lookupName(inputTypes, s.llm_input_type_id)}
                    </span>
                    <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      Out: {lookupName(outputTypes, s.llm_output_type_id)}
                    </span>
                    <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      Temp: {s.llm_temperature ?? "—"}
                    </span>
                  </div>
                  {s.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {s.description}
                    </p>
                  )}
                  {s.llm_system_prompt && (
                    <div>
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        System:
                      </span>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono bg-slate-50 dark:bg-slate-900 rounded p-2 mt-0.5 whitespace-pre-wrap line-clamp-3">
                        {s.llm_system_prompt}
                      </p>
                    </div>
                  )}
                  {s.llm_user_prompt && (
                    <div>
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        User:
                      </span>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono bg-slate-50 dark:bg-slate-900 rounded p-2 mt-0.5 whitespace-pre-wrap line-clamp-3">
                        {s.llm_user_prompt}
                      </p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex lg:flex-col gap-2 shrink-0">
                  <button
                    onClick={() => startEdit(s)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => deleteStep(s.id)}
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
