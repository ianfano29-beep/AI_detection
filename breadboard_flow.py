import os
import glob
import math
from collections import Counter, defaultdict

import cv2
import numpy as np
from inference_sdk import InferenceHTTPClient

try:
    from inference_sdk import InferenceConfiguration
except Exception:
    InferenceConfiguration = None

ROBOFLOW_API_KEY = os.getenv("ROBOFLOW_API_KEY","yXRlX57BS4HNIIBcaqKe")
MODEL_ID = "ian-t51f7/keypoint-5lmbe-4-rfdetr-keypoint-two-stage-t1"

INPUT_FOLDER = "images_in"
OUTPUT_FOLDER = "images_out"

MIN_KP_CONFIDENCE = 0.10

DARK_THRESHOLDS = (60, 75, 90, 105, 120)
HOLE_MIN_AREA = 40
HOLE_MAX_AREA = 900
BOX_MASK_MARGIN = 4

MAX_TILT_DEG = 8
GROUP_GAP_FACTOR = 1.4
STRIPE_MIN_FRAC = 0.35
PART_MIN_CONF = 0.08
DUP_IOU = 0.6
SNAP_HOLE_TOL = 0.65
WARN_MOVE = 0.8
SNAP_COL_TOL = 0.6
SEPARATE_CLASSES = ("led", "resist")
FALLBACK_PITCH = 50.0

KEYPOINT_COLORS = {
    "cathode_pink": (203, 192, 255),
    "anode": (0, 215, 255),
    "lead_1": (255, 180, 0),
    "lead_2": (255, 100, 0),
    "end_1": (0, 255, 120),
    "end_2": (120, 255, 0),
}
DEFAULT_KP_COLOR = (0, 255, 255)


def merge_1d_clusters(values, merge_dist):
    if len(values) == 0:
        return []
    sorted_vals = np.sort(values)
    clusters, group = [], [sorted_vals[0]]
    for v in sorted_vals[1:]:
        if abs(v - np.mean(group)) <= merge_dist:
            group.append(v)
        else:
            clusters.append(float(np.mean(group)))
            group = [v]
    clusters.append(float(np.mean(group)))
    return clusters


def rotate_pt(x, y, theta):
    c, s = math.cos(theta), math.sin(theta)
    return x * c + y * s, -x * s + y * c


def unrotate_pt(xp, yp, theta):
    c, s = math.cos(theta), math.sin(theta)
    return xp * c - yp * s, xp * s + yp * c


def fwd_pt(x, y, k, H):
    return (x, y) if k == 0 else (H - 1 - y, x)


def inv_pt(xw, yw, k, H):
    return (xw, yw) if k == 0 else (yw, H - 1 - xw)


def rot_img(img, k):
    return img if k == 0 else cv2.rotate(img, cv2.ROTATE_90_CLOCKWISE)


def unrot_img(img, k):
    return img if k == 0 else cv2.rotate(img, cv2.ROTATE_90_COUNTERCLOCKWISE)


def _hole_points(blur, thr, boxes, min_a, max_a):
    dark = (blur < thr).astype(np.uint8) * 255
    m = BOX_MASK_MARGIN
    for (x1, y1, x2, y2) in boxes:
        cv2.rectangle(dark, (x1 - m, y1 - m), (x2 + m, y2 + m), 0, -1)
    dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))

    n, _, stats, cents = cv2.connectedComponentsWithStats(dark)
    cand = []
    for i in range(1, n):
        a = stats[i, cv2.CC_STAT_AREA]
        bw = stats[i, cv2.CC_STAT_WIDTH]
        bh = stats[i, cv2.CC_STAT_HEIGHT]
        if not (min_a <= a <= max_a):
            continue
        if not (0.65 <= bw / max(bh, 1) <= 1.5):
            continue
        if a / float(bw * bh) < 0.6:
            continue
        cand.append((cents[i], a))
    if len(cand) < 12:
        return np.zeros((0, 2))
    med = float(np.median([c[1] for c in cand]))
    pts = [c[0] for c in cand if 0.5 * med <= c[1] <= 1.8 * med]
    return np.array(pts, dtype=np.float64) if len(pts) >= 12 else np.zeros((0, 2))


