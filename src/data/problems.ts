import type { Mode, PartCounts, Problem, WordProblem } from "../types";

const make = (mode: Mode, list: [string, PartCounts, WordProblem?][]): Problem[] =>
  list.map(([title, required, wordProblem], i) => ({
    id: `${mode}-${i + 1}`,
    mode,
    number: i + 1,
    title,
    image: `/images/${mode}/circuit-${i + 1}.png`,
    required,
    wordProblem,
  }));

export const PROBLEMS: Problem[] = [
  ...make("easy", [
    [
      "Circuit 1",
      { Wire: 2, Resistor: 1, Leds: 1 },
      {
        title: "LED and Resistor Selection",
        paragraphs: [
          "A green LED with an assumed forward voltage of 2.2 V must be connected to a 9 V battery. The target current is 7 mA, with an acceptable range of 6 mA to 8 mA.",
          "Determine the appropriate resistor value, select a suitable resistor from the available components, and construct the circuit.",
        ],
      },
    ],
    [
      "Circuit 2",
      { Wire: 4, Resistor: 2, Leds: 2 },
      {
        title: "Three LEDs in Parallel",
        paragraphs: [
          "A 9 V battery supplies one resistor, which then feeds three (3) identical red LEDs connected in parallel. The total current flowing through the resistor is 11 mA.",
          "Using the lowest voltage drop indicated in the chart (1.63 V), calculate the required resistor value. Choose a standard resistor value, then determine the actual total current and the current flowing through each LED.",
        ],
      },
    ],
    [
      "Circuit 3",
      { Wire: 6, Resistor: 1, Leds: 3 },
      {
        title: "THE NIGHT RESISTOR",
        paragraphs: [
          "Kurt has a 9 V battery and two LEDs connected in parallel, each requiring a voltage drop of 2.2 V. He wants exactly 8.3 mA flowing through the LEDs.",
          "He has the following resistors available: 680 Ω, 820 Ω, 1 kΩ, and 47 kΩ.",
        ],
        questionsLabel: "SOLVE:",
        questions: [
          "a. What voltage must the resistor drop?",
          "b. What resistance is required to obtain exactly 10 mA?",
          "c. Which single resistor from his available components will produce a current closest to 10 mA, and what will the actual current be?",
        ],
      },
    ],
  ]),
  ...make("moderate", [
    [
      "Circuit 1",
      { Wire: 5, Resistor: 3, Leds: 2, Transistor: 1 },
      {
        title: "Three LEDs in Parallel",
        paragraphs: [
          "A small electronic project requires three LEDs (red, yellow, and green) to light up simultaneously using a 9 V battery.",
          "Each LED must operate at exactly 7 mA. Determine the appropriate resistor value for each LED branch and construct the parallel circuit.",
        ],
      },
    ],
    [
      "Circuit 2",
      { Wire: 10, Resistor: 3, Leds: 2, Diode: 1, Capacitor: 1, Transistor: 1 },
      {
        title: "Transistor-Controlled LED Circuit",
        paragraphs: [
          "A 9 V battery supplies a diode with a voltage drop of 0.7 V. The diode's output (RAIL A) powers two parallel branches: one containing a blue LED with resistor R₁, and the other containing a green LED with resistor R₂.",
          "Each LED must have a current of 10 mA flowing through it. Both LED branches return through the collector of a transistor, whose emitter is connected to the negative terminal of the battery.",
          "When the transistor is ON, the voltage drop between its collector and emitter is 0.2 V. A base resistor (R₃) connects RAIL A to the transistor's base. The base-emitter voltage drop is 0.7 V, and the base current is one-tenth (1/10) of the collector current.",
          "Using the lowest voltage drop, calculate the required values of R₁, R₂, and R₃.",
        ],
      },
    ],
    [
      "Circuit 3",
      { Wire: 3, Resistor: 3, Leds: 3 },
      {
        title: "Dewps' Two-LED Transistor Circuit",
        paragraphs: [
          "Dewps has a 9 V battery, one 2N2222 transistor, and two LEDs. Each LED requires a voltage drop of 2.0 V, and he wants exactly 8.3 mA flowing through each LED.",
          "The two LEDs are connected in parallel, with each LED having its own series resistor. Both branches share one transistor, which controls the switching of both LEDs.",
          "Construct the circuit using the appropriate components and connections.",
        ],
      },
    ],
  ]),
  ...make("complex", [
    [
      "Circuit 1",
      { Wire: 5, Resistor: 3, Leds: 3 },
      {
        title: "Circuit Reconstruction and Resistor Calculation",
        paragraphs: [
          "Reconstruct the circuit shown in the provided diagram. To complete the circuit, calculate the missing resistor value.",
          "The LED must operate within a current range of 6 mA to 8 mA.",
        ],
        note: "Use a three-turn inductor.",
      },
    ],
    [
      "Circuit 2",
      { Wire: 6, Resistor: 3, Leds: 3 },
      {
        title: "Alternating LED Blinker Circuit",
        paragraphs: [
          "An LED blinker circuit powered by a 9 V supply uses two transistors that alternately switch a red LED and a yellow LED ON and OFF.",
          "Each LED must carry a current of 10 mA when ON. Each conducting transistor has a voltage drop of 0.2 V.",
          "Each transistor's base receives a current of 0.2 mA through its own base resistor (R₃ and R₄), with a base-emitter voltage drop of 0.7 V.",
        ],
        questionsLabel: "Using the lowest voltage drop, calculate the required values of:",
        questions: [
          "R₁ – Red LED resistor",
          "R₂ – Yellow LED resistor",
          "R₃ – First transistor's base resistor",
          "R₄ – Second transistor's base resistor",
        ],
      },
    ],
    [
      "Circuit 3",
      { Wire: 6, Resistor: 4, Leds: 3 },
      {
        title: "Automatic Traffic Light Circuit",
        paragraphs: [
          "A school robotics club is building a toy traffic light for a model town. The traffic light must automatically cycle through green → yellow → red, with a short warning period for the yellow light.",
        ],
        itemsLabel: "The available components are:",
        items: [
          "One 9 V battery",
          "Three (3) 2N2222 transistors",
          "Three (3) LEDs (green, yellow, and red)",
          "Three (3) 680 Ω resistors",
          "Three (3) 47 kΩ resistors",
          "Three (3) 100 µF capacitors",
        ],
        questionsLabel: "SOLVE:",
        questions: [
          "a. How much current flows through an LED while it is ON?",
          "b. How long does each light stay ON (green, yellow, and red)?",
          "c. How long does one complete cycle take?",
        ],
      },
    ],
    [
      "Circuit 4",
      { Wire: 7, Resistor: 4, Leds: 4 },
      {
        title: "Transistor-Controlled Two-LED Circuit",
        paragraphs: [
          "A student is tasked with constructing a transistor-controlled LED circuit using a 9 V battery and two LEDs (red and green) connected in parallel.",
          "Each LED must operate at approximately 7 mA. The assumed forward voltage drops are 2.0 V for the red LED and 2.2 V for the green LED.",
          "The following resistor values are available: 680 Ω, 820 Ω, 1 kΩ, 4.7 kΩ, and 47 kΩ.",
          "Calculate the appropriate series resistor for each LED branch. Select the most suitable resistor values from the available components, then construct the circuit with the correct component connections and polarities.",
        ],
        note: "Use a three-turn inductor.",
      },
    ],
  ]),
  ...make("extreme", [["Circuit 1", { Wire: 9, Resistor: 5, Leds: 5, Capacitor: 1 }]]),
];

