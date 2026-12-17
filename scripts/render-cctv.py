"""
Renders the simulated DOCK-03 camera frame used by the visual explorations.

It is a 3D scene projected through a pinhole camera mounted high on the
dock wall, then degraded the way a CCTV frame is: flat light, a colour
cast, sensor noise, softness and a vignette. There is no detection box and
no on-screen text burned in: the interface draws those separately.

Run:  python3 scripts/render-cctv.py   (needs numpy, opencv-python, cairocffi)
Out:  public/evidence/dock-03-simulated.jpg  (1920x1080)
      public/evidence/dock-03-geometry.json  (where the trailer lands, in %)
"""

import json
import math
import os

import cairocffi as cairo
import cv2
import numpy as np

W, H = 1920, 1080
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "evidence")
rng = np.random.default_rng(7)

# ---------------------------------------------------------------- camera
# World: x across the yard (away from the wall), y along the wall, z up. m.
CAM = np.array([21.0, -4.0, 10.5])
TARGET = np.array([2.0, 24.0, 0.5])
HFOV = math.radians(64)
F = (W / 2) / math.tan(HFOV / 2)

fwd = TARGET - CAM
fwd /= np.linalg.norm(fwd)
right = np.cross(fwd, [0, 0, 1.0])
right /= np.linalg.norm(right)
up = np.cross(right, fwd)


def proj(p):
    d = np.asarray(p, float) - CAM
    x, y, z = d @ right, d @ up, d @ fwd
    z = max(z, 0.05)
    return (W / 2 + F * x / z, H / 2 - F * y / z)


def depth(p):
    return float((np.asarray(p, float) - CAM) @ fwd)


surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
cx = cairo.Context(surf)
cx.set_antialias(cairo.ANTIALIAS_BEST)


def rgb(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))


def poly(pts, color, alpha=1.0):
    xy = [proj(p) for p in pts]
    cx.move_to(*xy[0])
    for q in xy[1:]:
        cx.line_to(*q)
    cx.close_path()
    cx.set_source_rgba(*rgb(color), alpha)
    cx.fill()


def line3(a, b, color, width, alpha=1.0):
    cx.move_to(*proj(a))
    cx.line_to(*proj(b))
    cx.set_source_rgba(*rgb(color), alpha)
    cx.set_line_width(width)
    cx.stroke()


def quad_ground(x0, x1, y0, y1, color, alpha=1.0, z=0.0):
    poly([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], color, alpha)


SOLIDS = []  # (depth, points, colour): drawn far to near once everything is listed


def flush():
    SOLIDS.sort(key=lambda f: -f[0])
    for _, pts, col in SOLIDS:
        poly(pts, col)
    SOLIDS.clear()