def find_holes(img, boxes):
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blur = cv2.GaussianBlur(gray, (3, 3), 0)
    best = np.zeros((0, 2))
    for thr in DARK_THRESHOLDS:
        pts = _hole_points(blur, thr, boxes, HOLE_MIN_AREA, HOLE_MAX_AREA)
        if len(pts) > len(best):
            best = pts
    return best if len(best) >= 12 else None


def estimate_pitch(pts):
    if len(pts) > 1200:
        pts = pts[np.random.RandomState(0).choice(len(pts), 1200, replace=False)]
    d = np.linalg.norm(pts[:, None, :] - pts[None, :, :], axis=2)
    np.fill_diagonal(d, np.inf)
    return float(np.median(d.min(axis=1)))


def _band_dip(profile):
    n = len(profile)
    k = max(5, n // 60)
    sm = np.convolve(profile, np.ones(k) / k, mode="same")
    lo, hi = int(n * 0.2), int(n * 0.8)
    seg = sm[lo:hi]
    base = float(np.median(sm))
    return (base - float(seg.min())) / max(base, 1.0), lo + int(seg.argmin())


def channel_band(img):
    g = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (5, 5), 0)
    dx, ix = _band_dip(np.median(g, axis=0).astype(float))
    dy, iy = _band_dip(np.median(g, axis=1).astype(float))
    return dx, ix, dy, iy


def choose_orientation(img):
    H = img.shape[0]
    dx, ix, dy, iy = channel_band(img)
    if dy > dx * 1.5 and dy > 0.2:
        return 1, float(H - 1 - iy)
    return 0, float(ix) if dx > 0.15 else None


def detect_stripes(work, theta):
    hsv = cv2.cvtColor(work, cv2.COLOR_BGR2HSV)
    h, s, v = cv2.split(hsv)
    red = ((h <= 6) | (h >= 174)) & (s > 130) & (v > 80)
    blue = (h >= 95) & (h <= 125) & (s > 120) & (v > 70)
    need = STRIPE_MIN_FRAC * work.shape[0]

    def peaks(mask):
        ys_, xs_ = np.nonzero(mask)
        if len(xs_) < 50:
            return []
        xp = xs_ * math.cos(theta) + ys_ * math.sin(theta)
        edges = np.arange(xp.min(), xp.max() + 4, 3.0)
        hist, edges = np.histogram(xp, bins=edges)
        centers, run = [], []
        for i, c in enumerate(hist):
            if c >= need:
                run.append(i)
            elif run:
                centers.append((edges[run[0]] + edges[run[-1] + 1]) / 2.0)
                run = []
        if run:
            centers.append((edges[run[0]] + edges[run[-1] + 1]) / 2.0)
        return merge_1d_clusters(centers, 15.0)

    return peaks(red), peaks(blue)


def outer_groups(cols_from_center, pitch):
    groups = [[cols_from_center[0]]]
    for c in cols_from_center[1:]:
        if abs(c - groups[-1][-1]) > GROUP_GAP_FACTOR * pitch:
            groups.append([c])
        else:
            groups[-1].append(c)
    return groups


def _tilt(pts):
    xs, ys = pts[:, 0], pts[:, 1]
    best_score, theta = -1.0, 0.0
    for deg in np.linspace(-MAX_TILT_DEG, MAX_TILT_DEG, 81):
        t = math.radians(deg)
        yp = -xs * math.sin(t) + ys * math.cos(t)
        hist, _ = np.histogram(yp, bins=np.arange(yp.min(), yp.max() + 3, 2.0))
        score = float((hist.astype(np.float64) ** 2).sum())
        if score > best_score:
            best_score, theta = score, t
    return theta


def _fit_lattice(v, pitch):
    best_r, best_p = -1.0, pitch
    for p in np.linspace(0.94 * pitch, 1.06 * pitch, 121):
        ang = 2 * math.pi * v / p
        r = math.hypot(float(np.cos(ang).sum()), float(np.sin(ang).sum()))
        if r > best_r:
            best_r, best_p = r, float(p)
    ang = 2 * math.pi * v / best_p
    phase = math.atan2(float(np.sin(ang).sum()), float(np.cos(ang).sum()))
    return best_p, (phase / (2 * math.pi)) * best_p


