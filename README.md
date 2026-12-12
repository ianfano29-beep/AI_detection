# CircuitLab Trainer

React + TypeScript + Tailwind. Run: `npm install` then `npm run dev`.

## Put your images here
public/images/easy/circuit-1.png .. circuit-3.png
public/images/moderate/circuit-1.png .. circuit-3.png
public/images/complex/circuit-1.png .. circuit-4.png
public/images/extreme/circuit-1.png

## Set the required parts
Edit `src/data/problems.ts`. Keys must match your Roboflow class names (Wire, Resistor, Leds, ...).

## Backend
Copy `.env.example` to `.env`. `VITE_USE_MOCK=true` gives fake results (demo).
Set it to `false` to POST the photo to `VITE_API_URL/api/check` (multipart: `image`, `problem_id`).
The server returns JSON: `{ "parts": {"Wire":2,"Leds":1}, "closed": true, "annotatedImage": "data:image/jpeg;base64,..." }`.
The camera needs HTTPS or localhost.
