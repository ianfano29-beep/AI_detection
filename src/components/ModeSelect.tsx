import { MODES, problemsFor } from "../data/problems";
import type { Mode } from "../types";

function ModeIcon({ mode, className }: { mode: Mode; className?: string }) {
  switch (mode) {
    case "easy":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M13 2L4.5 13.5h6.5L9.5 22l9-12h-6.5L13 2z" />
        </svg>
      );
    case "moderate":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <rect x="9.5" y="9.5" width="5" height="5" rx="0.8" fill="currentColor" fillOpacity="0.2" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        </svg>
      );
    case "complex":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M19.14 12.94a7.96 7.96 0 0 0 .06-.94c0-.32-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.4 7.4 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.7 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.62-.06.94s.02.63.06.94L2.82 14.52a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.3.6.22l2.39-.96c.5.4 1.05.71 1.63.94l.36 2.54c.05.24.26.42.5.42h3.84c.24 0 .45-.18.5-.42l.36-2.54c.58-.23 1.12-.54 1.63-.94l2.39.96c.22.08.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z" />
        </svg>
      );
    case "extreme":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
          <path d="M12 9v4.5" />
          <circle cx="12" cy="17" r="0.6" fill="currentColor" />
        </svg>
      );
  }
}

export default function ModeSelect({ onPick }: { onPick: (m: Mode) => void }) {
  return (
    <section>
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Select a <span className="text-violet-400">mode</span>
        </h2>
        <p className="mt-2 text-sm text-slate-400 sm:text-base">
          Memorize the circuit, rebuild it on your breadboard, then submit.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        {MODES.map((m) => {
          const n = problemsFor(m.id).length;
          return (
            <button
              key={m.id}
              onClick={() => onPick(m.id)}
              className={`group flex items-center gap-4 rounded-2xl border p-5 text-left backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 focus:outline-none ${m.cardBg} ${m.border} ${m.hoverBorder} ${m.glow}`}
            >
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${m.iconBg} ${m.iconText}`}
              >
                <ModeIcon mode={m.id} className="h-7 w-7" />
              </div>

              <div className="min-w-0 flex-1">
                <div className={`text-[11px] font-bold uppercase tracking-widest ${m.text}`}>
                  {n} {n === 1 ? "problem" : "problems"}
                </div>
                <div className="mt-0.5 text-2xl font-bold tracking-tight text-white">
                  {m.label}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
                  {m.blurb}
                </p>
              </div>

              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`h-5 w-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1 ${m.chevronText}`}
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          );
        })}
      </div>
    </section>
  );
}
