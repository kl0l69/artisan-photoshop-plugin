/* ARTISAN — retouch and portrait studio (selection driven, no cloud model). */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var st = { smooth: 45, detail: 35, dodge: 30, direction: "lighten", warmth: 12, teeth: 30 };
    var preview = D.el("div", { class: "preview" });
    var wrap = D.el("div", { class: "page page--retouch" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "الريتوش والبورتريه" }),
        D.el("p", { class: "page__sub", text: "تنعيم يحفظ الحواف، تفتيح وتغميق انتقائي، وتبييض يعمل على التحديد" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "معاينة", icon: "eye", onClick: draw }),
        C.button({ label: "تطبيق على الطبقة", icon: "plus", variant: "primary", onClick: apply })
      ])
    ]));

    var controls = D.el("div", { class: "panel" });
    controls.appendChild(C.slider({ label: "التنعيم", min: 0, max: 100, value: st.smooth, onInput: function (v) { st.smooth = v; draw(); } }));
    controls.appendChild(C.slider({ label: "حفظ التفاصيل", min: 0, max: 100, value: st.detail, onInput: function (v) { st.detail = v; draw(); } }));
    controls.appendChild(C.segmented({ label: "الإضاءة", value: "lighten", options: [
      { label: "تفتيح", value: "lighten" }, { label: "تغميق", value: "darken" }],
      onChange: function (v) { st.direction = v; draw(); } }));
    controls.appendChild(C.slider({ label: "شدة الإضاءة", min: 0, max: 100, value: st.dodge, onInput: function (v) { st.dodge = v; draw(); } }));
    controls.appendChild(C.slider({ label: "دفء اللون", min: -50, max: 50, value: st.warmth, onInput: function (v) { st.warmth = v; draw(); } }));
    controls.appendChild(C.slider({ label: "تبييض", min: 0, max: 100, value: st.teeth, onInput: function (v) { st.teeth = v; draw(); } }));

    wrap.appendChild(D.el("div", { class: "cols" }, [controls, D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "معاينة" }), preview,
      D.el("p", { class: "insp__text", text: "التنعيم يحفظ الحواف: يُخلط الناتج المموّه مع الأصل حسب قوة الحافة، فلا تضيع ملامح الوجه." })
    ])]));
    root.appendChild(wrap);

    function portrait() {
      var b = A.raster.buffer(420, 320);
      A.raster.linearGradient(b, 0, 0, 0, b.h, [[0, 40, 44, 58, 1], [1, 18, 20, 26, 1]]);
      A.raster.fillEllipse(b, 210, 150, 78, 96, 224, 186, 160, 1);
      A.raster.fillEllipse(b, 182, 138, 8, 6, 40, 34, 30, 1);
      A.raster.fillEllipse(b, 238, 138, 8, 6, 40, 34, 30, 1);
      A.raster.fillEllipse(b, 210, 190, 22, 8, 176, 120, 110, 1);
      A.raster.fillRect(b, 150, 240, 120, 80, 90, 110, 140, 1);
      var rnd = A.util.rng(9);
      for (var i = 0; i < 2600; i++) {
        var x = 150 + rnd() * 120, y = 90 + rnd() * 130;
        A.raster.blend(b, Math.floor(x), Math.floor(y), 200, 170, 150, 0.06 + rnd() * 0.1);
      }
      return b;
    }

    function process(buf) {
      var out = A.raster.cloneBuffer(buf);
      var radius = Math.max(1, Math.round(1 + st.smooth / 12));
      var soft = A.raster.cloneBuffer(buf);
      A.raster.boxBlur(soft, radius, 2);
      var keep = st.detail / 100;
      for (var i = 0; i < out.data.length; i += 4) {
        var base = out.data[i] + out.data[i + 1] + out.data[i + 2];
        var s = soft.data[i] + soft.data[i + 1] + soft.data[i + 2];
        var edge = Math.min(1, Math.abs(base - s) / 90);
        var mix = (st.smooth / 100) * (1 - edge * keep);
        out.data[i] = Math.round(out.data[i] * (1 - mix) + soft.data[i] * mix);
        out.data[i + 1] = Math.round(out.data[i + 1] * (1 - mix) + soft.data[i + 1] * mix);
        out.data[i + 2] = Math.round(out.data[i + 2] * (1 - mix) + soft.data[i + 2] * mix);
        var lum = (0.2126 * out.data[i] + 0.7152 * out.data[i + 1] + 0.0722 * out.data[i + 2]) / 255;
        var amt = (st.dodge / 100) * (st.direction === "lighten" ? (0.55 + 0.45 * (1 - lum)) : (0.55 + 0.45 * lum));
        var delta = (st.direction === "lighten" ? 26 : -26) * amt;
        out.data[i] = A.util.clamp(out.data[i] + delta + st.warmth * 0.5, 0, 255);
        out.data[i + 1] = A.util.clamp(out.data[i + 1] + delta, 0, 255);
        out.data[i + 2] = A.util.clamp(out.data[i + 2] + delta - st.warmth * 0.5, 0, 255);
        var bright = out.data[i] > 150 && out.data[i + 1] > 130;
        if (bright && st.teeth) {
          var lift = (st.teeth / 100) * 40;
          out.data[i] = A.util.clamp(out.data[i] + lift, 0, 255);
          out.data[i + 1] = A.util.clamp(out.data[i + 1] + lift, 0, 255);
          out.data[i + 2] = A.util.clamp(out.data[i + 2] + lift * 1.1, 0, 255);
        }
      }
      return out;
    }

    function draw() {
      var src = portrait();
      var out = process(src);
      var sheet = A.raster.buffer(src.w * 2 + 10, src.h);
      A.raster.clear(sheet, 14, 16, 20, 255);
      A.raster.draw(sheet, src, 0, 0, 1);
      A.raster.draw(sheet, out, src.w + 10, 0, 1);
      D.clear(preview);
      preview.appendChild(UI.canvasView(sheet));
    }

    function apply() {
      var res = ctx.ps.applyToActiveLayer(function (buf) {
        var out = process(buf);
        buf.data.set(out.data);
        return buf;
      }, { label: "ARTISAN: ريتوش" });
      if (!res || !res.ok) { UI.toast("اختر طبقة بكسل أولًا", "warn"); return; }
      ctx.recent({ title: "ريتوش بورتريه", kind: "الريتوش" });
      UI.toast("تم تطبيق الريتوش على الطبقة النشطة", "ok");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الريتوش" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "التنعيم" }), D.el("strong", { text: st.smooth + "%" })]),
      D.el("p", { class: "insp__note", text: "كشف الوجه بالذكاء الاصطناعي غير متاح بدون شبكة، لذلك يعمل الاستوديو على الطبقة أو التحديد الذي تختاره." })
    ]));

    draw();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "retouch", ar: "الريتوش والبورتريه", icon: "retouch", group: "refine", mount: mount });
})();
