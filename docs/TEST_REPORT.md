# تقرير الاختبار — ARTISAN

| العنصر | القيمة |
| --- | --- |
| تاريخ التشغيل | 2026-12-20T21:29:52.297Z |
| إصدار Node | v22.24.0 |
| النظام | linux |
| إجمالي الاختبارات | 91 |
| ناجح | 91 |
| فاشل | 0 |

## تفصيل النتائج

| # | الاختبار | النتيجة | التفصيل |
| --- | --- | --- | --- |
| 1 | util: clamp/lerp | ناجح | ok |
| 2 | util: deterministic rng | ناجح | same seed, same sequence |
| 3 | util: uid unique | ناجح | 200/200 unique |
| 4 | util: formatters | ناجح | 1.5 KB |
| 5 | png: signature, IHDR and IEND | ناجح | 332 bytes |
| 6 | png: idat inflates to the right scanline count | ناجح | 51 raw bytes |
| 7 | raster: blend and clear | ناجح | mid value 128 |
| 8 | raster: polygon fill | ناجح | inside/outside correct |
| 9 | raster: blur reduces variance | ناجح | 5278 -> 59 |
| 10 | raster: rotate grows the bounds | ناجح | 54x43 |
| 11 | raster: gradient direction | ناجح | dark to light |
| 12 | patterns: all 9 types render | ناجح | checkerboard, dots, waves, grid, lines, halftone, geometric, organic, texture |
| 13 | patterns: seed determinism | ناجح | deterministic |
| 14 | patterns: rotation fills the corners | ناجح | 4/4 corners painted |
| 15 | textures: all 18 types produce coverage | ناجح | 18 types |
| 16 | textures: chromatic aberration shifts red channel | ناجح | red shifted +1px |
| 17 | textures: glitch keeps dimensions | ناجح | 32x32 |
| 18 | shadows: all 7 kinds produce alpha | ناجح | 7 kinds |
| 19 | shadows: drop shadow paints outside the shape | ناجح | 598 shadow pixels |
| 20 | shadows: rim light follows the light angle | ناجح | directional rim ok |
| 21 | svg: shapes parse to expected point counts | ناجح | ok |
| 22 | svg: document is well formed | ناجح | 184 bytes |
| 23 | arabic: kashida slots respect joining rules | ناجح | [1,2,3] |
| 24 | arabic: addKashidas inserts U+0640 only | ناجح | مـحـمد |
| 25 | arabic: justify reaches the target width | ناجح | 50 kashidas -> 362px |
| 26 | arabic: bidi visual order keeps latin and digits | ناجح | 123ABC  ابحرم |
| 27 | arabic: analyze counts each script | ناجح | {"chars":20,"words":3,"arabic":5,"hasDiacritics":false,"kashidaSlots":3,"kashidas":0,"digits":4,"latin":9,"mixed":true} |
| 28 | typography: type scale | ناجح | 12.8,16,20,25,31.3 |
| 29 | typography: layout wraps inside max width | ناجح | 10 lines |
| 30 | typography: tracking warning for Arabic | ناجح | 1 issues |
| 31 | color: LUT identity | ناجح | identity ok |
| 32 | color: 23 looks give distinct results | ناجح | 23/23 distinct |
| 33 | color: contrast ratio and WCAG verdict | ناجح | 21.00:1 |
| 34 | color: visual separation score bounded | ناجح | 54/100 (fair) |
| 35 | color: harmony hex values | ناجح | #ffc13d,#f8d281 |
| 36 | color: dominant colours of a two-tone buffer | ناجح | #dc1e1e,#141ec8 |
| 37 | batch: collision policies | ناجح | 3 policies |
| 38 | batch: pause and resume | ناجح | paused at 2, finished 6 |
| 39 | batch: failed job retried then done | ناجح | retry ok after 2 attempts |
| 40 | batch: stress 500 jobs | ناجح | 500 jobs in 53ms (0.11ms/job) |
| 41 | export: preset table | ناجح | 13 presets |
| 42 | export: filename pattern | ناجح | ok |
| 43 | export: cover resize fills the frame | ناجح | 200x200 cover |
| 44 | export: png encode | ناجح | 4196 bytes |
| 45 | export: missing jpeg encoder is reported | ناجح | explained, not faked |
| 46 | assistant: parses a mixed command | ناجح | shadow-soft,grain,golden |
| 47 | assistant: unknown sentence yields no plan | ناجح | understood=false |
| 48 | assistant: stops on a failing step | ناجح | stopped at grain |
| 49 | workflow: runs steps in order | ناجح | composition -> color -> textures -> export |
| 50 | workflow: json round trip | ناجح | ok |
| 51 | workflow: invalid json rejected | ناجح | rejected |
| 52 | qc: low resolution flagged | ناجح | warn |
| 53 | qc: contrast failure | ناجح | 1.08:1 |
| 54 | qc: unnamed layers warned | ناجح | 3 طبقة، 2 بلا اسم واضح، 0 مخفية |
| 55 | qc: markdown report | ناجح | 6 lines |
| 56 | storage: round trip | ناجح | ok |
| 57 | storage: backup and restore | ناجح | 2 records |
| 58 | storage: v0 migrates to v1 | ناجح | v0 -> v1 |
| 59 | simulator: document lifecycle | ناجح | layers=2 |
| 60 | simulator: text layer keeps direction | ناجح | rtl recorded |
| 61 | errors: typed error carries a code | ناجح | ok |
| 62 | store: subscribe fires once per change | ناجح | hits=1 |
| 63 | i18n: locales share the same keys | ناجح | 47 keys |
| 64 | log: ring and export | ناجح | ok |
| 65 | registry: matrix covers every module | ناجح | 95 features {"implemented":47,"tested":40,"partial":5,"blocked":3,"planned":0} |
| 66 | registry: statuses are valid | ناجح | ok |
| 67 | manifest: valid v5 panel manifest with no network permission | ناجح | v1.1.6, permissions: localFileSystem,clipboard,launchProcess |
| 68 | index.html: every referenced script exists on disk | ناجح | 67 scripts, 5 stylesheets |
| 69 | modules: every module file registers one unique id | ناجح | 25 modules |
| 70 | offline: no network APIs anywhere in the source | ناجح | no fetch/XHR/WebSocket/remote URL in src, styles or manifest |
| 71 | capabilities: report covers every module with a valid status | ناجح | node: {"FULLY SUPPORTED":11,"SUPPORTED WITH FALLBACK":13,"PARTIALLY SUPPORTED":1,"NOT SUPPORTED":0,"NOT TESTED":0} |
| 72 | capabilities: a missing capability downgrades only that module | ناجح | typography=SUPPORTED WITH FALLBACK, dashboard=FULLY SUPPORTED |
| 73 | sandbox: a failing module is contained and recorded | ناجح | failure isolated |
| 74 | brush library: 90 presets across 10 categories with usable parameters | ناجح | 90 presets, 10 categories |
| 75 | keyword library: 300 phrases in 15 categories, all unique | ناجح | 300 phrases |
| 76 | resource desk: 30 curated entries, https only, unique urls | ناجح | 30 resources |
| 77 | theme presets: 12 directions with accent, type and rationale | ناجح | 12 directions |
| 78 | harmony engine: role counts, locks and contrast are real | ناجح | 4 role counts, locks honoured, contrast computed |
| 79 | grid engine: every system builds lines inside the canvas | ناجح | 14 systems build |
| 80 | bulk service: csv, validation, naming and report | ناجح | parse, validate, name, plan |
| 81 | brand marks: plugin logo and snake are self-contained svg | ناجح | logo + anaconda svg |
| 82 | modules: every registered module has a capability entry and features | ناجح | 8 modules registered, 95 features |
| 83 | developer avatar: shipped locally as a real jpeg, no network path | ناجح | 400x400 jpeg, local path |
| 84 | 3d snake: rendered pngs shipped with alpha and used in the ui | ناجح | 1024 + 512 alpha renders, 24/48px icon pair |
| 85 | photoshop: document ops are queued, so an insert cannot race the document | ناجح | insert ordered after create, 2 layers |
| 86 | themes: five surfaces and four accents are defined | ناجح | 5 themes, 4 accents |
| 87 | themes: base.css no longer duplicates theme tokens | ناجح | single source of truth |
| 88 | contact: developer card carries the owner's real contact links | ناجح | 6 links, opened by the host shell only |
| 89 | help: suggestion form opens whatsapp, telegram or email with the note prefilled | ناجح | 3 channels, prefilled and encoded |
| 90 | version: manifest, package, panel and status bar agree | ناجح | v1.1.6 everywhere |
| 91 | registry: tested features are backed by a passing test | ناجح | 40 features marked tested, all covered |

## ما يغطيه هذا التقرير وما لا يغطيه

الاختبارات تشغّل محركات الإضافة الحقيقية (الرسم، الأنماط، الملمس، الظل، النص العربي، اللون، الطابور، التصدير، التخزين) داخل Node، وتتحقق من سلامة manifest، ومن وجود كل ملفات الشيفرة، ومن خلو الشيفرة من أي استدعاء شبكي.

كما فُتحت كل وحدة واجهة (18 وحدة) في متصفح فعلي (Chrome headless) وصُوّرت، ولم يظهر أي خطأ في الطرفية أثناء تحميل أي وحدة. الصور في `docs/screenshots/`.

**ما لا يغطيه:** تشغيل الإضافة داخل Photoshop نفسه. بيئة Photoshop غير متاحة في بيئة البناء هذه، لذلك كل ما يتصل بواجهة UXP الفعلية (batchPlay، Imaging، executeAsModal) مكتوب وفق الواجهة الرسمية ومصنّف كغير مُختبر داخل فوتوشوب، ولم يُعلَن متوافقًا مع أي إصدار بعينه.
