#!/usr/bin/env python3
"""ARTISAN cobra mark - two-tone emblem (v70).

The head in emerald, a dark hood behind and above it, so the two shapes
separate instantly and the snout stops reading as a beak. Gold only in the
eye and the fang tips. Cropped tight: the head fills about seventy percent of
the canvas width, nothing below the jaw but the hood's lower edge closing the
mark.
"""
import math
import sys

E = "#0B3D2E"
K = "#07120E"
G = "#E0A526"
OW = 13.0

HEAD = [
    (846, 196), (855, 208), (849, 224), (836, 236),
    (816, 246), (790, 254), (762, 260), (734, 264), (706, 266),
    (690, 260), (676, 246), (664, 226), (656, 202), (658, 176),
    (666, 154), (686, 146), (706, 143), (726, 148), (744, 146),
    (766, 152), (792, 160), (818, 172), (838, 184),
]
SKULL = []
MOUTH = [(712, 252), (742, 246), (772, 239), (802, 231)]
FANGS = []
TOOTH = [((784, 236), (796, 234), (789, 244))]
EYE = dict(cx=716, cy=186, rx=30, ry=26, sw=7, sh=30)
HEAD_PIVOT = (680.0, 250.0)

VARIANTS = {
    "a": dict(head_w=700.0, head_left=275.0, jaw=880.0, scallops=4, depth=14.0,
              fl=0.26, ft=0.30, fb=0.10),
    "b": dict(head_w=800.0, head_left=200.0, jaw=880.0, scallops=4, depth=13.0,
              fl=0.20, ft=0.24, fb=0.07),
    "c": dict(head_w=760.0, head_left=230.0, jaw=880.0, scallops=4, depth=14.0,
              fl=0.23, ft=0.27, fb=0.08),
}
_HX0 = min(p[0] for p in HEAD)
_HX1 = max(p[0] for p in HEAD)
_HY1 = max(p[1] for p in HEAD)
_PX, _PY = HEAD_PIVOT
for _v in VARIANTS.values():
    _v["k"] = _v["head_w"] / (_HX1 - _HX0)
    _v["t"] = (_v["head_left"] - (_HX0 - _PX) * _v["k"],
               _v["jaw"] - (_HY1 - _PY) * _v["k"])


def catmull(pts, n=16, closed=False):
    p = list(pts)
    if closed:
        p = [pts[-1]] + list(pts) + [pts[0], pts[1]]
    else:
        p = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(len(p) - 3):
        p0, p1, p2, p3 = p[i], p[i + 1], p[i + 2], p[i + 3]
        for j in range(n):
            t = j / n
            t2, t3 = t * t, t * t * t
            out.append((
                0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t
                       + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
                       + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
                0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t
                       + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
                       + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)))
    if not closed:
        out.append(pts[-1])
    return out


def path_of(coords, close=True):
    d = "M %.1f %.1f " % coords[0] + " ".join("L %.1f %.1f" % p for p in coords[1:])
    return d + (" Z" if close else "")


def place(pts, v):
    px, py = HEAD_PIVOT
    tx, ty = v["t"]
    return [(tx + (x - px) * v["k"], ty + (y - py) * v["k"]) for x, y in pts]


