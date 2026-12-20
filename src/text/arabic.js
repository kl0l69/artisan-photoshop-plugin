/* ARTISAN — Arabic type engine.
   Everything here is deterministic and offline: joining analysis, kashida
   (tatweel U+0640) justification, and a light bidi run ordering for previews.
   Native Photoshop text shaping is left to Photoshop; this module decides what
   text to send it and how wide each line becomes. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.arabic = factory(root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (U) {
  "use strict";

  var KASHIDA = "\u0640";
  var TATWEEL = KASHIDA;

  /* joining class: D = dual (connects both sides), R = right-joining only
     (connects to the previous letter, never to the next), U = non joining */
  var JOINING = {
    "\u0627": "R", "\u0623": "R", "\u0625": "R", "\u0622": "R", "\u062F": "R", "\u0630": "R",
    "\u0631": "R", "\u0632": "R", "\u0648": "R", "\u0624": "R", "\u0629": "R", "\u0649": "R",
    "\u0621": "U", "\u0698": "R",
    "\u0628": "D", "\u062A": "D", "\u062B": "D", "\u062C": "D", "\u062D": "D", "\u062E": "D",
    "\u0633": "D", "\u0634": "D", "\u0635": "D", "\u0636": "D", "\u0637": "D", "\u0638": "D",
    "\u0639": "D", "\u063A": "D", "\u0641": "D", "\u0642": "D", "\u0643": "D", "\u0644": "D",
    "\u0645": "D", "\u0646": "D", "\u0647": "D", "\u064A": "D", "\u0626": "D", "\u0640": "D"
  };

  /* letters that read badly with a kashida in normal text setting */
  var NO_KASHIDA = { "\u0631": 1, "\u0632": 1, "\u0648": 1, "\u062F": 1, "\u0630": 1, "\u0629": 1 };

  var DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/;
  var ARABIC_RANGE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/;

  function isArabic(ch) { return !!ch && ARABIC_RANGE.test(ch); }
  function isDiacritic(ch) { return !!ch && DIACRITICS.test(ch); }
  function isDigit(ch) { return !!ch && DIGIT.test(ch); }
  function isTatweel(ch) { return ch === KASHIDA; }
  function joining(ch) { return JOINING[ch] || (isArabic(ch) ? "U" : "N"); }

  function stripDiacritics(s) { return String(s).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, ""); }
  function hasDiacritics(s) { return DIACRITICS.test(String(s)); }

  /* letters of a word with their diacritics attached, so indices survive */
  function letters(word) {
    var out = [], s = String(word);
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (isDiacritic(ch) && out.length) { out[out.length - 1].marks += ch; continue; }
      out.push({ ch: ch, marks: "", index: i });
    }
    return out;
  }

  /* positions where a kashida may be inserted: after a dual-joining letter
     whose neighbour on the left connects to it */
  function kashidaSlots(word, opts) {
    opts = opts || {};
    var ls = letters(word), slots = [];
    for (var i = 0; i < ls.length - 1; i++) {
      var a = ls[i].ch, b = ls[i + 1].ch;
      if (joining(a) !== "D") continue;
      if (joining(b) === "U" || joining(b) === "N") continue;
      if (opts.avoidWeak !== false && NO_KASHIDA[a]) continue;
      if (a === KASHIDA || b === KASHIDA) continue;
      slots.push(i);
    }
    return slots;
  }

  /* insert n kashidas in a word at the preferred slots, spread evenly */
  function addKashidas(word, count, opts) {
    if (!count || count <= 0) return String(word);
    var ls = letters(word), slots = kashidaSlots(word, opts);
    if (!slots.length) return String(word);
    var per = {}, total = 0;
    for (var k = 0; k < count; k++) {
      var slot = slots[k % slots.length];
      per[slot] = (per[slot] || 0) + 1;
      total++;
      if (total > 400) break;
    }
    var out = "";
    for (var i = 0; i < ls.length; i++) {
      out += ls[i].ch + ls[i].marks;
      if (per[i]) out += new Array(per[i] + 1).join(KASHIDA);
    }
    return out;
  }

  /* manual kashida: add one at a given letter index */
  function addKashidaAt(word, index) {
    var ls = letters(word);
    if (index < 0 || index >= ls.length - 1) return String(word);
    var a = ls[index].ch, b = ls[index + 1].ch;
    if (joining(a) !== "D" || joining(b) === "U" || joining(b) === "N") return String(word);
    var out = "";
    for (var i = 0; i < ls.length; i++) {
      out += ls[i].ch + ls[i].marks;
      if (i === index) out += KASHIDA;
    }
    return out;
  }

  function removeKashidas(word) { return String(word).replace(/\u0640+/g, ""); }

  /* justify one line to a target width by kashida, within sane limits */
  function justifyKashida(line, targetWidth, measure, opts) {
    opts = opts || {};
    var maxPerSlot = opts.maxPerSlot == null ? 4 : opts.maxPerSlot;
    var words = String(line).split(/(\s+)/);
    var base = measure(words.join(""));
    if (base >= targetWidth) return { text: String(line), added: 0, achieved: base, exact: false };
    var gap = 0;
    var attempts = 0;
    var best = { text: String(line), added: 0, achieved: base };
    while (attempts < 240) {
      attempts++;
      gap++;
      var next = words.map(function (w) {
        if (/^\s*$/.test(w)) return w;
        return addKashidas(w, gap, opts);
      }).join("");
      var width = measure(next);
      if (width > targetWidth) {
        /* overshoot: try the previous level with fewer kashidas on the last word */
        break;
      }
      best = { text: next, added: gap * countSlots(words, opts), achieved: width };
      if (Math.abs(width - targetWidth) < 0.5) { best.exact = true; break; }
      if (gap > maxPerSlot) break;
    }
    best.exact = !!best.exact;
    best.requested = targetWidth;
    return best;
  }

  function countSlots(words, opts) {
    var n = 0;
    words.forEach(function (w) { if (!/^\s*$/.test(w)) n += kashidaSlots(w, opts).length; });
    return n;
  }

  /* ---- light bidi: classify runs and order them for an RTL paragraph ---- */
  function runType(ch) {
    if (!ch) return "N";
    if (isArabic(ch)) return "R";
    if (/[A-Za-z\u00C0-\u024F]/.test(ch)) return "L";
    if (isDigit(ch)) return "EN";
    return "N";
  }

  function runs(text) {
    var out = [], cur = null;
    for (var i = 0; i < text.length; i++) {
      var t = runType(text[i]);
      if (t === "N" && cur) { cur.text += text[i]; continue; }
      if (!cur || cur.type !== t) { cur = { type: t, text: text[i] }; out.push(cur); }
      else cur.text += text[i];
    }
    return out;
  }

  /* visual order for an RTL paragraph: reverse the run sequence, keep LTR and
     number runs in reading order, mirror bracket pairs */
  var MIRROR = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<" };

  function visual(text, baseDir) {
    var rs = runs(String(text));
    if ((baseDir || "rtl") === "rtl") rs = rs.slice().reverse();
    return rs.map(function (r) {
      if (r.type === "R" || r.type === "N") {
        return r.text.split("").reverse().map(function (c) { return MIRROR[c] || c; }).join("");
      }
      return r.text;
    }).join("");
  }

  /* paragraph shaping report, used by the typography studio UI */
  function analyze(text) {
    var s = String(text || "");
    var words = s.split(/\s+/).filter(Boolean);
    var slotCount = 0;
    words.forEach(function (w) { slotCount += kashidaSlots(w).length; });
    return {
      chars: s.length,
      words: words.length,
      arabic: (s.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length,
      hasDiacritics: hasDiacritics(s),
      kashidaSlots: slotCount,
      kashidas: (s.match(/\u0640/g) || []).length,
      digits: (s.match(/[0-9\u0660-\u0669\u06F0-\u06F9]/g) || []).length,
      latin: (s.match(/[A-Za-z]/g) || []).length,
      mixed: /[A-Za-z]/.test(s) && /[\u0600-\u06FF]/.test(s)
    };
  }

  /* tracking on Arabic breaks the joins; report it so the UI can warn */
  function trackingWarning(text, tracking) {
    if (!tracking) return null;
    if (!ARABIC_RANGE.test(String(text || ""))) return null;
    return "letter-spacing/tracking يفصل الحروف العربية المتصلة — استخدم الكشيدة بدلًا منه";
  }

  return { KASHIDA: KASHIDA, TATWEEL: TATWEEL, JOINING: JOINING,
    isArabic: isArabic, isDiacritic: isDiacritic, isDigit: isDigit, isTatweel: isTatweel,
    joining: joining, stripDiacritics: stripDiacritics, hasDiacritics: hasDiacritics,
    letters: letters, kashidaSlots: kashidaSlots, addKashidas: addKashidas,
    addKashidaAt: addKashidaAt, removeKashidas: removeKashidas, justifyKashida: justifyKashida,
    runs: runs, visual: visual, analyze: analyze, trackingWarning: trackingWarning };
});
