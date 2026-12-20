#!/usr/bin/env python3
"""ARTISAN mark - a snake coiled into the letter A (v90).

The A carries legibility at 48px; the snake carries meaning. One body: a
tapering tail at the bottom left, up the left leg, the head at the apex with
the hood flared behind it, down the right leg, and the crossbar is the body
crossing back over itself.
"""
import math
import sys

E = "#0B3D2E"      # body emerald
K = "#07120E"      # hood / second coil
G = "#E8A33D"      # gold
OW = 13.0

HEAD = [
    # nose -> underside -> jaw
    (846, 196), (855, 208), (849, 224), (836, 236),
    (816, 246), (790, 254), (762, 260), (734, 264), (706, 266),
    # neck, then the hood flares back and down, always below the skull's top
    (662, 238), (622, 288), (582, 340), (542, 376), (502, 382),
    (470, 352), (456, 300), (452, 240), (462, 186), (486, 152),
    (522, 136), (566, 146), (618, 162), (672, 150), (720, 128),
    # top of the skull -> nose
    (744, 146), (766, 152), (792, 160), (818, 172), (838, 184),
]
# the skull's back: where the emerald head gives way to the dark hood, no line
SKULL_BACK = [(722, 136), (700, 145), (672, 158), (656, 180), (653, 206),
              (660, 230), (676, 250), (694, 262), (706, 266)]
HOOD_OUTER = [(706, 266), (662, 238), (622, 288), (582, 340), (542, 376),
              (502, 382), (470, 352), (456, 300), (452, 240), (462, 186),
              (486, 152), (522, 138), (566, 144), (620, 150), (676, 148),
              (722, 136)]
# the A's apex: closes the valley between the two blunt leg ends into one peak
APEX_TOP = [(432.8, 197.0), (470.0, 181.0), (519.0, 174.0), (566.0, 176.0),
            (605.6, 185.6)]
APEX_FOOT = [(510.4, 222.4), (519.2, 251.0)]
MOUTH = [(712, 252), (742, 246), (772, 239), (802, 231)]
TOOTH = [((784, 236), (796, 234), (789, 244))]
EYE = dict(cx=716, cy=186, rx=30, ry=26, sw=7, sh=30)
HCX, HCY = 754.5, 205.5     # head local centre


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


def unit(v):
    l = math.hypot(*v) or 1.0
    return (v[0] / l, v[1] / l)


def ribbon(pts, ws):
    """offset a centreline into a closed polygon with mitered (sharp) corners"""
    n = len(pts)
    left, right = [], []
    for i, (p, w) in enumerate(zip(pts, ws)):
        if i == 0:
            d = unit((pts[1][0] - p[0], pts[1][1] - p[1])); m = 1.0
        elif i == n - 1:
            d = unit((p[0] - pts[-2][0], p[1] - pts[-2][1])); m = 1.0
        else:
            d1 = unit((p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]))
            d2 = unit((pts[i + 1][0] - p[0], pts[i + 1][1] - p[1]))
            d = unit((d1[0] + d2[0], d1[1] + d2[1]))
            cos = d1[0] * d2[0] + d1[1] * d2[1]
            m = 1.0 / max(0.30, math.sqrt((1 + cos) / 2))
        nx, ny = -d[1], d[0]
        left.append((p[0] + nx * w / 2 * m, p[1] + ny * w / 2 * m))
        right.append((p[0] - nx * w / 2 * m, p[1] - ny * w / 2 * m))
    return left + list(reversed(right))


def rot(p, a, c):
    ca, sa = math.cos(a), math.sin(a)
    x, y = p[0] - c[0], p[1] - c[1]
    return (c[0] + x * ca - y * sa, c[1] + x * sa + y * ca)


def xform(pts, v):
    s, a = v["hs"], v["ha"]
    dx, dy = v["hx"] - HCX, v["hy"] - HCY
    out = []
    for x, y in pts:
        q = rot((HCX + (x - HCX) * s, HCY + (y - HCY) * s), a, (HCX, HCY))
        out.append((q[0] + dx, q[1] + dy))
    return out


def xform_local(pts, v):
    return xform(pts, v)