def scalloped(pts, n, scallops, depth):
    c = catmull(pts, max(6, int(n / max(1, len(pts) - 1))))
    m = len(c)
    cx = sum(p[0] for p in c) / m
    cy = sum(p[1] for p in c) / m
    out = []
    for i, p in enumerate(c):
        u = i / (m - 1.0)
        d = depth * math.sin(math.pi * ((u * scallops) % 1.0)) if scallops else 0.0
        a = c[max(0, i - 1)]
        b = c[min(m - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        L = math.hypot(tx, ty) or 1.0
        nx, ny = ty / L, -tx / L
        if nx * (p[0] - cx) + ny * (p[1] - cy) < 0:
            nx, ny = -nx, -ny
        out.append((p[0] + nx * d, p[1] + ny * d))
    return out


def head_placed(v):
    return place(HEAD, v)


def hood_points(v):
    """the hood as a flare that hugs the head: caps the skull, flares out
    behind it, closes just under the jaw. four shallow scallops down the rear
    edge, top edge curving forward over the back of the skull."""
    hp = head_placed(v)
    hl = min(p[0] for p in hp)
    hr = max(p[0] for p in hp)
    ht = min(p[1] for p in hp)
    jaw = max(p[1] for p in hp)
    W = hr - hl
    H = jaw - ht
    L = hl - W * v["fl"]
    T = ht - H * v["ft"]
    B = jaw + H * v["fb"]
    span = B - T
    rear = [
        (hl + W * 0.08, B),
        (L + W * 0.06, B - span * 0.18),
        (L, B - span * 0.45),
        (L + W * 0.03, B - span * 0.68),
        (L + W * 0.14, T + span * 0.12),
        (hl + W * 0.30, T),
    ]
    crown = [
        (hl + W * 0.30, T),
        (hl + W * 0.50, T + span * 0.06),
        (hl + W * 0.70, T + span * 0.18),
        (hl + W * 0.80, T + span * 0.32),
    ]
    front = [
        (hl + W * 0.80, T + span * 0.32),
        (hl + W * 0.84, B - span * 0.35),
        (hl + W * 0.60, B),
    ]
    base = [(hl + W * 0.60, B), (hl + W * 0.34, B + span * 0.025), (hl + W * 0.08, B)]
    out = []
    out += scalloped(rear, 170, v["scallops"], v["depth"])
    out += scalloped(crown, 110, 0, 0.0)
    out += scalloped(front, 80, 0, 0.0)
    out += scalloped(base, 60, 0, 0.0)
    return out


def svg(vname):
    v = VARIANTS[vname]
    hp = place(HEAD, v)
    hood = catmull(hood_points(v), 8, closed=True)
    head = catmull(hp, 14, closed=True)
    xs = [p[0] for p in hood] + [p[0] for p in head]
    ys = [p[1] for p in hood] + [p[1] for p in head]
    m = OW + 8
    minx, maxx = min(xs) - m, max(xs) + m
    miny, maxy = min(ys) - m, max(ys) + m
    vw, vh = maxx - minx, maxy - miny
    side = max(vw, vh)
    vx = minx - (side - vw) / 2.0
    vy = miny - (side - vh) / 2.0
    o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="%.1f %.1f %.1f %.1f" '
         'width="1024" height="1024">' % (vx, vy, side, side)]
    o.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%.1f" '
             'stroke-linejoin="round"/>' % (path_of(hood), K, K, OW))
    o.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%.1f" '
             'stroke-linejoin="round"/>' % (path_of(head), E, K, OW))
    tx, ty = v["t"]
    px, py = HEAD_PIVOT
    o.append('<g transform="translate(%.2f %.2f) scale(%.4f) translate(%.2f %.2f)">'
             % (tx, ty, v["k"], -px, -py))
    kk = 1.0 / v["k"]
    if len(SKULL) > 1:
        o.append('<path d="%s" fill="none" stroke="%s" stroke-width="%.2f" '
                 'stroke-linecap="round"/>'
                 % (path_of(catmull(SKULL, 14), False), K, OW * kk))
    if len(MOUTH) > 1:
        o.append('<path d="%s" fill="none" stroke="%s" stroke-width="%.2f" '
                 'stroke-linecap="round"/>'
                 % (path_of(catmull(MOUTH, 12), False), K, OW * 0.72 * kk))
    for a, b, c in FANGS:
        o.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%.2f"/>'
                 % (path_of([a, b, c]), K, K, OW * 0.2 * kk))
    for a, b, c in TOOTH:
        o.append('<path d="%s" fill="%s"/>' % (path_of([a, b, c]), G))
    e = EYE
    o.append('<ellipse cx="%d" cy="%d" rx="%d" ry="%d" fill="%s" stroke="%s" '
             'stroke-width="%.2f"/>'
             % (e["cx"], e["cy"], e["rx"], e["ry"], G, K, OW * 0.45 * kk))
    o.append('<ellipse cx="%d" cy="%d" rx="%d" ry="%d" fill="%s"/>'
             % (e["cx"], e["cy"], e["sw"], e["sh"], K))
    o.append('</g></svg>')
    return "\n".join(o), (vx, vy, side, side)


if __name__ == "__main__":
    vname = sys.argv[1] if len(sys.argv) > 1 else "a"
    out = sys.argv[2] if len(sys.argv) > 2 else "artisan-mark.svg"
    s, box = svg(vname)
    open(out, "w").write(s)
    print("wrote %s variant %s viewBox %.0f %.0f %.0f %.0f" % (out, vname, *box))
