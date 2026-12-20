/* ARTISAN — form controls. Each one returns a node and keeps its own state so
   modules only read .value or pass a callback. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./dom.js"), require("./icons.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.controls = factory(root.ARTISAN.dom, root.ARTISAN.icons); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (D, I) {
  "use strict";

  function field(label, control, hint) {
    var wrap = D.el("label", { class: "field" }, [
      D.el("span", { class: "field__label" }, label),
      control
    ]);
    if (hint) wrap.appendChild(D.el("span", { class: "field__hint", text: hint }));
    return wrap;
  }

  function slider(o) {
    o = o || {};
    var value = o.value == null ? 0 : o.value;
    var out = D.el("span", { class: "slider__value", text: fmt(value) + (o.unit || "") });
    var input = D.el("input", {
      class: "slider__input", type: "range",
      min: o.min == null ? 0 : o.min, max: o.max == null ? 100 : o.max, step: o.step == null ? 1 : o.step,
      value: value
    });
    function fmt(v) { return o.decimals ? Number(v).toFixed(o.decimals) : String(Math.round(v * 100) / 100); }
    input.addEventListener("input", function () {
      var v = parseFloat(input.value);
      out.textContent = fmt(v) + (o.unit || "");
      if (o.onInput) o.onInput(v);
    });
    var node = D.el("div", { class: "control control--slider" }, [
      D.el("div", { class: "control__head" }, [
        D.el("span", { class: "control__label", text: o.label || "" }), out
      ]),
      input
    ]);
    node.getValue = function () { return parseFloat(input.value); };
    node.setValue = function (v) { input.value = v; out.textContent = fmt(v) + (o.unit || ""); };
    return node;
  }

  function toggle(o) {
    o = o || {};
    var input = D.el("input", { type: "checkbox", class: "switch__input" });
    input.checked = !!o.checked;
    input.addEventListener("change", function () { if (o.onChange) o.onChange(input.checked); });
    var node = D.el("label", { class: "control control--toggle" }, [
      D.el("span", { class: "control__label", text: o.label || "" }),
      D.el("span", { class: "switch" }, [input, D.el("span", { class: "switch__track" }, D.el("span", { class: "switch__thumb" }))])
    ]);
    node.getValue = function () { return input.checked; };
    node.setValue = function (v) { input.checked = !!v; };
    return node;
  }

  function select(o) {
    o = o || {};
    var sel = D.el("select", { class: "input input--select" });
    (o.options || []).forEach(function (op) {
      var opt = D.el("option", { value: op.value == null ? op : op.value, text: op.label == null ? op : op.label });
      if (String(op.value == null ? op : op.value) === String(o.value)) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", function () { if (o.onChange) o.onChange(sel.value); });
    var node = o.label ? field(o.label, sel, o.hint) : sel;
    node.getValue = function () { return sel.value; };
    node.setValue = function (v) { sel.value = v; };
    return node;
  }

  function color(o) {
    o = o || {};
    var input = D.el("input", { type: "color", class: "color__input", value: o.value || "#ffffff" });
    var hex = D.el("span", { class: "color__hex", text: (o.value || "#ffffff").toUpperCase() });
    input.addEventListener("input", function () {
      hex.textContent = input.value.toUpperCase();
      if (o.onInput) o.onInput(input.value);
    });
    var node = D.el("div", { class: "control control--color" }, [
      D.el("span", { class: "control__label", text: o.label || "" }),
      D.el("div", { class: "color" }, [input, hex])
    ]);
    node.getValue = function () { return input.value; };
    node.setValue = function (v) { input.value = v; hex.textContent = String(v).toUpperCase(); };
    return node;
  }

  function text(o) {
    o = o || {};
    var input = D.el("input", { class: "input", type: o.type || "text", value: o.value == null ? "" : o.value,
      placeholder: o.placeholder || "", dir: o.dir || "auto" });
    if (o.multiline) {
      input.outerHTML;
      var ta = D.el("textarea", { class: "input input--area", rows: o.rows || 3, dir: o.dir || "auto",
        placeholder: o.placeholder || "" });
      ta.value = o.value == null ? "" : o.value;
      ta.addEventListener("input", function () { if (o.onInput) o.onInput(ta.value); });
      var nodeT = field(o.label || "", ta, o.hint);
      nodeT.getValue = function () { return ta.value; };
      nodeT.setValue = function (v) { ta.value = v; };
      return nodeT;
    }
    input.addEventListener("input", function () { if (o.onInput) o.onInput(input.value); });
    var node = o.label ? field(o.label, input, o.hint) : input;
    node.getValue = function () { return input.value; };
    node.setValue = function (v) { input.value = v; };
    return node;
  }

  function number(o) {
    o = Object.assign({ type: "number" }, o || {});
    var node = text(o);
    return node;
  }

  function segmented(o) {
    o = o || {};
    var wrap = D.el("div", { class: "segmented", role: "tablist" });
    var buttons = [];
    (o.options || []).forEach(function (op, i) {
      var b = D.el("button", { class: "segmented__btn" + ((op.value === o.value || (o.value == null && i === 0)) ? " is-active" : ""),
        type: "button", text: op.label }, []);
      b.addEventListener("click", function () {
        buttons.forEach(function (x) { x.classList.remove("is-active"); });
        b.classList.add("is-active");
        if (o.onChange) o.onChange(op.value);
      });
      buttons.push(b);
      wrap.appendChild(b);
    });
    var node = o.label ? field(o.label, wrap) : wrap;
    node.getValue = function () { var a = buttons.filter(function (b) { return b.classList.contains("is-active"); })[0];
      return a ? a.textContent : null; };
    return node;
  }

  function button(o) {
    o = o || {};
    var cls = "btn" + (o.variant ? " btn--" + o.variant : "");
    var kids = [];
    if (o.icon) kids.push(D.el("span", { class: "ico ico--sm", "data-icon": o.icon }));
    if (o.label) kids.push(D.el("span", { text: o.label }));
    var b = D.el("button", { class: cls, type: "button", title: o.title || o.label || "" }, kids);
    if (o.onClick) b.addEventListener("click", o.onClick);
    I.paint(b);
    return b;
  }

  function chips(o) {
    o = o || {};
    var wrap = D.el("div", { class: "chips" });
    (o.items || []).forEach(function (item) {
      var c = D.el("button", { class: "chip" + (item.active ? " is-active" : ""), type: "button", text: item.label });
      c.addEventListener("click", function () {
        if (o.single) {
          D.qsa(".chip", wrap).forEach(function (x) { x.classList.remove("is-active"); });
          c.classList.add("is-active");
        } else c.classList.toggle("is-active");
        if (o.onChange) o.onChange(item.value, c.classList.contains("is-active"));
      });
      wrap.appendChild(c);
    });
    return wrap;
  }

  function row(children, cls) { return D.el("div", { class: "row" + (cls ? " " + cls : "") }, children); }
  function grid(children, cols) { return D.el("div", { class: "grid", style: { gridTemplateColumns: "repeat(" + (cols || 2) + ", minmax(0,1fr))" } }, children); }

  return { field: field, slider: slider, toggle: toggle, select: select, color: color, text: text,
    number: number, segmented: segmented, button: button, chips: chips, row: row, grid: grid };
});
