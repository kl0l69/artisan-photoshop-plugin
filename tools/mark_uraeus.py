#!/usr/bin/env python3
"""ARTISAN cobra mark - flat vector uraeus (v60).

A rearing cobra seen from the side, standing upright:
  body   straight vertical column, slight taper, small flare at the top,
         cut flat at the base
  hood   a shield rising behind the head, taller than wide, four shallow
         scallops on its rear edge, its front edge dropping steeply behind
         the skull so the whole head stands clear of it
  head   the same head, untouched, in profile facing right, at the top of
         the hood with its jaw about three quarters of the way up

emerald #0B3D2E | near-black #07120E | gold #E0A526 (eye + fang tips only)
One outline weight. No gradients.
"""
import math
import sys
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union

E = "#0B3D2E"
K = "#07120E"
G = "#E0A526"
OW = 13.0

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
    "a": dict(k=1.45, t=(250.0, 300.0), body_w=245, base_y=900.0,
              body_top=610.0, scallops=4, depth=11.0, hood_w=1.00),
    "b": dict(k=1.45, t=(258.0, 306.0), body_w=260, base_y=910.0,
              body_top=620.0, scallops=4, depth=12.0, hood_w=1.10),
    "c": dict(k=1.55, t=(244.0, 298.0), body_w=235, base_y=895.0,
              body_top=605.0, scallops=4, depth=10.0, hood_w=0.94),
}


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
    a = math.radians(0.0)
    ca, sa = math.cos(a), math.sin(a)
    px, py = HEAD_PIVOT
    tx, ty = v["t"]
    return [(tx + (x - px) * v["k"] * ca + (y - py) * v["k"] * sa,
             ty - (x - px) * v["k"] * sa + (y - py) * v["k"] * ca) for x, y in pts]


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


def geometry(v):
    hp = place(HEAD, v)
    hx0 = min(p[0] for p in hp)
    hx1 = max(p[0] for p in hp)
    hy0 = min(p[1] for p in hp)
    hy1 = max(p[1] for p in hp)
    hw = v["hood_w"]
    by, btop, bw = v["base_y"], v["body_top"], v["body_w"]
    cx = hx0 + bw * 0.30

    body = [
        (cx - bw * 0.50, by),
        (cx - bw * 0.47, by - 110),
        (cx - bw * 0.44, by - 220),
        (cx - bw * 0.42, btop + 60),
        (cx - bw * 0.56, btop + 24),
        (cx - bw * 0.54, btop - 14),
        (cx + bw * 0.44, btop - 14),
        (cx + bw * 0.46, btop + 24),
        (cx + bw * 0.30, btop + 60),
        (cx + bw * 0.32, by - 220),
        (cx + bw * 0.35, by - 110),
        (cx + bw * 0.38, by),
    ]

    rear = [
        (hx0 - 250 * hw, btop + 30),
        (hx0 - 282 * hw, btop - 100),
        (hx0 - 276 * hw, btop - 240),
        (hx0 - 250 * hw, btop - 360),
        (hx0 - 214 * hw, hy0 - 30),
    ]
    top = [
        (hx0 - 214 * hw, hy0 - 18),
        (hx0 - 160 * hw, hy0 - 62),
        (hx0 - 80 * hw, hy0 - 74),
        (hx0 - 10 * hw, hy0 - 56),
        (hx0 + 26 * hw, hy0 - 6),
    ]
    front = [
        (hx0 + 26 * hw, hy0 - 6),
        (hx0 + 46 * hw, hy0 + 110),
        (hx0 + 96 * hw, hy0 + 236),
        (hx0 + 162 * hw, hy0 + 330),
        (hx0 + 188 * hw, btop - 30),
        (hx0 + 182 * hw, btop + 40),
    ]
    base = [
        (hx0 + 182 * hw, btop + 40),
        (hx0 - 40 * hw, btop + 44),
        (hx0 - 250 * hw, btop + 30),
    ]
    hood = []
    hood += scalloped(rear, 160, v["scallops"], v["depth"])
    hood += scalloped(top, 90, 0, 0.0)
    hood += scalloped(front, 100, 0, 0.0)
    hood += scalloped(base, 70, 0, 0.0)
    return hp, hood, body


def build(v):
    hp, hood, body = geometry(v)
    head_g = Polygon(catmull(hp, 14, closed=True))
    hood_g = Polygon(catmull(hood, 8, closed=True))
    body_g = Polygon(catmull(body, 10, closed=True))
    hb = head_g.bounds
    tab = Polygon([(hb[0] - 40, hb[1] + 60), (hb[0] + 40, hb[1] + 60),
                   (hb[0] + 40, hb[3] - 20), (hb[0] - 40, hb[3] - 20)])
    parts = [g.buffer(0) for g in (head_g, hood_g, body_g, tab)]
    parts = [g for g in parts if not g.is_empty]
    solid = unary_union(parts)
    if isinstance(solid, MultiPolygon):
        raise SystemExit("ERROR: silhouette split into %d pieces" % len(solid.geoms))
    return solid


def svg(vname):
    v = VARIANTS[vname]
    solid = build(v)
    ext = list(solid.exterior.coords)
    minx, miny, maxx, maxy = solid.bounds
    m = OW / 2.0 + 6
    vx, vy = minx - m, miny - m
    vw, vh = (maxx - minx) + 2 * m, (maxy - miny) + 2 * m
    o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="%.1f %.1f %.1f %.1f" '
         'width="1024" height="1024">' % (vx, vy, vw, vh)]
    o.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%.1f" '
             'stroke-linejoin="round"/>' % (path_of(ext), E, K, OW))
    tx, ty = v["t"]
    px, py = HEAD_PIVOT
    o.append('<g transform="translate(%.2f %.2f) scale(%.4f) translate(%.2f %.2f)">'
             % (tx, ty, v["k"], -px, -py))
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
    vname = sys.argv[1] if len(sys.argv) > 1 else "a"
    out = sys.argv[2] if len(sys.argv) > 2 else "artisan-mark.svg"
    s, box = svg(vname)
    open(out, "w").write(s)
    print("wrote %s variant %s viewBox %.0f %.0f %.0f %.0f  h/w %.2f"
          % (out, vname, *box, box[3] / box[2]))