def hood_local(v):
    hl, hr = min(p[0] for p in HEAD), max(p[0] for p in HEAD)
    ht, jaw = min(p[1] for p in HEAD), max(p[1] for p in HEAD)
    W, H = hr - hl, jaw - ht
    L = hl - W * v["fl"]
    T = ht - H * v["ft"]
    B = jaw + H * v["fb"]
    span = B - T
    rear = [
        (hl + W * 0.08, B), (L + W * 0.06, B - span * 0.18), (L, B - span * 0.45),
        (L + W * 0.03, B - span * 0.68), (L + W * 0.14, T + span * 0.12),
        (hl + W * 0.30, T),
    ]
    crown = [
        (hl + W * 0.30, T), (hl + W * 0.42, T + span * 0.05),
        (hl + W * 0.55, T + span * 0.14), (hl + W * 0.60, T + span * 0.26),
    ]
    front = [
        (hl + W * 0.60, T + span * 0.26), (hl + W * 0.63, B - span * 0.30),
        (hl + W * 0.50, B),
    ]
    base = [(hl + W * 0.50, B), (hl + W * 0.30, B + span * 0.02), (hl + W * 0.08, B)]
    rc = catmull(rear, 14)
    cx = sum(p[0] for p in rc) / len(rc)
    cy = sum(p[1] for p in rc) / len(rc)
    out = []
    m = len(rc)
    for i, p in enumerate(rc):
        u = i / (m - 1.0)
        d = (v["hdepth"] * math.sin(math.pi * ((u * v["hscallop"]) % 1.0)))
        dx, dy = p[0] - cx, p[1] - cy
        l = math.hypot(dx, dy) or 1.0
        out.append((p[0] - dx / l * d, p[1] - dy / l * d))
    out += catmull(crown, 12)
    out += catmull(front, 10)
    out += catmull(base, 8)
    return out


def scallop(pts, count, depth, axis):
    """push a shallow scallop into a run of points"""
    out = []
    m = len(pts)
    for i, p in enumerate(pts):
        u = i / (m - 1.0)
        d = depth * math.sin(math.pi * ((u * count) % 1.0))
        out.append((p[0] + axis[0] * d, p[1] + axis[1] * d))
    return out


def svg(v):
    BASE = v["base"]
    left = [(206, 946), (214, 872), (228, 800), (258, 700), (310, 570),
            (370, 430), (420, 330), (456, 256), (476, 224)]
    lw = [102] * 9
    right = [(558, 204), (592, 292), (630, 392), (684, 520), (752, 690),
             (800, 780), (846, 946)]
    rw = [102] * 7
    body = [ribbon(left, lw), ribbon(right, rw)]
    bar = ribbon([(v["barx0"], v["bary"]), (v["barx1"], v["bary"])],
                 [v["barw"], v["barw"]])
    # short pointed tail off the outer side of the left foot
    tail = ribbon([(216, v["base"] - 96), (188, v["base"] - 92), (160, v["base"] - 88)],
                  [72, 46, 18])

    head = catmull(xform(HEAD, v), 14, closed=True)
    hood = catmull(xform(HOOD_OUTER + SKULL_BACK[1:-1], v), 10, closed=True)
    apex = catmull(APEX_TOP, 14, closed=False) + APEX_FOOT

    allpts = head + hood + bar + tail + apex + [p for poly in body for p in poly]
    xs = [p[0] for p in allpts]
    ys = [min(BASE, p[1]) for p in allpts]
    m = OW + 8
    minx, maxx = min(xs) - m, max(xs) + m
    miny, maxy = min(ys) - m, max(ys) + m
    vw, vh = maxx - minx, maxy - miny
    side = vw / v["fill"]
    vx = (minx + maxx) / 2.0 - side / 2.0 + v.get("dx", 0.0)
    vy = (miny + maxy) / 2.0 - side / 2.0 + v.get("dy", 0.0)

    cid = "cut"
    o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="%.1f %.1f %.1f %.1f" '
         'width="1024" height="1024">' % (vx, vy, side, side)]
    o.append('<defs><clipPath id="%s"><rect x="%.1f" y="%.1f" width="%.1f" '
             'height="%.1f"/></clipPath></defs>'
             % (cid, vx - 40, vy - 40, side + 80, (BASE - vy) + 40))
    o.append('<g clip-path="url(#%s)">' % cid)
    s = v["hs"]
    hk = v.get("hstroke", 1.0)          # head outline weight, relative to the letter's
    dk = max(s, v.get("dstroke", 0.5))  # mouth / eye ring, floored so they still read
    letter = body + [bar] + [tail] + [apex]
    for poly in letter + [head]:
        w = OW * 2 * (hk if poly is head else 1.0)
        lj = "round" if poly is head else v.get("ljoin", "miter")
        o.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%.2f" '
                 'stroke-linejoin="%s" stroke-miterlimit="6"/>'
                 % (path_of(poly), K, K, w, lj))
    for poly in letter + [head]:
        w = OW * 0.9 * (hk if poly is head else 1.0)
        lj = "round" if poly is head else v.get("ljoin", "miter")
        o.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%.2f" '
                 'stroke-linejoin="%s" stroke-miterlimit="6"/>'
                 % (path_of(poly), E, E, w, lj))
    # hood: a fill change inside the one silhouette, no line of its own
    if v.get("hooddark", 1):
        o.append('<path d="%s" fill="%s"/>' % (path_of(hood), K))
    # one emerald stroke around the whole head+hood silhouette
    o.append('<path d="%s" fill="none" stroke="%s" stroke-width="%.2f" '
             'stroke-linejoin="round"/>' % (path_of(head), E, OW * hk))

    def tp(pts):
        return xform_local(pts, v)
    o.append('<path d="%s" fill="none" stroke="%s" stroke-width="%.2f" '
             'stroke-linecap="round"/>'
             % (path_of(tp(catmull(MOUTH, 12)), False), K, OW * 0.72 * dk))
    for a2, b2, c2 in TOOTH:
        o.append('<path d="%s" fill="%s"/>' % (path_of(tp([a2, b2, c2])), G))
    ec = tp([(EYE["cx"], EYE["cy"])])[0]
    o.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="%s" '
             'stroke="%s" stroke-width="%.2f"/>'
             % (ec[0], ec[1], EYE["rx"] * s, EYE["ry"] * s, G, K, OW * 0.45 * dk))
    o.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="%s"/>'
             % (ec[0], ec[1], EYE["sw"] * s, EYE["sh"] * s, K))
    o.append('</g></svg>')
    return "\n".join(o), (vx, vy, side, side)


