import { useEffect, useRef, useState } from "react";
import { partLabel } from "../data/problems";
import type { Problem } from "../types";
import WordProblemCard from "./WordProblemCard";

export default function Build({
  problem,
  error,
  onSubmit,
}: {
  problem: Problem;
  error?: string;
  onSubmit: (photo: Blob) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camError, setCamError] = useState("");

  useEffect(() => {
    let stream: MediaStream | undefined;
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => setCamError("Camera unavailable. Allow camera access (needs HTTPS or localhost)."));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const submit = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob((b) => b && onSubmit(b), "image/jpeg", 0.92);
  };

  const hasWordProblem = !!problem.wordProblem;

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-emerald-300 sm:text-3xl">Build your circuit</h2>
          <p className="text-sm text-slate-400">
            Rebuild the circuit you saw. Hold the camera straight above the breadboard, then press Submit.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(problem.required).map(([cls, n]) => (
            <span key={cls} className="rounded-full border border-emerald-400/30 bg-white/[0.04] px-3 py-1 text-xs font-medium">
              {n}× {partLabel(cls)}
            </span>
          ))}
        </div>
      </div>

      {error && <p className="mb-4 rounded border border-red-400/50 bg-red-950/40 p-3 text-sm text-red-300">{error}</p>}

      <div className={hasWordProblem ? "grid items-stretch gap-6 lg:grid-cols-[1.15fr_1fr]" : "grid gap-4 md:grid-cols-[1fr_2fr]"}>
        <div className="flex flex-col justify-between gap-4">
          <div className="flex h-[58vh] min-h-[340px] items-center justify-center overflow-hidden rounded-2xl border border-emerald-400/40 bg-black">
            {camError ? (
              <p className="p-6 text-sm text-red-300">{camError}</p>
            ) : (
              <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-xl border border-emerald-400/20 bg-black/60 px-4 py-2.5 text-xs text-emerald-300/60">
              Reference hidden
            </span>
            <button
              onClick={submit}
              disabled={!!camError}
              className="rounded-xl bg-emerald-400 px-12 py-3.5 text-base font-bold text-emerald-950 transition hover:bg-emerald-300 disabled:opacity-40"
            >
              Submit
            </button>
          </div>
        </div>

        {problem.wordProblem && (
          <div className="h-[66vh] min-h-[380px] overflow-y-auto">
            <WordProblemCard mode={problem.mode} wordProblem={problem.wordProblem} spacious />
          </div>
        )}
      </div>
    </section>
  );
}
