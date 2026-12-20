#!/usr/bin/env python3
"""ARTISAN cobra mark - flat vector emblem (v32, head + spread hood).

A cobra head in profile facing right, sitting in the notch between the two
lobes of a spread hood seen from the viewer: the hood is wider than tall, its
free edge carries five shallow scallops, and its base is cropped with a
shallow arc. No neck, no tail.

emerald #0B3D2E | near-black #07120E | gold #E0A526 (eye + fang tips only)
"""
import math
import sys
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union

E = "#0B3D2E"
K = "#07120E"
G = "#E0A526"
OW = 13.0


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


# ---------------------------------------------------------------- head
HEAD = [
    (900, 200), (868, 176), (826, 158), (778, 148), (734, 146), (706, 152),
    (682, 172), (668, 198), (666, 226), (676, 246),
    (700, 258), (744, 262), (796, 250), (844, 234), (876, 218), (892, 208),
]
SKULL = [(668, 198), (666, 226), (676, 246)]
MOUTH = [(884, 208), (844, 222), (796, 234), (752, 244), (718, 250)]
FANGS = [((834, 226), (846, 226), (840, 258)), ((802, 236), (814, 236), (808, 268))]
EYE = dict(cx=716, cy=186, rx=30, ry=26, sw=7, sh=30)
HEAD_PIVOT = (676.0, 246.0)

VARIANTS = {
    "prof": dict(k=1.85, tilt=20.0, depth=18.0, t=(700.0, 500.0),
                 fw=300.0, ft=150.0, fb=900.0),
    "prof2": dict(k=1.95, tilt=16.0, depth=19.0, t=(720.0, 500.0),
                  fw=330.0, ft=140.0, fb=920.0),
    "prof3": dict(k=1.75, tilt=24.0, depth=17.0, t=(690.0, 510.0),
                  fw=280.0, ft=170.0, fb=880.0),
}


def place(pts, v):
    a = math.radians(v["tilt"])
    ca, sa = math.cos(a), math.sin(a)
    px, py = HEAD_PIVOT
    tx, ty = v["t"]
    out = []
    for x, y in pts:
        dx, dy = (x - px) * v["k"], (y - py) * v["k"]
        out.append((tx + dx * ca + dy * sa, ty - dx * sa + dy * ca))
    return out


