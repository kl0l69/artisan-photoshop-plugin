/* ARTISAN — color harmony engine.
   Builds palettes from colour-theory offsets in HSL, assigns functional roles,
   locks colours the user marked, and reports real contrast ratios for the pairs
   that matter (text on background, text on surface). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./color.js"), require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.harmony = factory(root.ARTISAN.color, root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (C, U) {
  "use strict";

  var MODES = [
    { id: "complementary", ar: "متكامل", offsets: [0, 180] },
    { id: "split", ar: "متكامل منقسم", offsets: [0, 150, 210] },
    { id: "analogous", ar: "متشابه", offsets: [-30, 0, 30] },
    { id: "triadic", ar: "ثلاثي", offsets: [0, 120, 240] },
    { id: "tetradic", ar: "رباعي", offsets: [0, 90, 180, 270] },
    { id: "square", ar: "مربع", offsets: [0, 90, 180, 270] },
    { id: "mono", ar: "أحادي", offsets: [0] }
  ];

  var MOODS = [
    { id: "luxury", ar: "فاخر", sat: -0.18, light: -0.06, spread: 0.5 },
    { id: "energetic", ar: "حيوي", sat: 0.18, light: 0.02, spread: 1.25 },
    { id: "calm", ar: "هادئ", sat: -0.12, light: 0.08, spread: 0.6 },
    { id: "youthful", ar: "شبابي", sat: 0.22, light: 0.10, spread: 1.35 },
    { id: "editorial", ar: "تحريري", sat: -0.06, light: -0.02, spread: 0.8 },
    { id: "corporate", ar: "مؤسسي", sat: -0.1, light: 0.0, spread: 0.7 },
    { id: "playful", ar: "مرِح", sat: 0.14, light: 0.06, spread: 1.5 }
  ];

  var ROLE_SETS = {
    3: ["primary", "accent", "neutral"],
    4: ["primary", "secondary", "accent", "neutral"],
    5: ["primary", "secondary", "accent", "background", "surface"],
    6: ["primary", "secondary", "accent", "background", "surface", "text"]
  };

  var ROLE_AR = {
    primary: "أساسي", secondary: "ثانوي", accent: "تمييز", background: "خلفية",
    surface: "سطح", text: "نص", muted: "باهت", border: "حدود", neutral: "محايد"
  };

  function toHsl(hex) { return C.rgbToHsl(C.hexToRgb(hex)); }
  function fromHsl(h) {
    var rgb = C.hslToRgb({ h: ((h.h % 360) + 360) % 360, s: U.clamp(h.s, 0.04, 1), l: U.clamp(h.l, 0.03, 0.97) });
    return C.toHex(rgb);
  }

  /* base palette: one hue wheel walk, then roles assigned by luminance */
  function palette(opts) {
    opts = opts || {};
    var mode = MODES.filter(function (m) { return m.id === (opts.mode || "analogous"); })[0] || MODES[2];
    var mood = MOODS.filter(function (m) { return m.id === (opts.mood || "editorial"); })[0] || MOODS[4];
    var count = opts.count || 5;
    var base = toHsl(opts.base || "#3d7bff");
    var locks = opts.locks || {};
    var roles = ROLE_SETS[count] || ROLE_SETS[5];
    var seed = opts.seed || 1;
    var rnd = U.rng(seed);
    var colors = [];

    roles.forEach(function (role, i) {
      if (locks[role]) {
        colors.push({ role: role, roleAr: ROLE_AR[role], hex: locks[role], locked: true, hsl: toHsl(locks[role]) });
        return;
      }
      var off = mode.offsets[i % mode.offsets.length];
      var h = base.h + off * mood.spread + (rnd() - 0.5) * 8;
      var s = base.s + mood.sat;
      var l = base.l;
      if (role === "background") l = opts.dark ? 0.09 : 0.95;
      else if (role === "surface") l = opts.dark ? 0.15 : 0.9;
      else if (role === "text") l = opts.dark ? 0.94 : 0.12;
      else if (role === "neutral") l = 0.55;
      else if (role === "accent") { s = U.clamp(s + 0.12, 0.2, 1); l = U.clamp(l + 0.12, 0.35, 0.7); }
      else l = U.clamp(l + mood.light, 0.28, 0.72);
      var hex = fromHsl({ h: h, s: s, l: l });
      colors.push({ role: role, roleAr: ROLE_AR[role], hex: hex, locked: false, hsl: toHsl(hex) });
    });

    var byRole = {};
    colors.forEach(function (c) { byRole[c.role] = c.hex; });
    if (!byRole.background) byRole.background = opts.dark ? "#0f1116" : "#f7f8fb";
    if (!byRole.surface) byRole.surface = opts.dark ? "#171b21" : "#ffffff";
    if (!byRole.text) byRole.text = opts.dark ? "#eef1f6" : "#12151a";

    var contrast = [
      pair("نص على خلفية", byRole.text, byRole.background),
      pair("نص على سطح", byRole.text, byRole.surface),
      pair("أساسي على خلفية", byRole.primary, byRole.background)
    ];

    return { mode: mode.id, modeAr: mode.ar, mood: mood.id, moodAr: mood.ar, base: opts.base || "#3d7bff",
      colors: colors, roles: byRole, contrast: contrast, dark: !!opts.dark, seed: seed };
  }

  function pair(label, fg, bg) {
    var ratio = C.contrastRatio(C.hexToRgb(fg), C.hexToRgb(bg));
    return { label: label, fg: fg, bg: bg, ratio: Math.round(ratio * 100) / 100,
      aa: ratio >= 4.5, aaLarge: ratio >= 3, aaa: ratio >= 7 };
  }

  /* tints, shades and tones of one colour, for scales and gradients */
  function scale(hex, steps) {
    steps = steps || 9;
    var hsl = toHsl(hex), out = { tints: [], shades: [], tones: [] };
    for (var i = 1; i <= steps; i++) {
      var t = i / (steps + 1);
      out.tints.push(fromHsl({ h: hsl.h, s: hsl.s * (1 - t * 0.35), l: hsl.l + (1 - hsl.l) * t }));
      out.shades.push(fromHsl({ h: hsl.h, s: hsl.s * (1 - t * 0.15), l: hsl.l * (1 - t) }));
      out.tones.push(fromHsl({ h: hsl.h, s: hsl.s * (1 - t * 0.7), l: hsl.l + (0.5 - hsl.l) * t * 0.6 }));
    }
    return out;
  }

  function gradientStops(colors, count) {
    var src = (colors || []).slice(0, count || 4);
    return src.map(function (c, i) {
      return { at: src.length === 1 ? 0 : i / (src.length - 1), hex: typeof c === "string" ? c : c.hex };
    });
  }

  /* palette from an image buffer: dominant colours, then roles by luminance */
  function fromBuffer(buf, count) {
    var pal = C.dominantColors(buf.data, buf.w, buf.h, 6);
    var hexes = pal.map(function (p) { return p.hex; });
    if (!hexes.length) hexes = ["#3d7bff", "#f2f5fa"];
    var sorted = hexes.slice().sort(function (a, b) { return C.luminance(C.hexToRgb(b)) - C.luminance(C.hexToRgb(a)); });
    return {
      colors: hexes.map(function (h, i) { return { role: "color-" + (i + 1), roleAr: "لون " + (i + 1), hex: h, locked: false, hsl: toHsl(h) }; }),
      lightest: sorted[0], darkest: sorted[sorted.length - 1], source: pal
    };
  }

  function toCss(colors) {
    return (colors || []).map(function (c) {
      var h = typeof c === "string" ? c : c.hex;
      return "--" + (typeof c === "string" ? "c" : c.role) + ": " + h + ";";
    }).join("\n");
  }

  function toJson(pal) {
    return JSON.stringify({ format: "artisan-palette", version: 1, palette: pal }, null, 2);
  }

  return { MODES: MODES, MOODS: MOODS, ROLE_SETS: ROLE_SETS, ROLE_AR: ROLE_AR,
    palette: palette, scale: scale, gradientStops: gradientStops, fromBuffer: fromBuffer,
    pair: pair, toCss: toCss, toJson: toJson };
});
