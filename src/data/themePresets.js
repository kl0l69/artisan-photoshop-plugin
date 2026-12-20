/* ARTISAN — 12 ready theme directions (Trend & Theme Engine). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.data = root.ARTISAN.data || {}; root.ARTISAN.data.themePresets = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var THEMES = [
    { id: "editorial-serif", ar: "تحريري كلاسيكي", en: "Editorial Classic", theme: "light", accent: "#7A4E2D",
      type: { display: "serif", body: "serif" }, radius: 2, density: "airy",
      why: "هيبة المجلات الورقية: عناوين سيريف كبيرة وهامش واسع.", uses: ["هوية مطبوعة", "تقارير سنوية", "أغلفة كتب"] },
    { id: "swiss-grid", ar: "سويسري شبكي", en: "Swiss Grid", theme: "light", accent: "#111111",
      type: { display: "sans", body: "sans" }, radius: 0, density: "tight",
      why: "شبكة صارمة وتباين عالٍ، الحرف هو البطل.", uses: ["ملصقات", "أنظمة هوية", "لوحات معارض"] },
    { id: "neo-brutalist", ar: "وحشي جديد", en: "Neo Brutalist", theme: "light", accent: "#F25C05",
      type: { display: "sans", body: "sans" }, radius: 0, density: "tight", border: 3,
      why: "حدود سميكة وألوان صريحة تعمل على الشاشة والورق.", uses: ["محتوى شبابي", "حملات سريعة", "متاجر صغيرة"] },
    { id: "quiet-luxury", ar: "رفاهية هادئة", en: "Quiet Luxury", theme: "light", accent: "#3F3A34",
      type: { display: "serif", body: "sans" }, radius: 6, density: "airy",
      why: "ألوان محايدة وخط سيريف نحيف مع فراغ كبير.", uses: ["عقارات", "عطور", "مطاعم راقية"] },
    { id: "dark-studio", ar: "استوديو داكن", en: "Dark Studio", theme: "dark", accent: "#4CC3B5",
      type: { display: "sans", body: "sans" }, radius: 10, density: "normal",
      why: "خلفية داكنة تُبرز الأعمال الفنية والصور.", uses: ["بورتفوليو", "عروض منتجات", "واجهات إبداعية"] },
    { id: "arabic-modern", ar: "عربي حديث", en: "Arabic Modern", theme: "light", accent: "#0F6E62",
      type: { display: "arabic", body: "arabic" }, radius: 8, density: "normal", rtlStrong: true,
      why: "خط عربي معاصر مع اتجاه RTL كامل ومسافات أسطر مريحة.", uses: ["هوية عربية", "منصات تعليمية", "محتوى ثقافي"] },
    { id: "pastel-soft", ar: "باستيل ناعم", en: "Soft Pastel", theme: "light", accent: "#B4869F",
      type: { display: "sans", body: "sans" }, radius: 16, density: "airy",
      why: "ألوان فاتحة واستدارة كبيرة، ودود بلا طفولة.", uses: ["صحة ورفاهية", "تطبيقات", "محتوى نسائي"] },
    { id: "retro-print", ar: "طباعة ريترو", en: "Retro Print", theme: "light", accent: "#C4552B",
      type: { display: "serif", body: "sans" }, radius: 4, density: "normal", grain: true,
      why: "حبر مسيل وحبيبات ورق وألوان السبعينيات.", uses: ["أغلفة", "ملصقات", "علامات حرفية"] },
    { id: "high-contrast", ar: "تباين عالٍ", en: "High Contrast", theme: "light", accent: "#0B3D91",
      type: { display: "sans", body: "sans" }, radius: 0, density: "normal",
      why: "نِسَب تباين تتجاوز AA لتقرأ على أي شاشة.", uses: ["محتوى رسمي", "لوحات بيانات", "محتوى إتاحي"] },
    { id: "organic-eco", ar: "طبيعي عضوي", en: "Organic Eco", theme: "light", accent: "#4F6F52",
      type: { display: "serif", body: "sans" }, radius: 20, density: "airy",
      why: "أخضر ترابي وأشكال دائرية توحي بالنمو.", uses: ["زراعة", "استدامة", "منتجات طبيعية"] },
    { id: "tech-gradient", ar: "تقني متدرّج", en: "Tech Gradient", theme: "dark", accent: "#6C5CE7",
      type: { display: "sans", body: "sans" }, radius: 12, density: "normal", gradient: true,
      why: "تدرجات بنفسجية وزوايا ناعمة للإعلان عن منتج رقمي.", uses: ["SaaS", "تطبيقات", "إعلانات رقمية"] },
    { id: "monochrome-ink", ar: "حبر أحادي", en: "Monochrome Ink", theme: "light", accent: "#1A1A1A",
      type: { display: "serif", body: "serif" }, radius: 0, density: "tight", ink: true,
      why: "أسود وأبيض فقط، مناسب للطباعة الرخيصة والتحبير.", uses: ["كتب", "ملصقات", "شعارات"] }
  ];
  function all() { return THEMES.slice(); }
  function get(id) { return THEMES.filter(function (t) { return t.id === id; })[0] || null; }
  return { all: all, get: get, count: THEMES.length };
});
