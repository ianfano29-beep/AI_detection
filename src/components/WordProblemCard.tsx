import { MODES } from "../data/problems";
import type { Mode, WordProblem } from "../types";

export default function WordProblemCard({
  mode,
  wordProblem,
  spacious = false,
}: {
  mode: Mode;
  wordProblem: WordProblem;
  spacious?: boolean;
}) {
  const theme = MODES.find((m) => m.id === mode);
  const accentText = theme?.text ?? "text-cyan-400";
  const accentBorder = theme?.border ?? "border-cyan-400/35";

  return (
    <div
      className={`flex h-full flex-col justify-between rounded-2xl border ${accentBorder} bg-[#0a1122]/85 backdrop-blur-md ${
        spacious ? "p-6 sm:p-8" : "p-5"
      }`}
    >
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <span
            className={`rounded-md bg-white/[0.06] px-2.5 py-1 text-xs font-bold uppercase tracking-widest ${accentText}`}
          >
            Word Problem
          </span>
          <h3 className={`font-bold text-white ${spacious ? "text-xl sm:text-2xl" : "text-lg"}`}>
            {wordProblem.title}
          </h3>
        </div>

        <div
          className={`space-y-3.5 leading-relaxed text-slate-300 ${
            spacious ? "text-base sm:text-lg" : "text-sm sm:text-base"
          }`}
        >
          {wordProblem.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          {wordProblem.items && wordProblem.items.length > 0 && (
            <div className="pt-1">
              {wordProblem.itemsLabel && (
                <p className="mb-2 font-semibold text-slate-200">{wordProblem.itemsLabel}</p>
              )}
              <ul className="grid gap-1.5 pl-5 text-slate-300 sm:grid-cols-2">
                {wordProblem.items.map((item, i) => (
                  <li key={i} className="list-disc">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {wordProblem.questions && wordProblem.questions.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              {wordProblem.questionsLabel && (
                <p className={`mb-2 text-xs font-bold uppercase tracking-wider ${accentText}`}>
                  {wordProblem.questionsLabel}
                </p>
              )}
              <ul className="space-y-2 text-slate-200">
                {wordProblem.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          )}

          {wordProblem.note && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm font-medium text-amber-200 sm:text-base">
              <span className="font-bold text-amber-300">Note:</span> {wordProblem.note}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
