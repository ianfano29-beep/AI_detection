import { useState } from "react";
import { PROBLEMS } from "../data/problems";
import type { Problem } from "../types";

const FREE_PROBLEM: Problem = {
  id: "demo-free",
  mode: "easy",
  number: 0,
  title: "Free check",
  image: "",
  required: {},
};

export default function DemoUpload({
  error,
  onSubmit,
  onBack,
}: {
  error?: string;
  onSubmit: (problem: Problem, file: Blob) => void;
  onBack: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string>("demo-free");

  const handleFile = (f: File | null) => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : "");
  };

  const submit = () => {
    if (!file) return;
    const problem = PROBLEMS.find((p) => p.id === selectedId) ?? FREE_PROBLEM;
    onSubmit(problem, file);
  };

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-yellow-300">Demo Mode · Image Upload</h2>
          <p className="text-sm text-emerald-100/60">
            Upload a breadboard photo to test detection and open/closed circuit analysis without building live.
          </p>
        </div>
        <button
          onClick={onBack}
          className="rounded-xl border border-emerald-400/50 px-4 py-2 text-sm text-emerald-300 hover:bg-emerald-400/10"
        >
          Back
        </button>
      </div>

      <div className="space-y-2">
        <label className="block text-xs uppercase tracking-widest text-emerald-300/70">
          Compare against
        </label>
        {error && <p className="rounded border border-red-400/50 bg-red-950/40 p-3 text-sm text-red-300">{error}</p>}
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full rounded-xl border border-emerald-400/40 bg-black/60 px-4 py-3 text-sm text-emerald-100 focus:border-emerald-300 focus:outline-none md:w-96"
        >
          <option value="demo-free">Free check (any circuit)</option>
          {PROBLEMS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.mode.toUpperCase()} · {p.title}
            </option>
          ))}
        </select>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-400/40 bg-black/40 p-8 text-center transition hover:border-emerald-300">
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
        {preview ? (
          <img src={preview} alt="Uploaded preview" className="max-h-80 rounded-lg object-contain" />
        ) : (
          <div className="space-y-1">
            <p className="text-base font-semibold text-emerald-300">Click to choose an image</p>
            <p className="text-xs text-emerald-100/50">PNG, JPG, or WEBP</p>
          </div>
        )}
      </label>

      <div className="flex gap-3">
        <button
          onClick={submit}
          disabled={!file}
          className="rounded-xl bg-yellow-300 px-8 py-3 font-bold text-emerald-950 transition hover:bg-yellow-200 disabled:opacity-40"
        >
          Analyze Image
        </button>
        {file && (
          <button
            onClick={() => handleFile(null)}
            className="rounded-xl border border-emerald-400/40 px-5 py-3 text-sm text-emerald-300 hover:bg-emerald-400/10"
          >
            Clear
          </button>
        )}
      </div>
    </section>
  );
}
