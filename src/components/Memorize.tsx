import { useEffect, useRef, useState } from "react";
import type { Problem } from "../types";
import { MEMORIZE_SECONDS } from "../lib/circuit";
import WordProblemCard from "./WordProblemCard";

export default function Memorize({ problem, onDone }: { problem: Problem; onDone: () => void }) {
  const [left, setLeft] = useState(MEMORIZE_SECONDS);
  const [missing, setMissing] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (left <= 0) {
      const t = setTimeout(() => done.current(), 1500); // image stays black for a moment, then build
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const over = left <= 0;
  const hasWordProblem = !!problem.wordProblem;

  return (
    <section>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-2xl font-bold text-emerald-300 sm:text-3xl">Memorize this circuit</h2>
        <div className={`text-4xl font-bold tabular-nums sm:text-5xl ${left <= 5 ? "text-red-400" : "text-yellow-300"}`}>
          {left}s
        </div>
      </div>
      <div className="mb-5 h-2.5 overflow-hidden rounded-full bg-emerald-950">
        <div
          className="h-full bg-emerald-400 transition-all duration-1000 ease-linear"
          style={{ width: `${(left / MEMORIZE_SECONDS) * 100}%` }}
        />
      </div>

      <div className={hasWordProblem ? "grid items-stretch gap-6 lg:grid-cols-[1.15fr_1fr]" : ""}>
        <div className="flex h-[68vh] min-h-[380px] w-full items-center justify-center overflow-hidden rounded-2xl border border-emerald-400/40 bg-black p-2">
          {over ? (
            <p className="text-lg text-emerald-300/70">Image hidden. Get ready to build…</p>
          ) : missing ? (
            <p className="px-4 text-center text-sm text-red-300">
              Image not found. Put it at <code>public{problem.image}</code>
            </p>
          ) : (
            <img
              src={problem.image}
              alt={problem.title}
              onError={() => setMissing(true)}
              className="h-full w-full object-contain"
            />
          )}
        </div>

        {problem.wordProblem && (
          <div className="h-[68vh] min-h-[380px] overflow-y-auto">
            <WordProblemCard mode={problem.mode} wordProblem={problem.wordProblem} spacious />
          </div>
        )}
      </div>
    </section>
  );
}
