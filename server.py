"""
API for the CircuitLab Trainer website.
Run:  uvicorn server:app --reload --port 8000
"""
import base64

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

import breadboard_flow as bf

app = FastAPI(title="CircuitLab checker")
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",  # Vite dev server on any local port
    allow_methods=["*"],
    allow_headers=["*"],
)

client = bf.make_client()   # reads ROBOFLOW_API_KEY once at start-up


@app.get("/api/health")
def health():
    return {"ok": True}


@app.post("/api/check")
def check(image: UploadFile = File(...), problem_id: str = Form("")):
    data = image.file.read()
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=400, detail="Could not read the image")

    try:
        res = bf.analyze_image(client, img, label=problem_id or "upload")
    except Exception as e:  # Roboflow / network problems
        raise HTTPException(status_code=502, detail=f"Analysis failed: {e}")

    ok, buf = cv2.imencode(".jpg", res["annotated"], [cv2.IMWRITE_JPEG_QUALITY, 85])
    annotated = "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode() if ok else None

    return {
        "parts": res["parts"],          # e.g. {"Wire": 3, "Resistor": 1, "Leds": 3}
        "closed": res["closed"],        # true = closed, false = open, null = unknown / short
        "state": res["state"],          # closed | open | short | unknown
        "notes": res["notes"],          # human-readable hints
        "annotatedImage": annotated,
    }