export const problemsFor = (mode: Mode) => PROBLEMS.filter((p) => p.mode === mode);

export interface ModeTheme {
  id: Mode;
  label: string;
  blurb: string;
  text: string;
  cardBg: string;
  border: string;
  hoverBorder: string;
  glow: string;
  iconBg: string;
  iconText: string;
  chevronText: string;
}

export const MODES: ModeTheme[] = [
  {
    id: "easy",
    label: "Easy",
    blurb: "Warm up: a few parts, one clear loop.",
    text: "text-cyan-400",
    cardBg: "bg-gradient-to-br from-cyan-950/45 via-[#0a1324]/90 to-[#09101f]/95",
    border: "border-cyan-400/35",
    hoverBorder: "hover:border-cyan-400",
    glow: "hover:shadow-[0_0_32px_rgba(34,211,238,0.28),inset_0_0_20px_rgba(34,211,238,0.08)]",
    iconBg: "bg-cyan-400/15 border-cyan-400/35 shadow-[0_0_20px_rgba(34,211,238,0.22)]",
    iconText: "text-cyan-300",
    chevronText: "text-cyan-400",
  },
  {
    id: "moderate",
    label: "Moderate",
    blurb: "More parts and more paths to remember.",
    text: "text-emerald-400",
    cardBg: "bg-gradient-to-br from-emerald-950/35 via-[#0a1322]/90 to-[#0c1024]/95",
    border: "border-emerald-400/25",
    hoverBorder: "hover:border-emerald-400",
    glow: "hover:shadow-[0_0_32px_rgba(52,211,153,0.25),inset_0_0_20px_rgba(52,211,153,0.08)]",
    iconBg: "bg-emerald-400/15 border-emerald-400/30 shadow-[0_0_20px_rgba(52,211,153,0.18)]",
    iconText: "text-emerald-400",
    chevronText: "text-indigo-300 group-hover:text-emerald-400",
  },
  {
    id: "complex",
    label: "Complex",
    blurb: "Bigger boards. Pay attention to every wire.",
    text: "text-amber-400",
    cardBg: "bg-gradient-to-br from-amber-950/35 via-[#111222]/90 to-[#0a1020]/95",
    border: "border-amber-400/25",
    hoverBorder: "hover:border-amber-400",
    glow: "hover:shadow-[0_0_32px_rgba(251,191,36,0.25),inset_0_0_20px_rgba(251,191,36,0.08)]",
    iconBg: "bg-amber-400/15 border-amber-400/30 shadow-[0_0_20px_rgba(251,191,36,0.18)]",
    iconText: "text-amber-400",
    chevronText: "text-amber-400",
  },
  {
    id: "extreme",
    label: "Extreme",
    blurb: "One brutal circuit. No mistakes allowed.",
    text: "text-rose-400",
    cardBg: "bg-gradient-to-br from-rose-950/40 via-[#150e24]/90 to-[#110c24]/95",
    border: "border-rose-400/25",
    hoverBorder: "hover:border-rose-400",
    glow: "hover:shadow-[0_0_32px_rgba(244,63,94,0.28),inset_0_0_20px_rgba(244,63,94,0.08)]",
    iconBg: "bg-rose-500/15 border-rose-400/30 shadow-[0_0_20px_rgba(244,63,94,0.2)]",
    iconText: "text-rose-400",
    chevronText: "text-violet-400 group-hover:text-rose-400",
  },
];

const LABELS: Record<string, string> = {
  Leds: "LED",
  Wire: "Wire",
  Resistor: "Resistor",
  Capacitor: "Capacitor",
  Transistor: "Transistor",
  Diode: "Diode",
};
export const partLabel = (cls: string) => LABELS[cls] ?? cls;
