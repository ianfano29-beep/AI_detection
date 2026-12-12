import { MODES, partLabel, problemsFor } from "../data/problems";
import type { Mode, Problem } from "../types";

function PartIcon({ cls }: { cls: string }) {
  switch (cls) {
    case "Wire":
      return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5 text-slate-400">
          <path d="M2 8h3c1 0 1.5-3 3-3s2 6 3 6 1.5-3 3-3" strokeLinecap="round" />
          <circle cx="2" cy="8" r="1.2" fill="currentColor" />
          <circle cx="14" cy="8" r="1.2" fill="currentColor" />
        </svg>
      );
    case "Resistor":
      return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5 text-slate-400">
          <path d="M1 8h2.5l1-3 2 6 2-6 2 6 1-3H15" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "Leds":
      return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" className="h-3.5 w-3.5 text-slate-400">
          <path d="M8 2a3.5 3.5 0 0 0-2 6.4V11h4V8.4A3.5 3.5 0 0 0 8 2Z" />
          <path d="M6.5 13h3" strokeLinecap="round" />
        </svg>
      );
    case "Capacitor":
      return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5 text-slate-400">
          <path d="M2 8h4.5M9.5 8H14M6.5 4v8M9.5 4v8" strokeLinecap="round" />
        </svg>
      );
    case "Diode":
      return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" className="h-3.5 w-3.5 text-slate-400">
          <path d="M2 8h3.5M10.5 8H14M5.5 4.5v7L10.5 8l-5-3.5ZM10.5 4.5v7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" className="h-3.5 w-3.5 text-slate-400">
          <circle cx="8" cy="8" r="5" />
          <path d="M6 6v4M6 8l3.5-2.5M6 8l3.5 2.5" strokeLinecap="round" />
        </svg>
      );
  }
}

function CircuitSchematic({ problem }: { problem: Problem }) {
  const leds = problem.required.Leds ?? 1;
  const hasExtra =
    (problem.required.Transistor ?? 0) > 0 ||
    (problem.required.Capacitor ?? 0) > 0 ||
    (problem.required.Diode ?? 0) > 0;
  const showSource = problem.number > 1 || leds > 1 || hasExtra;

  return (
    <svg
      viewBox="0 0 110 68"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-14 w-24 shrink-0 text-slate-200/90 transition-colors group-hover:text-white"
    >
      {/* Left rail: either ground-to-top or battery source */}
      {showSource ? (
        <>
          <path d="M18 14v13" />
          <path d="M11 27h14" />
          <path d="M14.5 31h7" />
          <path d="M11 35h14" />
          <path d="M14.5 39h7" />
          <path d="M18 39v15" />
          {/* Ground symbol */}
          <path d="M12 54h12M14.5 57.5h7M16.5 61h3" />
        </>
      ) : (
        <>
          <path d="M18 14v40" />
          <path d="M12 54h12" />
        </>
      )}

      {/* Top wire + resistor zigzag */}
      <path d="M18 14h18l3-5 4 10 4-10 4 10 4-10 3 5h22" />

      {/* Right branch: LED diode symbol + ground */}
      <path d="M80 14v12" />
      <polygon points="73,26 87,26 80,38" fill="none" />
      <path d="M73 38h14" />
      {/* LED light rays */}
      <path d="M89 23l4-4M92 28l4-4" strokeWidth="1.2" />
      <path d="M80 38v16" />
      <path d="M74 54h12M76.5 57.5h7" />

      {/* Optional parallel branch for multi-LED / complex circuits */}
      {(leds >= 2 || hasExtra) && (
        <g opacity="0.85">
          <path d="M56 14v13" />
          <circle cx="56" cy="33" r="6" />
          <path d="M53.5 30.5l5 5M58.5 30.5l-5 5" strokeWidth="1.1" />
          <path d="M56 39v15" />
          <path d="M51 54h10" />
        </g>
      )}
    </svg>
  );
}

export default function CircuitSelect({
  mode,
  onPick,
}: {
  mode: Mode;
  onPick: (p: Problem) => void;
}) {
  const info = MODES.find((m) => m.id === mode)!;
  const problems = problemsFor(mode);

  return (
    <section>
      <h2 className="mb-7 text-3xl font-bold tracking-tight text-white sm:text-4xl">
        <span className={info.text}>{info.label}:</span> choose a circuit
      </h2>

      <div className="grid gap-4 md:grid-cols-2 md:gap-5">
        {problems.map((p) => (
          <button
            key={p.id}
            onClick={() => onPick(p)}
            className={`group flex items-center gap-4 rounded-2xl border border-white/10 bg-[#0a1122]/85 p-5 text-left backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 focus:outline-none ${info.hoverBorder} ${info.glow}`}
          >
            <CircuitSchematic problem={p} />

            <div className="min-w-0 flex-1">
              <div className="text-lg font-bold tracking-tight text-white">
                {p.title}
              </div>
              {p.wordProblem && (
                <div className={`mt-0.5 truncate text-xs font-medium ${info.text}`}>
                  {p.wordProblem.title}
                </div>
              )}

              <div className="mt-2.5 flex flex-wrap gap-2">
                {Object.entries(p.required).map(([cls, n]) => (
                  <span
                    key={cls}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-300"
                  >
                    <PartIcon cls={cls} />
                    <span>
                      {n}x {partLabel(cls)}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-5 w-5 shrink-0 text-slate-400 transition-all duration-200 group-hover:translate-x-1 ${info.chevronText}`}
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        ))}
      </div>
    </section>
  );
}
