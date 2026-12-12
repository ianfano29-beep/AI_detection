import { useRef, useState } from "react";
import type { CheckResponse, Mode, Problem } from "./types";
import { checkCircuit } from "./lib/circuit";
import ModeSelect from "./components/ModeSelect";
import CircuitSelect from "./components/CircuitSelect";
import Memorize from "./components/Memorize";
import Build from "./components/Build";
import DemoUpload from "./components/DemoUpload";
import Result from "./components/Result";

type Screen =
  | { name: "mode" }
  | { name: "circuit"; mode: Mode }
  | { name: "memorize"; problem: Problem }
  | { name: "build"; problem: Problem; error?: string }
  | { name: "demo"; error?: string }
  | { name: "checking" }
  | { name: "result"; problem: Problem; photo: string; res: CheckResponse };

function BackgroundDecor() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {/* Subtle PCB circuit traces on left & right edges */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.14]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="trace-l" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="trace-r" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Top-left traces */}
        <g stroke="url(#trace-l)" strokeWidth="1.2" fill="none">
          <path d="M0 120 H80 L110 150 H190" />
          <path d="M0 155 H55 L95 195 H150" />
          <path d="M0 420 H70 L105 385 H165" />
          <circle cx="190" cy="150" r="3" fill="#38bdf8" />
          <circle cx="150" cy="195" r="2.5" fill="#38bdf8" />
          <circle cx="165" cy="385" r="2.5" fill="#38bdf8" />
        </g>
        {/* Right-side traces */}
        <g stroke="url(#trace-r)" strokeWidth="1.2" fill="none">
          <path d="M100% 90 Hcalc(100% - 90px) Lcalc(100% - 130px) 130 Hcalc(100% - 210px)" />
          <path d="M100% 135 Hcalc(100% - 60px) Lcalc(100% - 95px) 170 Hcalc(100% - 160px)" />
          <path d="M100% 340 Hcalc(100% - 85px) Lcalc(100% - 125px) 300 Hcalc(100% - 190px)" />
        </g>
      </svg>

      {/* Bottom-left subtle tech accent */}
      <div className="absolute -bottom-6 -left-6 h-36 w-72 rounded-tr-3xl bg-gradient-to-tr from-violet-600/20 via-cyan-500/10 to-transparent blur-2xl" />
      <div className="absolute bottom-3 left-6 flex items-center gap-1.5 opacity-60">
        <span className="h-2.5 w-10 -skew-x-30 rounded-xs bg-violet-500/70" />
        <span className="h-2.5 w-3 -skew-x-30 rounded-xs bg-cyan-400/70" />
      </div>

      {/* Bottom-right subtle tech accent */}
      <div className="absolute -bottom-6 -right-6 h-36 w-72 rounded-tl-3xl bg-gradient-to-tl from-indigo-600/20 via-violet-500/15 to-transparent blur-2xl" />
      <div className="absolute bottom-3 right-6 flex items-center gap-1.5 opacity-60">
        <span className="h-2.5 w-3 -skew-x-30 rounded-xs bg-indigo-400/70" />
        <span className="h-2.5 w-10 -skew-x-30 rounded-xs bg-violet-500/70" />
      </div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: "mode" });
  const trainerClicks = useRef(0);
  const trainerTimer = useRef<number | undefined>(undefined);

  const handleTrainerClick = () => {
    trainerClicks.current += 1;
    window.clearTimeout(trainerTimer.current);
    if (trainerClicks.current >= 5) {
      trainerClicks.current = 0;
      setScreen({ name: "demo" });
      return;
    }
    trainerTimer.current = window.setTimeout(() => {
      trainerClicks.current = 0;
    }, 2000);
  };

  const submit = async (problem: Problem, blob: Blob, fromDemo = false) => {
    const photo = URL.createObjectURL(blob);
    setScreen({ name: "checking" });
    try {
      const res = await checkCircuit(blob, problem.id, problem.required);
      setScreen({ name: "result", problem, photo, res });
    } catch (e) {
      const error = e instanceof Error ? e.message : "Check failed";
      setScreen(fromDemo ? { name: "demo", error } : { name: "build", problem, error });
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-100">
      <BackgroundDecor />

      {/* Top Header Bar */}
      <header className="relative z-10 border-b border-white/10 bg-[#070b18]/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3.5">
            {/* Purple Chip / Logic Gate Logo */}
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/40 bg-violet-500/10 shadow-[0_0_18px_rgba(168,85,247,0.3)]">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#a855f7"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="6" y="6" width="12" height="12" rx="2" />
                <path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3" />
                <path d="M10 9.5v5l4.5-2.5-4.5-2.5z" fill="#a855f7" fillOpacity="0.25" />
              </svg>
            </div>

            <div className="h-5 w-px bg-white/20" />

            <h1 className="text-lg font-extrabold italic tracking-wider text-white sm:text-xl">
              CIRCUITLAB{" "}
              <span
                onClick={handleTrainerClick}
                className="select-none text-violet-400 drop-shadow-[0_0_10px_rgba(167,139,250,0.45)]"
              >
                TRAINER
              </span>
            </h1>
          </div>

          {(screen.name === "circuit" || screen.name === "memorize" || screen.name === "build") && (
            <button
              onClick={() =>
                setScreen(
                  screen.name === "circuit"
                    ? { name: "mode" }
                    : { name: "circuit", mode: screen.problem.mode }
                )
              }
              className="group flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-sm font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-transform group-hover:-translate-x-0.5"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              {screen.name === "circuit" ? "Back to modes" : "Back to circuits"}
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-7xl px-6 py-6">
        {screen.name === "mode" && (
          <ModeSelect onPick={(mode) => setScreen({ name: "circuit", mode })} />
        )}
        {screen.name === "circuit" && (
          <CircuitSelect
            mode={screen.mode}
            onPick={(problem) => setScreen({ name: "memorize", problem })}
          />
        )}
        {screen.name === "memorize" && (
          <Memorize
            key={screen.problem.id}
            problem={screen.problem}
            onDone={() => setScreen({ name: "build", problem: screen.problem })}
          />
        )}
        {screen.name === "build" && (
          <Build
            problem={screen.problem}
            error={screen.error}
            onSubmit={(b) => submit(screen.problem, b)}
          />
        )}
        {screen.name === "demo" && (
          <DemoUpload
            error={screen.error}
            onBack={() => setScreen({ name: "mode" })}
            onSubmit={(p, b) => submit(p, b, true)}
          />
        )}
        {screen.name === "checking" && (
          <div className="py-24 text-center text-xl text-cyan-300">Scanning traces…</div>
        )}
        {screen.name === "result" && (
          <Result
            problem={screen.problem}
            photo={screen.photo}
            res={screen.res}
            onRetry={() =>
              setScreen(
                screen.problem.id === "demo-free"
                  ? { name: "demo" }
                  : { name: "memorize", problem: screen.problem }
              )
            }
            onMenu={() => setScreen({ name: "mode" })}
          />
        )}
      </main>
    </div>
  );
}