def _solid_clusters(vals, pitch, min_count=3):
    out = []
    for c in merge_1d_clusters(vals, 0.3 * pitch):
        if int(np.sum(np.abs(vals - c) <= 0.3 * pitch)) >= min_count:
            out.append(c)
    return out


def build_grid(pts, work, band_x=None):
    pitch0 = estimate_pitch(pts)

    theta = _tilt(pts)
    xp = pts[:, 0] * math.cos(theta) + pts[:, 1] * math.sin(theta)
    red, blue = detect_stripes(work, theta)

    rail_cols, rail_mask = [], np.zeros(len(pts), dtype=bool)
    for r in red:
        if blue:
            b = min(blue, key=lambda v: abs(v - r))
            lo_, hi_ = sorted((r, b))
            if hi_ - lo_ <= 5 * pitch0:
                m = (xp > lo_) & (xp < hi_)
                rail_mask |= m
                rail_cols.extend(_solid_clusters(xp[m], pitch0, 2))
    rail_source = "stripes" if rail_cols else "groups"

    tpts = pts[~rail_mask] if (rail_mask.any() and (~rail_mask).sum() >= 12) else pts
    theta = _tilt(tpts)
    txp = tpts[:, 0] * math.cos(theta) + tpts[:, 1] * math.sin(theta)
    typ = -tpts[:, 0] * math.sin(theta) + tpts[:, 1] * math.cos(theta)
    pitch, y0 = _fit_lattice(typ, pitch0)
    pitch_x, x0 = _fit_lattice(txp, pitch0)
    for _ in range(3):
        rx_ = txp - (x0 + np.round((txp - x0) / pitch_x) * pitch_x)
        ry_ = typ - (y0 + np.round((typ - y0) / pitch) * pitch)
        inl = (np.abs(rx_) <= 0.2 * pitch) & (np.abs(ry_) <= 0.2 * pitch)
        if inl.sum() < 10:
            break
        pitch, y0 = _fit_lattice(typ[inl], pitch)
        pitch_x, x0 = _fit_lattice(txp[inl], pitch_x)

    center_x = None
    if band_x is not None:
        center_x = rotate_pt(band_x, work.shape[0] / 2.0, theta)[0]
    cols = _solid_clusters(txp, pitch)
    if center_x is None and len(cols) >= 4:
        arr = np.array(cols)
        gaps = np.diff(arr)
        mids = (arr[:-1] + arr[1:]) / 2.0
        lo = arr[0] + 0.2 * (arr[-1] - arr[0])
        hi = arr[0] + 0.8 * (arr[-1] - arr[0])
        cand_i = np.where((mids > lo) & (mids < hi))[0]
        if len(cand_i):
            center_x = float(mids[int(cand_i[int(np.argmax(gaps[cand_i]))])])

    if not rail_cols and center_x is not None:
        allx = pts[:, 0] * math.cos(theta) + pts[:, 1] * math.sin(theta)
        acols = _solid_clusters(allx, pitch)
        left = sorted([c for c in acols if c < center_x], reverse=True)
        right = sorted([c for c in acols if c > center_x])
        for side in (left, right):
            if side:
                for g in outer_groups(side, pitch)[1:]:
                    rail_cols.extend(g)

    polarity = {}
    if rail_source == "stripes" and red and blue:
        for rc in rail_cols:
            near_red = min(abs(rc - r) for r in red)
            near_blue = min(abs(rc - b) for b in blue)
            polarity[f"rail:{int(round(rc))}"] = "+" if near_red < near_blue else "-"

    rail_pts = []
    if rail_mask.any():
        rp = pts[rail_mask]
        rx = rp[:, 0] * math.cos(theta) + rp[:, 1] * math.sin(theta)
        ry = -rp[:, 0] * math.sin(theta) + rp[:, 1] * math.cos(theta)
        rail_pts = list(zip(rx.tolist(), ry.tolist()))

    hx = pts[:, 0] * math.cos(theta) + pts[:, 1] * math.sin(theta)
    hy = -pts[:, 0] * math.sin(theta) + pts[:, 1] * math.cos(theta)
    res_x = hx - (x0 + np.round((hx - x0) / pitch_x) * pitch_x)
    res_y = hy - (y0 + np.round((hy - y0) / pitch) * pitch)
    on_lattice = (np.abs(res_x) <= 0.2 * pitch) & (np.abs(res_y) <= 0.2 * pitch)
    if center_x is not None:
        on_lattice &= np.abs(hx - center_x) > 1.25 * pitch
    keep = rail_mask | on_lattice
    hole_xy = np.stack([hx[keep], hy[keep]], axis=1)

    return {"theta": theta, "pitch": pitch, "y0": y0, "pitch_x": pitch_x, "x0": x0,
            "hole_xy": hole_xy,
            "center_x": center_x, "rail_cols": sorted(set(rail_cols)),
            "holes": pts, "stripes": (red, blue), "rail_source": rail_source,
            "x_rng": (float(txp.min()), float(txp.max())),
            "y_rng": (float(typ.min()), float(typ.max())),
            "rail_pts": rail_pts, "rail_polarity": polarity}