VARIANTS = {
    "n": dict(tail=(148, 878), barx0=288, barx1=712, bary=652, barw=90,
              hs=0.333, ha=math.radians(-15), hx=547.5, hy=151.5,
              fl=0.50, ft=0.55, fb=0.02, fill=0.79, base=880.0,
              dx=-7.0, dy=-6.5, hooddark=0, hstroke=1.0),
    "o": dict(tail=(148, 878), barx0=288, barx1=712, bary=652, barw=90,
              hs=0.333, ha=math.radians(-15), hx=547.5, hy=151.5,
              fl=0.50, ft=0.55, fb=0.02, fill=0.79, base=880.0,
              dx=-7.0, dy=-6.5, hooddark=0, hstroke=0.333),
    "q": dict(tail=(148, 878), barx0=288, barx1=712, bary=652, barw=90,
              hs=0.333, ha=math.radians(-15), hx=547.5, hy=151.5,
              fl=0.50, ft=0.55, fb=0.02, fill=0.79, base=880.0,
              dx=-7.0, dy=-6.5, hooddark=0, hstroke=1.0, ljoin="round"),
    "s": dict(tail=(148, 878), barx0=288, barx1=712, bary=652, barw=90,
              hs=0.333, ha=math.radians(-15), hx=552.0, hy=158.0,
              fl=0.50, ft=0.55, fb=0.02, fill=0.79, base=880.0,
              dx=-7.0, dy=-6.5, hooddark=0, hstroke=1.0, ljoin="round"),
    "r": dict(tail=(148, 878), barx0=288, barx1=712, bary=652, barw=90,
              hs=0.333, ha=math.radians(-15), hx=547.5, hy=151.5,
              fl=0.50, ft=0.55, fb=0.02, fill=0.79, base=880.0,
              dx=-7.0, dy=-6.5, hooddark=0, hstroke=1.0, ljoin="round"),
    "a": dict(tail=(148, 878), barx0=288, barx1=712, bary=652, barw=90,
              hs=1.10, ha=math.radians(-15), hx=500, hy=200,
              fl=0.50, ft=0.55, fb=0.02, fill=0.76, base=880.0, dy=7.0, hooddark=1),
}

if __name__ == "__main__":
    name = sys.argv[1] if len(sys.argv) > 1 else "a"
    out = sys.argv[2] if len(sys.argv) > 2 else "artisan-mark.svg"
    s, box = svg(VARIANTS[name])
    open(out, "w").write(s)
    print("wrote %s %s viewBox %.0f %.0f %.0f %.0f" % (out, name, *box))
