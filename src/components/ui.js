/* ARTISAN — shared surface pieces: toasts, modal, command palette, badges,
   empty states, progress and section headers. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./dom.js"), require("./icons.js"), require("../core/i18n.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.ui = factory(root.ARTISAN.dom, root.ARTISAN.icons, root.ARTISAN.i18n); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (D, I, i18n) {
  "use strict";

  function toast(message, type, ms) {
    var host = D.qs("#toasts");
    if (!host) return null;
    var icon = type === "error" ? "x" : type === "warn" ? "help" : "check";
    var node = D.el("div", { class: "toast toast--" + (type || "ok") }, [
      D.el("span", { class: "toast__ico", "data-icon": icon }),
      D.el("span", { class: "toast__text", text: message })
    ]);
    host.appendChild(node);
    I.paint(node);
    setTimeout(function () {
      node.classList.add("is-out");
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 260);
    }, ms || 3200);
    return node;
  }

  function modal(o) {
    o = o || {};
    var box = D.qs("#modalBox");
    var host = D.qs("#modal");
    if (!box || !host) return Promise.resolve(null);
    D.clear(box);
    var body = D.el("div", { class: "modal__body" }, o.body || "");
    var actions = D.el("div", { class: "modal__actions" });
    var resolve;
    var promise = new Promise(function (res) { resolve = res; });
    function close(v) { host.hidden = true; D.clear(box); resolve(v); }
    (o.actions || [{ label: "إغلاق", value: null, variant: "ghost" }]).forEach(function (a) {
      actions.appendChild(D.el("button", { class: "btn" + (a.variant ? " btn--" + a.variant : ""), type: "button",
        text: a.label, onclick: function () { close(a.value === undefined ? true : a.value); } }));
    });
    box.appendChild(D.el("div", { class: "modal__head" }, [
      D.el("h2", { class: "modal__title", text: o.title || "" }),
      D.el("button", { class: "btn btn--icon", type: "button", "aria-label": "إغلاق", onclick: function () { close(null); } },
        D.el("span", { class: "ico", "data-icon": "x" }))
    ]));
    box.appendChild(body);
    box.appendChild(actions);
    I.paint(box);
    host.hidden = false;
    return promise;
  }

  function confirm(message, o) {
    o = o || {};
    return modal({ title: o.title || "تأكيد", body: D.el("p", { class: "text", text: message }),
      actions: [{ label: o.cancelLabel || "إلغاء", value: false, variant: "ghost" },
        { label: o.okLabel || "تأكيد", value: true, variant: "primary" }] });
  }

  function badge(text, level) {
    return D.el("span", { class: "badge badge--" + (level || "neutral"), text: text });
  }

  function empty(title, hint, icon) {
    return D.el("div", { class: "empty" }, [
      D.el("span", { class: "empty__ico", "data-icon": icon || "spark" }),
      D.el("p", { class: "empty__title", text: title }),
      hint ? D.el("p", { class: "empty__hint", text: hint }) : null
    ]);
  }

  function section(title, children, actions) {
    return D.el("section", { class: "section" }, [
      D.el("header", { class: "section__head" }, [
        D.el("h3", { class: "section__title", text: title }),
        actions ? D.el("div", { class: "section__actions" }, actions) : null
      ]),
      D.el("div", { class: "section__body" }, children)
    ]);
  }

  function progress(value, label) {
    var bar = D.el("div", { class: "progress" }, [
      D.el("div", { class: "progress__fill", style: { width: Math.max(0, Math.min(100, value || 0)) + "%" } })
    ]);
    var node = D.el("div", { class: "progress-wrap" }, [bar, label ? D.el("span", { class: "progress__label", text: label }) : null]);
    node.setValue = function (v, l) {
      bar.firstChild.style.width = Math.max(0, Math.min(100, v || 0)) + "%";
      if (l != null && node.lastChild) node.lastChild.textContent = l;
    };
    return node;
  }

  function canvasView(buf, opts) {
    opts = opts || {};
    var c = D.el("canvas", { class: "preview__canvas" });
    c.width = buf.w; c.height = buf.h;
    if (opts.cssWidth) c.style.width = opts.cssWidth;
    if (opts.cssHeight) c.style.height = opts.cssHeight;
    var ctx = c.getContext("2d");
    var img = ctx.createImageData(buf.w, buf.h);
    img.data.set(buf.data.subarray ? buf.data.subarray(0, buf.w * buf.h * 4) : buf.data);
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function kpi(label, value, sub) {
    return D.el("div", { class: "kpi" }, [
      D.el("span", { class: "kpi__label", text: label }),
      D.el("strong", { class: "kpi__value", text: String(value) }),
      sub ? D.el("span", { class: "kpi__sub", text: sub }) : null
    ]);
  }

  return { toast: toast, modal: modal, confirm: confirm, badge: badge, empty: empty, section: section,
    progress: progress, canvasView: canvasView, kpi: kpi };
});
