"use client";

import { useState, useRef } from "react";

interface Step {
  id: number;
  order_by: number | null;
  description: string | null;
  llm_system_prompt: string | null;
  llm_user_prompt: string | null;
}

interface PipelineStep {
  step: string;
  status: "success" | "error";
  detail: string;
  durationMs: number;
}

export default function PipelineRunner({
  flavorId,
  flavorSlug,
  steps,
}: {
  flavorId: number;
  flavorSlug: string;
  steps: Step[];
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string | null>(null);
  const [additionalContext, setAdditionalContext] = useState("");
  const [running, setRunning] = useState(false);
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStep[]>([]);
  const [captions, setCaptions] = useState<unknown[]>([]);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (file: File) => {
    if (file.type === "image/heic" || file.name.toLowerCase().endsWith(".heic")) {
      alert("HEIC format is not supported. Please use JPG, PNG, or WebP.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    setImageMime(file.type);
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setImagePreview(dataUrl);
      setImageBase64(dataUrl.split(",")[1]);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const run = async () => {
    if (!imageBase64 || !imageMime) return;
    setRunning(true);
    setPipelineSteps([]);
    setCaptions([]);

    try {
      const resp = await fetch("/api/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flavorId,
          imageBase64,
          imageMime,
          imageAdditionalContext: additionalContext || undefined,
        }),
      });
      const data = await resp.json();
      setPipelineSteps(data.steps || []);
      setCaptions(data.captions || []);
    } catch (err) {
      setPipelineSteps([
        {
          step: "Network error",
          status: "error",
          detail: err instanceof Error ? err.message : String(err),
          durationMs: 0,
        },
      ]);
    }

    setRunning(false);
  };

  return (
    <div className="space-y-6">
      {/* Pipeline steps overview */}
      {steps.length > 0 && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Pipeline Steps ({steps.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {steps.map((s, i) => (
              <div
                key={s.id}
                className="flex items-center gap-2 text-xs bg-slate-50 dark:bg-slate-700 rounded-lg px-3 py-2"
              >
                <span className="w-5 h-5 flex items-center justify-center rounded bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 text-xs font-bold">
                  {s.order_by ?? i + 1}
                </span>
                <span className="text-slate-600 dark:text-slate-300 max-w-[200px] truncate">
                  {s.description || s.llm_system_prompt?.slice(0, 50) || "Step"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Image upload */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          dragOver
            ? "border-violet-500 bg-violet-50 dark:bg-violet-900/20"
            : "border-slate-300 dark:border-slate-600 hover:border-violet-400 dark:hover:border-violet-500"
        }`}
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
          className="hidden"
        />
        {imagePreview ? (
          <div className="space-y-3">
            <img
              src={imagePreview}
              alt="Preview"
              className="max-h-64 mx-auto rounded-lg"
            />
            <p className="text-xs text-slate-400">Click or drag to replace</p>
          </div>
        ) : (
          <div className="space-y-2">
            <svg
              className="w-10 h-10 mx-auto text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z"
              />
            </svg>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Click or drag an image to upload
            </p>
            <p className="text-xs text-slate-400">JPG, PNG, WebP supported</p>
          </div>
        )}
      </div>

      {/* Additional context */}
      <textarea
        rows={2}
        placeholder="Additional context (optional)..."
        value={additionalContext}
        onChange={(e) => setAdditionalContext(e.target.value)}
        className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-4 py-3 text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent"
      />

      {/* Run button */}
      <button
        onClick={run}
        disabled={running || !imageBase64}
        className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-semibold rounded-xl transition-colors shadow-sm disabled:cursor-not-allowed"
      >
        {running ? (
          <span className="flex items-center justify-center gap-2">
            <svg
              className="animate-spin w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Running Pipeline...
          </span>
        ) : (
          `Generate Captions with "${flavorSlug}"`
        )}
      </button>

      {/* Pipeline progress */}
      {pipelineSteps.length > 0 && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Pipeline Progress
          </h3>
          <div className="space-y-2">
            {pipelineSteps.map((ps, i) => (
              <div
                key={i}
                className={`flex items-start gap-3 p-3 rounded-lg text-sm ${
                  ps.status === "success"
                    ? "bg-emerald-50 dark:bg-emerald-900/20"
                    : "bg-red-50 dark:bg-red-900/20"
                }`}
              >
                <span
                  className={`mt-0.5 shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                    ps.status === "success"
                      ? "bg-emerald-500 text-white"
                      : "bg-red-500 text-white"
                  }`}
                >
                  {ps.status === "success" ? "\u2713" : "!"}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-900 dark:text-white">
                      {ps.step}
                    </span>
                    <span className="text-xs text-slate-400">
                      {ps.durationMs}ms
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-all">
                    {ps.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Captions */}
      {captions.length > 0 && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Generated Captions ({captions.length})
          </h3>
          <div className="space-y-2">
            {captions.map((c, i) => (
              <div
                key={i}
                className="flex gap-3 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg"
              >
                <span className="text-sm font-bold text-violet-600 dark:text-violet-400 shrink-0">
                  {i + 1}.
                </span>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {typeof c === "string"
                    ? c
                    : typeof c === "object" && c !== null
                      ? JSON.stringify(c)
                      : String(c)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