def box(x0, x1, y0, y1, z0, z1, top, side_x, side_y, back=None):
    """List the faces of an axis-aligned box that face the camera."""
    faces = []
    c = CAM
    if c[2] > z1:
        faces.append(([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], top))
    if c[0] > x1:
        faces.append(([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], side_x))
    if c[0] < x0:
        faces.append(([(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], side_x))
    if c[1] < y0:
        faces.append(([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], back or side_y))
    if c[1] > y1:
        faces.append(([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], side_y))
    centre = np.array([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])
    for i, (pts, col) in enumerate(faces):
        # a box's own faces stay together, ordered by the box's depth
        SOLIDS.append((depth(centre) - i * 1e-3 + 0 * depth(np.mean(pts, axis=0)), pts, col))


# ---------------------------------------------------------------- ground
sky = cairo.LinearGradient(0, 0, 0, H * 0.4)
sky.add_color_stop_rgb(0, *rgb("#b9bdbd"))
sky.add_color_stop_rgb(1, *rgb("#9fa3a2"))
cx.set_source(sky)
cx.paint()
quad_ground(-8, 80, -20, 140, "#757773")
# apron in front of the dock: slightly lighter concrete slabs
quad_ground(-8, 5.5, -20, 140, "#7e807c")
for y in range(-20, 140, 6):
    line3((-8, y, 0), (5.5, y, 0), "#6a6c69", 1.4, 0.7)
line3((5.5, -20, 0), (5.5, 140, 0), "#5f615e", 2.0, 0.8)
# tyre stains on the apron
for _ in range(26):
    y = rng.uniform(-6, 70)
    x = rng.uniform(-6, 4)
    quad_ground(x, x + rng.uniform(0.6, 2.5), y, y + rng.uniform(0.2, 0.5), "#5c5e5b", 0.18)

# bay lines, perpendicular to the wall, one bay every 4.2 m
BAYS = [(-1.0 + 4.2 * i) for i in range(0, 14)]
for i, y in enumerate(BAYS):
    line3((-8, y, 0.01), (4.6, y, 0.01), "#d8d3c2", 2.2, 0.75)

# Loading Zone C: a painted no-waiting area beyond the bay ends
ZX0, ZX1, ZY0, ZY1 = 6.2, 10.4, 9.0, 34.0
line3((ZX0, ZY0, 0.01), (ZX0, ZY1, 0.01), "#d9b43c", 3.2, 0.9)
line3((ZX1, ZY0, 0.01), (ZX1, ZY1, 0.01), "#d9b43c", 3.2, 0.9)
line3((ZX0, ZY0, 0.01), (ZX1, ZY0, 0.01), "#d9b43c", 3.2, 0.9)
line3((ZX0, ZY1, 0.01), (ZX1, ZY1, 0.01), "#d9b43c", 3.2, 0.9)
y = ZY0
while y < ZY1 - 1.2:
    a, b = (ZX0, y, 0.01), (ZX1, y + 1.8, 0.01)
    if b[1] < ZY1:
        line3(a, b, "#c9a63a", 2.0, 0.55)
    y += 1.6

# far yard: a fence line and light poles at the end of the apron
for x in np.arange(-8, 40, 2.4):
    line3((x, 96, 0), (x, 96, 2.4), "#575956", 1.0, 0.8)
line3((-8, 96, 2.4), (40, 96, 2.4), "#575956", 1.0, 0.8)
for x, y in ((12, 58), (12, 88)):
    line3((x, y, 0), (x, y, 11), "#4d4f4d", 2.4)
    line3((x, y, 11), (x - 1, y, 11.2), "#4d4f4d", 2.4)

# soft contact shadows, drawn before post so they blur with the frame
def shadow(x0, x1, y0, y1, alpha):
    quad_ground(x0, x1, y0, y1, "#3a3c3a", alpha, z=0.005)


shadow(6.9 + 2.55, 6.9 + 4.2, 13.5, 33.0, 0.32)
for y0 in (4.0, 12.4, 25.0, 29.2, 37.6):
    shadow(-7.6, 6.0, y0 + 2.55, y0 + 3.6, 0.28)

# ---------------------------------------------------------------- building
# The dock wall at x = -8, running along y. The camera is mounted on it.
WALL_TOP = 8.5
poly([(-8, -20, 0), (-8, 140, 0), (-8, 140, WALL_TOP), (-8, -20, WALL_TOP)], "#8d8f8c")
for z in np.arange(0.6, WALL_TOP, 0.6):  # cladding seams
    line3((-8, -20, z), (-8, 140, z), "#7f817e", 1.0, 0.6)
# dock doors and seals
for i, y in enumerate(BAYS[:-1]):
    d0, d1 = y + 0.8, y + 3.4
    poly([(-7.99, d0, 1.25), (-7.99, d1, 1.25), (-7.99, d1, 4.2), (-7.99, d0, 4.2)], "#585b5d")
    for z in np.arange(1.45, 4.2, 0.28):
        line3((-7.98, d0, z), (-7.98, d1, z), "#4c4f51", 1.0, 0.7)
    poly([(-7.95, d0 - 0.3, 1.1), (-7.95, d0, 1.1), (-7.95, d0, 4.4), (-7.95, d0 - 0.3, 4.4)], "#262626")
    poly([(-7.95, d1, 1.1), (-7.95, d1 + 0.3, 1.1), (-7.95, d1 + 0.3, 4.4), (-7.95, d1, 4.4)], "#262626")
    # bumpers and a dock leveller lip
    box(-8, -7.6, d0 + 0.2, d0 + 0.6, 0.9, 1.25, "#222", "#1b1b1b", "#1b1b1b")
    box(-8, -7.6, d1 - 0.6, d1 - 0.2, 0.9, 1.25, "#222", "#1b1b1b", "#1b1b1b")
    # small bay numbers painted above
    x, yv = proj((-7.98, (d0 + d1) / 2, 4.9))
# bay number text, rendered as flat white rectangles of signage
for i, y in enumerate(BAYS[:6]):
    p0 = proj((-7.97, y + 1.6, 5.3))
    p1 = proj((-7.97, y + 2.6, 4.7))
    cx.rectangle(min(p0[0], p1[0]), min(p0[1], p1[1]), abs(p1[0] - p0[0]), abs(p1[1] - p0[1]))
    cx.set_source_rgba(0.85, 0.86, 0.84, 0.9)
    cx.fill()

# ---------------------------------------------------------------- vehicles
def trailer_perp(y0, length=13.6, width=2.55, fill="#c9cbc7"):
    """A trailer backed into a bay: long axis along x."""
    x0, x1 = -7.6, -7.6 + length
    box(x0, x1, y0, y0 + width, 1.25, 4.0, "#d3d5d1", "#b4b6b2", fill)
    box(x0 + 0.3, x1 - 0.3, y0 + 0.25, y0 + width - 0.25, 1.0, 1.25, "#4a4c4a", "#3e403e", "#3a3c3a")
    for wx in (x1 - 3.4, x1 - 2.2):
        for a, b in ((y0 + 0.05, y0 + 0.6), (y0 + width - 0.6, y0 + width - 0.05)):
            box(wx - 0.48, wx + 0.48, a, b, 0.0, 0.96, "#2c2c2c", "#262626", "#202020")
    box(x0 + 6.0, x0 + 6.3, y0 + 0.4, y0 + width - 0.4, 0.0, 1.25, "#333", "#2c2c2c", "#2c2c2c")


# trailers correctly backed into bays (they stop short of the zone)
for y0, fill in ((4.0, "#c9cbc7"), (12.4, "#bfc2bf"), (25.0, "#c6c8c4"), (29.2, "#b9bcb8"), (37.6, "#c4c6c2")):
    trailer_perp(y0, fill=fill)
flush()

# The subject: tractor and trailer lying along Loading Zone C, parallel to
# the wall, inside the markings. Rear doors face the camera, shut.
TX0, TX1 = 6.9, 9.45          # width across the zone
TY0, TY1 = 13.2, 26.8         # trailer body along the zone
box(TX0, TX1, TY0, TY1, 1.2, 4.0, "#e1e2de", "#c4c6c2", "#b9bbb7", back="#a7a9a5")
box(TX0 + 0.2, TX1 - 0.2, TY0 - 0.25, TY0, 1.0, 1.18, "#3a3a3a", "#333", "#2c2c2c")  # bumper
# plate: a light patch, too small to read at this distance
pc = proj(((TX0 + TX1) / 2 + 0.6, TY0 - 0.27, 1.05))
cx.rectangle(pc[0] - 9, pc[1] - 3, 18, 6)
cx.set_source_rgba(0.9, 0.88, 0.75, 0.85)
cx.fill()
# underside, landing gear, axles
box(TX0 + 0.25, TX1 - 0.25, TY0 + 0.2, TY1 - 0.2, 1.0, 1.2, "#4a4c4a", "#3e403e", "#3a3c3a")
for wy in (TY0 + 1.4, TY0 + 2.6):
    for a, b in ((TX0 + 0.05, TX0 + 0.6), (TX1 - 0.6, TX1 - 0.05)):
        box(a, b, wy - 0.48, wy + 0.48, 0.0, 0.96, "#2c2c2c", "#262626", "#202020")
box(TX0 + 0.3, TX1 - 0.3, TY1 - 4.2, TY1 - 3.9, 0.0, 0.9, "#333", "#2a2a2a", "#2a2a2a")
# tractor unit ahead of the trailer
CY0, CY1 = TY1 + 0.3, TY1 + 6.2
box(TX0 + 0.05, TX1 - 0.05, CY0, CY0 + 3.0, 0.9, 1.4, "#2b2c2b", "#232423", "#232423")  # chassis
box(TX0 - 0.05, TX1 + 0.05, CY0 + 2.6, CY1, 1.0, 3.9, "#3b5f86", "#33557a", "#2f4f72")  # cab
box(TX0 + 0.1, TX1 - 0.1, CY1 - 1.3, CY1 - 0.4, 2.6, 3.4, "#1a2530", "#1a2530", "#1a2530")  # window band
for wy in (CY0 + 1.0, CY1 - 1.1):
    for a, b in ((TX0 - 0.02, TX0 + 0.5), (TX1 - 0.5, TX1 + 0.02)):
        box(a, b, wy - 0.5, wy + 0.5, 0.0, 1.0, "#2a2a2a", "#222", "#1e1e1e")

flush()
# rear door seam, hinges and lock bars on the face toward the camera
line3(((TX0 + TX1) / 2, TY0 - 0.01, 1.25), ((TX0 + TX1) / 2, TY0 - 0.01, 3.95), "#7a7c78", 1.6)
for xx in (TX0 + 0.55, TX0 + 1.0, TX1 - 1.0, TX1 - 0.55):
    line3((xx, TY0 - 0.02, 1.3), (xx, TY0 - 0.02, 3.9), "#6e706c", 1.1, 0.8)
for yy in np.arange(TY0 + 0.6, TY1, 0.62):
    line3((TX1 + 0.01, yy, 1.25), (TX1 + 0.01, yy, 3.98), "#b3b5b1", 1.0, 0.55)
line3((TX1 + 0.01, TY0, 3.98), (TX1 + 0.01, TY1, 3.98), "#9fa19d", 1.6, 0.8)
line3((TX1 + 0.01, TY0, 1.25), (TX1 + 0.01, TY1, 1.25), "#8f918d", 1.6, 0.8)

# ---------------------------------------------------------------- post
buf = np.frombuffer(surf.get_data(), np.uint8).reshape(H, W, 4)[:, :, :3].copy()
img = buf.astype(np.float32) / 255.0

# low-frequency grime on the concrete
noise = cv2.resize(rng.normal(0, 1, (H // 60, W // 60)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
img *= (1 + 0.018 * noise)[:, :, None]

# overcast light falling off toward the far yard, a cool CCTV cast
yy = np.linspace(0, 1, H)[:, None]
img *= (0.9 + 0.12 * yy)[:, :, None]
img = img * np.array([0.98, 1.01, 0.97])  # BGR order: slight green cast
gray = img.mean(axis=2, keepdims=True)
img = gray + (img - gray) * 0.72  # washed out colour

# optics: slight softness, vignette, then sensor noise and compression
img = cv2.GaussianBlur(img, (0, 0), 1.1)
xx = np.linspace(-1, 1, W)[None, :]
vig = 1 - 0.22 * (xx**2 + (yy * 2 - 1) ** 2)
img *= vig[:, :, None]
img += rng.normal(0, 0.018, img.shape).astype(np.float32)
img = np.clip(img, 0, 1)
out8 = (img * 255).astype(np.uint8)
ok, enc = cv2.imencode(".jpg", out8, [cv2.IMWRITE_JPEG_QUALITY, 62])
out8 = cv2.imdecode(enc, cv2.IMREAD_COLOR)

os.makedirs(OUT, exist_ok=True)
cv2.imwrite(os.path.join(OUT, "dock-03-simulated.jpg"), out8, [cv2.IMWRITE_JPEG_QUALITY, 84])

# where the subject lands, so the interface can place its box over it
corners = [
    proj((x, y, z))
    for x in (TX0, TX1)
    for y in (TY0 - 0.3, CY1)
    for z in (0.0, 4.0)
]
xs = [c[0] for c in corners]
ys = [c[1] for c in corners]
geo = {
    "box": {
        "left": round(min(xs) / W * 100, 2),
        "top": round(min(ys) / H * 100, 2),
        "width": round((max(xs) - min(xs)) / W * 100, 2),
        "height": round((max(ys) - min(ys)) / H * 100, 2),
    },
    "zone": [
        [round(proj((x, y, 0))[0] / W * 100, 2), round(proj((x, y, 0))[1] / H * 100, 2)]
        for x, y in ((ZX0, ZY0), (ZX1, ZY0), (ZX1, ZY1), (ZX0, ZY1))
    ],
}
with open(os.path.join(OUT, "dock-03-geometry.json"), "w") as f:
    json.dump(geo, f, indent=2)
# Keep the interface's evidence config in step with the render.
cfg_path = os.path.join(os.path.dirname(__file__), "..", "data", "evidence.json")
with open(cfg_path) as f:
    cfg = json.load(f)
frame = cfg["frames"]["evt-2291"]
frame["box"] = geo["box"]
frame["zone"] = geo["zone"]
frame["anchor"] = {"x": round(geo["box"]["left"] + geo["box"]["width"] * 0.5, 2), "y": geo["box"]["top"]}
with open(cfg_path, "w") as f:
    json.dump(cfg, f, indent=2)
    f.write("\n")
print(json.dumps(geo))