def snap_col(xp, grid):
    pitch = grid["pitch"]
    for rc in grid["rail_cols"]:
        if abs(xp - rc) <= SNAP_COL_TOL * pitch:
            return rc
    px, x0 = grid["pitch_x"], grid["x0"]
    return x0 + round((xp - x0) / px) * px


def snap_point(xp, yp, grid):
    pitch = grid["pitch"]
    hxy = grid.get("hole_xy")
    if hxy is not None and len(hxy):
        d = np.hypot(hxy[:, 0] - xp, hxy[:, 1] - yp)
        i = int(np.argmin(d))
        if d[i] <= SNAP_HOLE_TOL * pitch:
            return float(hxy[i, 0]), float(hxy[i, 1]), "hole"
    xs = snap_col(xp, grid)
    row = int(round((yp - grid["y0"]) / pitch))
    return xs, grid["y0"] + row * pitch, "grid"


def strip_id_for(xs, row, grid):
    pitch = grid["pitch"]
    for rc in grid["rail_cols"]:
        if abs(xs - rc) <= 0.5 * pitch:
            return f"rail:{int(round(rc))}"
    cx = grid["center_x"]
    side = "L" if (cx is None or xs < cx) else "R"
    return f"row_{side}:{row}"


def separate_rows(a, b, grid):
    y0, pitch = grid["y0"], grid["pitch"]
    ya, yb = (a["yp"] - y0) / pitch, (b["yp"] - y0) / pitch
    best, best_cost = (a["row"], b["row"]), 1e9
    for ra in range(int(round(ya)) - 1, int(round(ya)) + 2):
        for rb in range(int(round(yb)) - 1, int(round(yb)) + 2):
            if ra == rb:
                continue
            cost = (ya - ra) ** 2 + (yb - rb) ** 2 + (0.5 if abs(ra - rb) > 1 else 0.0)
            if cost < best_cost:
                best, best_cost = (ra, rb), cost
    a["row"], b["row"] = best


def draw_grid_debug(img, grid):
    h, w = img.shape[:2]
    th = grid["theta"]
    corners = [rotate_pt(x, y, th) for x, y in [(0, 0), (w, 0), (0, h), (w, h)]]
    y_min = min(c[1] for c in corners)
    y_max = max(c[1] for c in corners)

    def vline(xx, color):
        a = unrotate_pt(xx, y_min, th)
        b = unrotate_pt(xx, y_max, th)
        cv2.line(img, (int(a[0]), int(a[1])), (int(b[0]), int(b[1])), color, 1)

    if grid["center_x"] is not None:
        vline(grid["center_x"], (160, 160, 255))
    for rc in grid["rail_cols"]:
        vline(rc, (255, 200, 160))