def scalloped(pts, n, scallops, depth):
    c = catmull(pts, max(6, int(n / max(1, len(pts) - 1))))
    m = len(c)
    cx = sum(p[0] for p in c) / m
    cy = sum(p[1] for p in c) / m
    out = []
    for i, p in enumerate(c):
        u = i / (m - 1.0)
        d = depth * math.sin(math.pi * ((u * scallops) % 1.0))
        a = c[max(0, i - 1)]
        b = c[min(m - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        L = math.hypot(tx, ty) or 1.0
        nx, ny = ty / L, -tx / L
        if nx * (p[0] - cx) + ny * (p[1] - cy) < 0:
            nx, ny = -nx, -ny
        out.append((p[0] + nx * d, p[1] + ny * d))
    return out


def hood_points(v):
    """hood standing behind the head, seen with the head: a shield, widest
    near the top, scalloped along its free edge, cropped at the base"""
    pts = place(HEAD, v)
    hx0 = min(p[0] for p in pts)
    hy1 = max(p[1] for p in pts)
    fw, ft, fb = v["fw"], v["ft"], v["fb"]
    fx = hx0 + 40.0
    cx = fx - fw
    top = [
        (fx + 30, hy1 - 90),
        (fx - 30, ft + 150),
        (fx - 110, ft + 60),
        (cx + 30, ft),
        (cx - 40, ft + 90),
    ]
    backedge = [
        (cx - 40, ft + 90),
        (cx - 90, ft + 300),
        (cx - 60, ft + 540),
        (cx + 40, fb - 80),
    ]
    base = [
        (cx + 40, fb - 80),
        (cx + 200, fb),
        (fx - 120, fb + 16),
        (fx - 20, fb - 60),
    ]
    frontedge = [
        (fx - 20, fb - 60),
        (fx - 60, hy1 + 200),
        (fx + 10, hy1 + 40),
        (fx + 30, hy1 - 90),
    ]
    out = []
    out += scalloped(top, 140, 2, v["depth"])
    out += scalloped(backedge, 140, 1, v["depth"])
    out += scalloped(base, 90, 1, v["depth"] * 0.7)
    out += scalloped(frontedge, 90, 1, v["depth"])
    return out


def build(v):
    head = Polygon(catmull(place(HEAD, v), 14, closed=True))
    hood = Polygon(catmull(hood_points(v), 6, closed=True))
    pts = place(HEAD, v)
    hy1 = max(p[1] for p in pts)
    back = [p for p in pts if abs(p[1] - hy1) < 1.0][0][0]
    tab = Polygon([(back - 60, hy1 - 90), (back + 60, hy1 - 90),
                   (back + 60, hy1 + 40), (back - 60, hy1 + 40)])
    parts = [g.buffer(0) for g in (head, hood, tab)]
    parts = [g for g in parts if not g.is_empty]
    body = unary_union(parts)
    if isinstance(body, MultiPolygon):
        raise SystemExit("ERROR: silhouette split into %d pieces - head and "
                         "hood do not overlap" % len(body.geoms))
    return body


def svg(vname):
    v = VARIANTS[vname]
    body = build(v)
    ext = list(body.exterior.coords)
    minx, miny, maxx, maxy = body.bounds
    m = OW / 2.0 + 6
    vx, vy = minx - m, miny - m
    vw, vh = (maxx - minx) + 2 * m, (maxy - miny) + 2 * m
    o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="%.1f %.1f %.1f %.1f" '
         'width="1024" height="1024">' % (vx, vy, vw, vh)]
    o.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%.1f" '
             'stroke-linejoin="round"/>' % (path_of(ext), E, K, OW))
    tx, ty = v["t"]
    px, py = HEAD_PIVOT
    o.append('<g transform="translate(%.2f %.2f) rotate(%.2f) scale(%.4f) '
             'translate(%.2f %.2f)">' % (tx, ty, -v["tilt"], v["k"], -px, -py))
    kk = 1.0 / v["k"]
    o.append('<path d="%s" fill="none" stroke="%s" stroke-width="%.2f" '
             'stroke-linecap="round"/>'
             % (path_of(catmull(SKULL, 14), False), K, OW * kk))
    o.append('<path d="%s" fill="none" stroke="%s" stroke-width="%.2f" '
             'stroke-linecap="round"/>'
             % (path_of(catmull(MOUTH, 12), False), K, OW * 0.72 * kk))
    for a, b, c in FANGS:
        o.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%.2f"/>'
                 % (path_of([a, b, c]), K, K, OW * 0.2 * kk))
        tip = ((c[0] + (a[0] - c[0]) * 0.42, c[1] + (a[1] - c[1]) * 0.42),
               (c[0] + (b[0] - c[0]) * 0.42, c[1] + (b[1] - c[1]) * 0.42), c)
        o.append('<path d="%s" fill="%s"/>' % (path_of(list(tip)), G))
    e = EYE
    o.append('<ellipse cx="%d" cy="%d" rx="%d" ry="%d" fill="%s" stroke="%s" '
             'stroke-width="%.2f"/>'
             % (e["cx"], e["cy"], e["rx"], e["ry"], G, K, OW * 0.45 * kk))
    o.append('<ellipse cx="%d" cy="%d" rx="%d" ry="%d" fill="%s"/>'
             % (e["cx"], e["cy"], e["sw"], e["sh"], K))
    o.append('</g></svg>')
    return "\n".join(o), (vx, vy, vw, vh)


if __name__ == "__main__":
    vname = sys.argv[1] if len(sys.argv) > 1 else "j"
    out = sys.argv[2] if len(sys.argv) > 2 else "artisan-mark.svg"
    s, box = svg(vname)
    open(out, "w").write(s)
    print("wrote %s variant %s viewBox %.0f %.0f %.0f %.0f ratio %.2f"
          % (out, vname, *box, box[2] / box[3]))
