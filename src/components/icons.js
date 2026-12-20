/* ARTISAN — inline icon set (24px grid, stroke based, currentColor).
   Bundled as path data so the panel never loads an icon font or a network file. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.icons = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var P = {
    menu: "M4 7h16M4 12h16M4 17h16",
    search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4.2-4.2",
    moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
    sun: "M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M18.4 5.6l1.4-1.4M4.2 19.8l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
    help: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.6 9a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.2 1-1.2 1.9M12 17h.01",
    settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.5-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.6 2 2 0 1 1 14 4.6a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z",
    spark: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z",
    database: "M12 3c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3zM5 6v12c0 1.7 3 3 7 3s7-1.3 7-3V6",
    layers: "M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5",
    brush: "M4 20c2 0 3-1 4-3l8-9 3 3-9 8c-2 1.7-3.4 1-6 1zM16 5l3 3",
    shapes: "M4 4h7v7H4zM17 4l3.5 6h-7zM7.5 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM14 20h7v-4h-7z",
    texture: "M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4",
    palette: "M12 3a9 9 0 0 0 0 18c1.7 0 2-1 1.5-2-.5-1 .2-2 1.5-2H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9zM7.5 10h.01M10.5 7h.01M15 8h.01",
    shadow: "M4 4h9v9H4zM9 15h11v5H9z",
    type: "M5 5h14M12 5v14M9 19h6",
    retouch: "M4 20l4-1 9-9-3-3-9 9zM15 5l4 4M14 20h6",
    grid: "M4 4h16v16H4zM9.3 4v16M14.6 4v16M4 9.3h16M4 14.6h16",
    device: "M7 3h10v18H7zM10 18h4",
    batch: "M4 6h6v6H4zM14 6h6v6h-6zM4 15h6v5H4zM14 15h6v5h-6z",
    export: "M12 3v11M8 7l4-4 4 4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
    robot: "M12 4v3M8 7h8a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM9.5 12h.01M14.5 12h.01M9.5 16h5",
    flow: "M5 5h5v5H5zM14 14h5v5h-5zM10 7.5h2.5a1.5 1.5 0 0 1 1.5 1.5v5",
    check: "M5 12.5l4.5 4.5L19 7",
    plus: "M12 5v14M5 12h14",
    minus: "M5 12h14",
    x: "M6 6l12 12M18 6L6 18",
    chevron: "M9 6l6 6-6 6",
    play: "M8 5l11 7-11 7z",
    pause: "M9 5v14M15 5v14",
    trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
    star: "M12 4l2.5 5.2 5.5.8-4 3.9 1 5.6L12 17l-5 2.5 1-5.6-4-3.9 5.5-.8z",
    download: "M12 4v10M8 11l4 4 4-4M5 20h14",
    upload: "M12 20V10M8 13l4-4 4 4M5 4h14",
    eye: "M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
    folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
    lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3",
    bolt: "M13 3 5 14h6l-1 7 8-11h-6z",
    grid2: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    arrowLeft: "M19 12H5M11 6l-6 6 6 6",
    arrowRight: "M5 12h14M13 6l6 6-6 6",
    refresh: "M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4",
    save: "M5 4h11l3 3v13H5zM8 4v5h7V4M8 14h8",
    sparkles: "M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6",
    users: "M9 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-3.3 3.1-5 7-5s7 1.7 7 5M17 5.5a3 3 0 0 1 0 6M18 20c0-2.4-.8-3.9-2-4.7",
    phone: "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM10 18h4",
    mail: "M3 6h18v12H3zM3 7l9 6 9-6",
    code: "M9 8l-4 4 4 4M15 8l4 4-4 4",
    copy: "M9 9h11v11H9zM4 15V4h11",
    unlock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 5.6-1.5",
    file: "M6 3h8l5 5v13H6zM14 3v5h5",
    wand: "M15 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM4 20l8-8",
    anaconda: "M4 17c0-3 2.6-4.2 6-4.2h3.2c2.6 0 4.3-1 4.3-2.8 0-1.7-1.6-2.6-3.6-2.6-1.9 0-3.2.7-3.9 1.8M3 8.4c1.4-1.2 3.2-1.6 5.2-1.2M17.6 13.9l2.9 1.3-1.1 3.2M9.5 12.9l-1.6 2.4 2.4 1.5",
    camera: "M4 8h3l1.6-2h6.8L17 8h3v11H4zM12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z",
    send: "M21 3 3 10.5l6.4 2.6L12 21l4.2-7.4L21 3zM9.4 13.1 21 3",
  };

  function svg(name, size) {
    var d = P[name] || P.spark;
    var s = size || 20;
    return '<svg class="icon" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="' + d + '"/></svg>';
  }

  function paint(root) {
    var nodes = (root || document).querySelectorAll("[data-icon]");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.getAttribute("data-painted") === "1") continue;
      n.innerHTML = svg(n.getAttribute("data-icon"), n.getAttribute("data-size") || 18);
      n.setAttribute("data-painted", "1");
    }
  }

  return { paths: P, svg: svg, paint: paint };
});
