export type Mode = "easy" | "moderate" | "complex" | "extreme";

/** Part counts keyed by Roboflow class name, e.g. { Wire: 2, Resistor: 1, Leds: 1 } */
export type PartCounts = Record<string, number>;

export interface WordProblem {
  title: string;
  paragraphs: string[];
  itemsLabel?: string;
  items?: string[];
  questionsLabel?: string;
  questions?: string[];
  note?: string;
}

export interface Problem {
  id: string;
  mode: Mode;
  number: number;
  title: string;
  image: string;
  required: PartCounts;
  wordProblem?: WordProblem;
}

/** What the Python server must return from POST /api/check */
export interface CheckResponse {
  parts: PartCounts;          // parts detected in the photo
  closed: boolean | null;     // true = closed circuit, false = open, null = unknown
  annotatedImage?: string;    // optional data URL of the processed image
}