def draw_hole_grid(out, grid, k, H):
    if "x_rng" not in grid:
        return
    th, p, y0 = grid["theta"], grid["pitch"], grid["y0"]
    px, x0, cx = grid["pitch_x"], grid["x0"], grid["center_x"]
    (xmin, xmax), (ymin, ymax) = grid["x_rng"], grid["y_rng"]

    def put(xp, yp, color):
        wx, wy = unrotate_pt(xp, yp, th)
        ox, oy = inv_pt(wx, wy, k, H)
        cv2.circle(out, (int(round(ox)), int(round(oy))), 3, color, -1)
        cv2.circle(out, (int(round(ox)), int(round(oy))), 4, (0, 0, 0), 1)

    i0 = int(math.ceil((xmin - x0) / px - 0.3))
    i1 = int(math.floor((xmax - x0) / px + 0.3))
    j0 = int(math.ceil((ymin - y0) / p - 0.3))
    j1 = int(math.floor((ymax - y0) / p + 0.3))
    hxy = grid["hole_xy"]
    rails = grid["rail_cols"]
    for i in range(i0, i1 + 1):
        xx = x0 + i * px
        if cx is not None and abs(xx - cx) < 1.25 * p:
            continue
        if any(abs(xx - rc) < 0.6 * p for rc in rails):
            continue
        if len(hxy) == 0 or int(np.sum(np.abs(hxy[:, 0] - xx) < 0.3 * p)) < 3:
            continue
        for j in range(j0, j1 + 1):
            put(xx, y0 + j * p, (0, 255, 255))
    for xp, yp in grid["rail_pts"]:
        put(xp, yp, (255, 0, 255))


def _box(p):
    xc, yc, w, h = p.get("x", 0), p.get("y", 0), p.get("width", 0), p.get("height", 0)
    return (xc - w / 2, yc - h / 2, xc + w / 2, yc + h / 2)


def _iou(a, b):
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / union if union > 0 else 0.0


def clean_predictions(preds):
    keep = []
    strong = [p for p in preds if p.get("confidence", 1.0) >= PART_MIN_CONF]
    for p in sorted(strong, key=lambda q: -q.get("confidence", 1.0)):
        if any(q.get("class") == p.get("class") and _iou(_box(q), _box(p)) > DUP_IOU for q in keep):
            continue
        keep.append(p)
    return keep


def _reach(edges, plus, minus, led_both_ways=False):
    adj = defaultdict(list)
    for u, v, load, directed in edges:
        adj[u].append((v, load))
        if not directed or led_both_ways:
            adj[v].append((u, load))
    seen, stack = set(), [(n, False) for n in plus]
    via_load = via_wire_only = False
    while stack:
        node, used = stack.pop()
        if (node, used) in seen:
            continue
        seen.add((node, used))
        if node in minus:
            if used:
                via_load = True
            else:
                via_wire_only = True
        for nxt, load in adj[node]:
            stack.append((nxt, used or load))
    return via_load, via_wire_only


def circuit_state(parts, grid):
    pol = grid.get("rail_polarity", {})
    plus = {k for k, v in pol.items() if v == "+"}
    minus = {k for k, v in pol.items() if v == "-"}
    if not plus or not minus:
        return "unknown", ["Could not find the + and - power rails (red / blue stripes) in the photo."]

    edges = []
    for cls, kps in parts:
        c = cls.lower()
        if "wire" in c and len(kps) >= 2:
            edges.append((kps[0]["strip_id"], kps[1]["strip_id"], False, False))
        elif "resist" in c and len(kps) >= 2:
            edges.append((kps[0]["strip_id"], kps[1]["strip_id"], True, False))
        elif "led" in c:
            a = next((k for k in kps if k["name"].startswith("anode")), None)
            b = next((k for k in kps if k["name"].startswith("cathode")), None)
            if a and b:
                edges.append((a["strip_id"], b["strip_id"], True, True))

    via_load, via_wire_only = _reach(edges, plus, minus)
    if via_load:
        return "closed", []
    if _reach(edges, plus, minus, led_both_ways=True)[0]:
        return "open", ["An LED seems to be reversed (anode and cathode swapped)."]
    if via_wire_only:
        return "short", ["A wire connects + directly to - with nothing in between (short circuit)."]
    return "open", []


