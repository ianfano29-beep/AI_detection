import type { CheckResponse, PartCounts } from "../types";

export const MEMORIZE_SECONDS = 3;

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export function compareParts(required: PartCounts, found: PartCounts) {
  const classes = Array.from(new Set([...Object.keys(required), ...Object.keys(found)]));
  const rows = classes.map((cls) => ({ cls, need: required[cls] ?? 0, have: found[cls] ?? 0 }));
  return { rows, complete: rows.every((r) => r.need === r.have) };
}

export async function checkCircuit(photo: Blob, problemId: string, required: PartCounts): Promise<CheckResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 1500));
    const parts = { ...required };
    const first = Object.keys(parts)[0];
    if (first && Math.random() < 0.3) parts[first] = Math.max(0, parts[first] - 1);
    return { parts, closed: Math.random() < 0.5 };
  }
  const body = new FormData();
  body.append("image", photo, "capture.jpg");
  body.append("problem_id", problemId);
  const res = await fetch(`${API_URL}/api/check`, { method: "POST", body });
  if (!res.ok) throw new Error(`Server error ${res.status}`);
  return (await res.json()) as CheckResponse;
}
