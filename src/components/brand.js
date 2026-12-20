/* ARTISAN — brand marks. Inline SVG so the panel never loads an image file. */
(function () {
  "use strict";
  var A = window.ARTISAN;

  function logo(size) {
    size = size || 28;
    return '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '" role="img" aria-label="ARTISAN">' +
      '<defs><linearGradient id="ag' + size + '" x1="0" y1="0" x2="0.9" y2="1">' +
      '<stop offset="0" stop-color="#5FD8C8"/><stop offset="0.55" stop-color="#37A79B"/><stop offset="1" stop-color="#1E5F5B"/>' +
      '</linearGradient></defs>' +
      '<path d="M50 4 L89 25 V57 L50 96 L11 57 V25 Z" fill="url(#ag' + size + ')"/>' +
      '<path d="M50 22 L73 78 H60 L50 51 L40 78 H27 Z" fill="#08110F"/>' +
      '<rect x="41.5" y="60" width="17" height="7" rx="2" fill="#5FD8C8"/></svg>';
  }

  function anaconda(size) {
    size = size || 84;
    return '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size + '" role="img" aria-label="Anaconda">' +
      '<defs><linearGradient id="an' + size + '" x1="0" y1="1" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#072B1B"/><stop offset="0.45" stop-color="#18935A"/><stop offset="1" stop-color="#57F0A5"/>' +
      '</linearGradient><linearGradient id="ah' + size + '" x1="0" y1="1" x2="0.4" y2="0">' +
      '<stop offset="0" stop-color="#0B4A2C"/><stop offset="1" stop-color="#26C079"/></linearGradient></defs>' +
      '<path d="M24 88 C46 90 56 78 46 70 C36 62 22 66 22 54 C22 42 34 36 48 36" stroke="url(#an' + size + ')" stroke-width="11" stroke-linecap="round" fill="none"/>' +
      '<path d="M40 40 C34 26 40 12 54 10 C64 9 70 14 70 20 L58 30 Z" fill="url(#ah' + size + ')"/>' +
      '<path d="M44 34 C44 22 56 14 68 18 C74 20 76 26 74 32 L86 38 C92 41 90 48 84 49 L64 50 C52 50 46 44 44 34 Z" fill="url(#an' + size + ')"/>' +
      '<path d="M58 22 L90 33 C96 35 95 45 88 46 L64 48 C54 48 50 40 54 32 C55 28 56 24 58 22 Z" fill="#04200F"/>' +
      '<path d="M56 26 L74 30 L60 33 Z" fill="#0A3B22"/>' +
      '<ellipse cx="70" cy="34" rx="6.4" ry="4.4" fill="#E4FF2E" transform="rotate(10 70 34)"/>' +
      '<ellipse cx="70.4" cy="34" rx="1.3" ry="3.6" fill="#040A07" transform="rotate(10 70.4 34)"/>' +
      '<path d="M63 29 L77 33" stroke="#02150C" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M77 43 L80 60 L70 46 Z" fill="#F7FFFA"/><path d="M64 45 L66 60 L58 47 Z" fill="#F7FFFA"/>' +
      '<path d="M88 44 C94 45 97 49 99 52 M99 52 L99 44 M99 52 L99 60" stroke="#E01B3C" stroke-width="3.4" stroke-linecap="round" fill="none"/>' +
      '<circle cx="36" cy="52" r="2.6" fill="#57F0A5" opacity="0.45"/><circle cx="31" cy="64" r="2.6" fill="#57F0A5" opacity="0.35"/>' +
      '<circle cx="39" cy="76" r="2.6" fill="#57F0A5" opacity="0.3"/></svg>';
  }

  A.brand = { logo: logo, anaconda: anaconda };
})();