def analyze_image(client, img, debug_strips=True, label="image"):
    H, W = img.shape[:2]

    result = client.infer(img, model_id=MODEL_ID)
    predictions = clean_predictions(result.get("predictions", []))

    boxes = []
    for pred in predictions:
        xc, yc = pred.get("x", 0), pred.get("y", 0)
        w, h = pred.get("width", 0), pred.get("height", 0)
        boxes.append((int(xc - w / 2), int(yc - h / 2), int(xc + w / 2), int(yc + h / 2)))

    pts = find_holes(img, boxes)
    k, band_x = choose_orientation(img)
    work = rot_img(img, k)
    grid = None
    if pts is not None:
        pts_w = pts.copy() if k == 0 else np.stack([H - 1 - pts[:, 1], pts[:, 0]], axis=1)
        grid = build_grid(pts_w, work, band_x)

    if grid is None:
        print(f"[warn] breadboard grid not found in {label}; snapping is disabled")
        grid = {"theta": 0.0, "pitch": FALLBACK_PITCH, "y0": 0.0,
                "pitch_x": FALLBACK_PITCH, "x0": 0.0, "center_x": work.shape[1] / 2.0,
                "rail_cols": [], "holes": np.zeros((0, 2)), "stripes": ([], []),
                "rail_source": "none", "rail_polarity": {}}

    if debug_strips:
        dbg = work.copy()
        draw_grid_debug(dbg, grid)
        out = unrot_img(dbg, k)
    else:
        out = img.copy()

    draw_hole_grid(out, grid, k, H)

    theta, pitch, y0 = grid["theta"], grid["pitch"], grid["y0"]

    parts = []
    for part_idx, pred in enumerate(predictions):
        cls = pred.get("class", "part")
        kps = []
        for kp in pred.get("keypoints", []):
            conf = kp.get("confidence", 1.0)
            if conf < MIN_KP_CONFIDENCE:
                continue
            rx, ry = float(kp.get("x", 0)), float(kp.get("y", 0))
            wx, wy = fwd_pt(rx, ry, k, H)
            xp, yp = rotate_pt(wx, wy, theta)
            sx, sy, src = snap_point(xp, yp, grid)
            moved = math.hypot(sx - xp, sy - yp) / pitch
            nm = kp.get("class_name") or kp.get("class") or "kp"
            if moved > WARN_MOVE:
                print(f"   [check] {cls}.{nm} was {moved:.1f} holes away from the nearest hole "
                      f"- the model may have put it in the wrong place")
            kps.append({
                "name": nm,
                "raw": (int(round(rx)), int(round(ry))),
                "xp": xp, "yp": yp, "conf": conf, "part_idx": part_idx, "cls": cls,
                "row": int(round((sy - y0) / pitch)),
                "xs": sx, "ys": sy, "src": src,
            })

        if any(s in cls.lower() for s in SEPARATE_CLASSES) and len(kps) >= 2:
            a, b = kps[0], kps[1]
            if a["row"] == b["row"] and abs(a["xs"] - b["xs"]) < 0.5 * pitch:
                separate_rows(a, b, grid)
                a["ys"], b["ys"] = y0 + a["row"] * pitch, y0 + b["row"] * pitch
                print(f"   [fix] {cls}: both legs were in one hole -> moved to rows "
                      f"{a['row']} and {b['row']}")

        for kp in kps:
            kp["strip_id"] = strip_id_for(kp["xs"], kp["row"], grid)
            wx, wy = unrotate_pt(kp["xs"], kp["ys"], theta)
            ox, oy = inv_pt(wx, wy, k, H)
            kp["pt"] = (int(round(ox)), int(round(oy)))
        parts.append((cls, kps))

    all_keypoints = []
    for part_idx, (cls, kps) in enumerate(parts):
        x1, y1, x2, y2 = boxes[part_idx]
        cv2.rectangle(out, (x1, y1), (x2, y2), (180, 180, 180), 1)
        cv2.putText(out, cls, (x1, max(15, y1 - 6)), cv2.FONT_HERSHEY_SIMPLEX,
                    0.45, (210, 210, 210), 1)
        for kp in kps:
            color = KEYPOINT_COLORS.get(kp["name"], DEFAULT_KP_COLOR)
            if math.hypot(kp["pt"][0] - kp["raw"][0], kp["pt"][1] - kp["raw"][1]) > 3:
                cv2.circle(out, kp["raw"], 3, (150, 150, 150), 1)
                cv2.line(out, kp["raw"], kp["pt"], (150, 150, 150), 1)
            cv2.circle(out, kp["pt"], 5, color, -1)
            cv2.circle(out, kp["pt"], 6, (0, 0, 0), 1)
            cv2.putText(out, f"{kp['name']} [{kp['strip_id']}]", (kp["pt"][0] + 6, kp["pt"][1] - 4),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.36, color, 1)
            all_keypoints.append(kp)
        for i in range(len(kps)):
            for j in range(i + 1, len(kps)):
                cv2.line(out, kps[i]["pt"], kps[j]["pt"], (255, 255, 0), 2)

    strips = defaultdict(list)
    for kp in all_keypoints:
        strips[kp["strip_id"]].append(kp)

    link_count = 0
    for strip_id, members in strips.items():
        if len(members) < 2:
            continue
        members.sort(key=(lambda m: m["ys"]) if strip_id.startswith("rail") else (lambda m: m["xs"]))
        for a, b in zip(members, members[1:]):
            color = (0, 0, 255) if a["part_idx"] == b["part_idx"] else (0, 255, 0)
            cv2.line(out, a["pt"], b["pt"], color, 2)
            link_count += 1

    counts = dict(Counter(p.get("class", "part") for p in predictions))
    state, notes = circuit_state(parts, grid)
    closed = True if state == "closed" else False if state == "open" else None
    print(f"{label} | parts={counts} | state={state} | strip_links={link_count} | "
          f"rotated={'yes' if k else 'no'} | pitch={pitch:.1f}px | rails={grid['rail_source']}")
    nets = {}
    for strip_id, members in sorted(strips.items()):
        if len(members) >= 2:
            nets[strip_id] = [f"{m['cls']}.{m['name']}" for m in members]
            print(f"   net {strip_id}: " + ", ".join(nets[strip_id]))
    for n in notes:
        print(f"   [note] {n}")

    return {"annotated": out, "parts": counts, "state": state, "closed": closed,
            "notes": notes, "nets": nets}


