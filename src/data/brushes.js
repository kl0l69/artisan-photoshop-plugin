/* ARTISAN — built-in brush library.
   Presets are generated from a small set of tip behaviours, so the library is
   large and consistent without shipping bitmap files. Each entry is a real
   parameter set the brush engine can draw. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.brushLib = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CATEGORIES = [
    { id: "basic", ar: "أساسية" }, { id: "inking", ar: "تحبير" }, { id: "sketching", ar: "رسم تحضيري" },
    { id: "painting", ar: "تصوير" }, { id: "texture", ar: "ملمس" }, { id: "particles", ar: "جزيئات" },
    { id: "atmosphere", ar: "أجواء" }, { id: "effects", ar: "تأثيرات" }, { id: "utility", ar: "أدوات" },
    { id: "retouch", ar: "ريتوش" }
  ];

  var BLUEPRINTS = {
    basic: [["صلب دائري",1,0.98,100,0.10,0,0,"round"],["ناعم دائري",1,0.05,70,0.12,0,0,"round"],["حافة ضغط",0.9,0.35,85,0.14,4,10,"round"],["مسطّح",0.7,0.9,100,0.08,0,0,"flat"],["مربّع",0.8,0.95,100,0.1,0,0,"square"],["مائل",0.8,0.7,95,0.12,35,0,"flat"],["تفصيلي",0.5,0.8,90,0.06,0,0,"round"],["خط رفيع",0.25,0.9,100,0.05,0,0,"round"],["أحادي الخط",0.3,0.85,100,0.04,0,0,"round"]],
    inking: [["قلم تقني",0.3,0.95,100,0.04,0,0,"round"],["حبر كوميك",0.6,0.9,100,0.06,0,0,"round"],["حبر جاف",0.7,0.6,80,0.18,12,20,"grain"],["قلم فرشاة",0.8,0.5,95,0.08,0,0,"flat"],["قلم ريشة",0.45,0.75,100,0.05,18,0,"flat"],["خط عربي",0.65,0.8,95,0.05,24,0,"flat"],["خط مستدق",0.7,0.6,90,0.07,0,0,"round"],["كنتور تعبيري",0.9,0.4,85,0.09,6,12,"round"],["حبر مسيل",0.55,0.35,60,0.2,0,0,"round"]],
    sketching: [["جرافيت",0.5,0.25,45,0.22,8,25,"grain"],["قلم رصاص ميكانيكي",0.35,0.6,60,0.1,0,0,"round"],["فحم",0.9,0.15,55,0.3,20,35,"grain"],["رصاص خشن",0.7,0.1,40,0.34,30,40,"grain"],["رصاص ملوّن",0.6,0.3,50,0.2,15,30,"grain"],["خط إنشائي",0.25,0.7,40,0.08,0,0,"round"],["تظليل متقاطع",0.4,0.5,45,0.15,45,0,"flat"],["رسم سريع",0.5,0.35,35,0.12,5,15,"round"],["بصمة رصاص",0.8,0.2,30,0.4,0,50,"grain"]],
    painting: [["طلاء معتم",1,0.85,100,0.1,0,0,"round"],["حافة مبللة",0.95,0.2,70,0.16,0,0,"round"],["فرشاة جافة",0.85,0.35,60,0.24,25,30,"bristle"],["غسيل مسطّح",1,0.15,45,0.18,0,0,"flat"],["غسيل دائري",0.9,0.1,40,0.2,0,0,"round"],["غواش",0.95,0.5,80,0.14,10,20,"bristle"],["ضربة تصويرية",0.8,0.55,90,0.12,20,25,"bristle"],["فرشاة سميكة",1,0.75,95,0.09,0,0,"flat"],["لمسة ناعمة",0.6,0.2,35,0.1,0,0,"round"]],
    texture: [["حبيبات",0.7,0.2,55,0.3,0,40,"grain"],["ورق",0.8,0.15,45,0.35,15,45,"grain"],["كانفاس",0.85,0.25,50,0.32,30,35,"grain"],["خرسانة",0.9,0.3,60,0.28,10,40,"grain"],["قماش",0.75,0.2,45,0.3,45,30,"grain"],["ضجيج",0.6,0.1,40,0.4,0,60,"grain"],["تنقيط",0.4,0.6,70,0.5,0,70,"round"],["نقطي",0.3,0.9,85,0.6,0,80,"round"],["خدوش",0.5,0.7,65,0.25,60,30,"flat"]],
    particles: [["غبار",0.3,0.4,60,0.6,0,90,"round"],["نجوم",0.35,0.7,80,0.55,0,85,"round"],["بريق",0.25,0.8,90,0.5,0,95,"round"],["كونفيتي",0.45,0.9,85,0.65,45,80,"square"],["ثلج",0.3,0.5,70,0.6,0,70,"round"],["فقاعات",0.5,0.2,50,0.7,0,60,"round"],["أوراق",0.55,0.7,75,0.6,40,75,"flat"],["بتلات",0.5,0.6,70,0.65,25,70,"flat"],["أشكال متفرقة",0.6,0.8,80,0.7,0,90,"square"]],
    atmosphere: [["سحاب",1,0.05,30,0.3,0,20,"round"],["دخان",0.95,0.08,25,0.35,0,25,"round"],["ضباب",1,0.02,20,0.4,0,15,"round"],["بخار",0.85,0.05,25,0.32,0,20,"round"],["هالة ناعمة",1,0.03,22,0.28,0,10,"round"],["جزيئات ضوء",0.4,0.6,55,0.6,0,80,"round"],["أثر طاقة",0.6,0.5,70,0.2,0,30,"round"],["غيوم كثيفة",1,0.12,35,0.33,0,25,"round"],["دخان ملطخ",0.9,0.1,28,0.38,20,35,"grain"]],
    effects: [["رشّ",0.5,0.6,70,0.7,0,90,"round"],["تقطير",0.35,0.8,80,0.45,0,40,"round"],["هافتون",0.4,0.95,90,0.55,45,20,"round"],["جليتش",0.6,0.9,85,0.5,0,60,"square"],["خدش",0.2,0.95,80,0.2,70,25,"flat"],["نزيف حبر",0.7,0.3,55,0.35,0,30,"round"],["حواف خشنة",0.75,0.2,45,0.4,15,45,"grain"],["بصمة",0.8,0.7,75,0.6,0,70,"square"],["شرارة",0.25,0.85,95,0.5,0,85,"round"]],
    utility: [["دليل",0.2,1,100,0.05,0,0,"square"],["خط منقّط",0.25,1,100,1.6,0,0,"round"],["خط متقطع",0.25,1,100,2.4,0,0,"square"],["سهم",0.3,1,100,0.1,0,0,"flat"],["زخرفة",0.5,0.8,90,0.2,0,20,"flat"],["إطار",0.4,1,100,0.08,0,0,"square"],["زاوية",0.4,1,100,0.1,0,0,"square"],["ختم نمط",0.7,0.9,95,0.35,0,30,"square"],["حدود مزخرفة",0.5,0.9,90,0.15,0,25,"flat"]],
    retouch: [["دمج ناعم",1,0.02,25,0.1,0,0,"round"],["تفتيح",0.8,0.1,30,0.12,0,0,"round"],["تغميق",0.8,0.1,30,0.12,0,0,"round"],["استعادة ملمس",0.6,0.3,40,0.25,0,30,"grain"],["قناع ناعم",1,0.05,20,0.15,0,0,"round"],["تنعيم بشرة",0.9,0.03,22,0.12,0,0,"round"],["إبراز تفاصيل",0.4,0.6,60,0.1,0,0,"round"],["تخفيف حواف",0.85,0.08,28,0.14,0,0,"round"],["مزج لوني",0.7,0.05,18,0.1,0,0,"round"]]
  };

  var PRESETS = [];
  CATEGORIES.forEach(function (cat) {
    (BLUEPRINTS[cat.id] || []).forEach(function (b, i) {
      PRESETS.push({
        id: "brush-" + cat.id + "-" + (i + 1),
        name: b[0], category: cat.id, categoryAr: cat.ar,
        roundness: b[1], hardness: b[2], flow: b[3], spacing: b[4], angle: b[5], scatter: b[6], tip: b[7],
        sizeJitter: Math.round(b[6] * 0.6), angleJitter: b[5] ? 40 : 12,
        source: "artisan", license: "مولّد داخل ARTISAN", favorite: false, tags: [cat.id]
      });
    });
  });

  function all() { return PRESETS.slice(); }
  function byCategory(id) { return PRESETS.filter(function (p) { return p.category === id; }); }
  function search(q) {
    var s = String(q || "").toLowerCase();
    return PRESETS.filter(function (p) {
      return !s || p.name.toLowerCase().indexOf(s) >= 0 || p.category.indexOf(s) >= 0 ||
        (p.tags || []).join(" ").indexOf(s) >= 0;
    });
  }
  function get(id) { return PRESETS.filter(function (p) { return p.id === id; })[0] || null; }

  return { CATEGORIES: CATEGORIES, all: all, byCategory: byCategory, search: search, get: get, count: PRESETS.length };
});
