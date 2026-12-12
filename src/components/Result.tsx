import { partLabel } from "../data/problems";
import { compareParts } from "../lib/circuit";
import type { CheckResponse, Problem } from "../types";

export default function Result({ problem, photo, res, onRetry, onMenu }:
  { problem: Problem; photo: string; res: CheckResponse; onRetry: () => void; onMenu: () => void }) {
  const isFreeCheck = Object.keys(problem.required).length === 0;
  const { rows, complete } = compareParts(problem.required, res.parts);

  return (
    <section className="space-y-6">
      <h2 className="text-2xl font-bold text-emerald-300">Result</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <img src={res.annotatedImage ?? photo} alt="Your circuit" className="w-full rounded-xl border border-emerald-400/40" />
        <div>
          <h3 className="mb-2 text-sm uppercase tracking-widest text-emerald-300/70">Step 1 · Components</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-emerald-100/50">
                <th>Part</th>
                {!isFreeCheck && <th>Needed</th>}
                <th>Found</th>
                {!isFreeCheck && <th />}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr className="border-t border-emerald-400/20">
                  <td colSpan={isFreeCheck ? 2 : 4} className="py-2 text-emerald-100/50">No components detected</td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.cls} className="border-t border-emerald-400/20">
                  <td className="py-2">{partLabel(r.cls)}</td>
                  {!isFreeCheck && <td>{r.need}</td>}
                  <td>{r.have}</td>
                  {!isFreeCheck && (
                    <td className={r.need === r.have ? "text-emerald-300" : "text-red-400"}>{r.need === r.have ? "✓" : r.have < r.need ? "missing" : "extra"}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-emerald-400/30 bg-black/40 p-5">
        <h3 className="mb-2 text-sm uppercase tracking-widest text-emerald-300/70">Step 2 · Circuit state</h3>
        {!isFreeCheck && !complete ? (
          <p className="text-red-300">Components are incomplete, so the open/closed check was skipped. Fix the parts above and try again.</p>
        ) : res.closed === true ? (
          <p className="text-3xl font-bold text-emerald-300">CLOSED CIRCUIT <span className="text-base font-normal text-emerald-100/60">· current can flow</span></p>
        ) : res.closed === false ? (
          <p className="text-3xl font-bold text-red-400">OPEN CIRCUIT <span className="text-base font-normal text-emerald-100/60">· the loop is broken</span></p>
        ) : (
          <p className="text-yellow-300">Could not determine the circuit state. Retake the photo from straight above.</p>
        )}
      </div>

      <div className="flex gap-3">
        <button onClick={onRetry} className="rounded-xl bg-emerald-400 px-6 py-3 font-bold text-emerald-950 hover:bg-emerald-300">Try again</button>
        <button onClick={onMenu} className="rounded-xl border border-emerald-400/50 px-6 py-3 text-emerald-300 hover:bg-emerald-400/10">Back to menu</button>
      </div>
    </section>
  );
}