def process_image(client, image_path, output_path, debug_strips=True):
    img = cv2.imread(image_path)
    if img is None:
        print(f"Skipping unreadable image: {image_path}")
        return
    res = analyze_image(client, img, debug_strips, label=os.path.basename(image_path))
    cv2.imwrite(output_path, res["annotated"])
    print(f"Saved -> {output_path}")


def make_client():
    if not ROBOFLOW_API_KEY:
        raise RuntimeError("Set the ROBOFLOW_API_KEY environment variable first.")
    client = InferenceHTTPClient(api_url="https://detect.roboflow.com", api_key=ROBOFLOW_API_KEY)
    if InferenceConfiguration is not None:
        try:
            client.configure(
                InferenceConfiguration(api_key_transport="both", confidence_threshold=PART_MIN_CONF)
            )
        except Exception:
            pass
    return client


def main():
    if not ROBOFLOW_API_KEY:
        raise SystemExit("Set the ROBOFLOW_API_KEY environment variable first.")

    os.makedirs(INPUT_FOLDER, exist_ok=True)
    os.makedirs(OUTPUT_FOLDER, exist_ok=True)

    client = make_client()

    image_files = []
    for ext in ("*.jpg", "*.jpeg", "*.png", "*.webp"):
        image_files.extend(glob.glob(os.path.join(INPUT_FOLDER, ext)))
        image_files.extend(glob.glob(os.path.join(INPUT_FOLDER, ext.upper())))
    image_files = sorted(set(image_files))

    if not image_files:
        print(f"No images found in '{INPUT_FOLDER}/'. Drop test photos there and run again.")
        return

    for img_path in image_files:
        out_path = os.path.join(OUTPUT_FOLDER, f"flow_{os.path.basename(img_path)}")
        process_image(client, img_path, out_path, debug_strips=True)


if __name__ == "__main__":
    main()
