/* ARTISAN — minimal PNG encoder (8-bit RGBA, zlib "stored" deflate).
   Pure JS so it runs identically in UXP and in the Node test harness. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.png = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(buf, start, end) {
    var c = 0xffffffff;
    for (var i = start; i < end; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function adler32(buf) {
    var a = 1, b = 0, len = buf.length, i = 0;
    while (i < len) {
      var chunk = Math.min(len - i, 3800);
      for (var j = 0; j < chunk; j++) { a += buf[i + j]; b += a; }
      a %= 65521; b %= 65521; i += chunk;
    }
    return ((b << 16) | a) >>> 0;
  }

  function zlibStored(raw) {
    var blockMax = 65535;
    var blocks = Math.max(1, Math.ceil(raw.length / blockMax));
    var out = new Uint8Array(2 + raw.length + blocks * 5 + 4);
    var p = 0;
    out[p++] = 0x78; out[p++] = 0x01;
    for (var b = 0; b < blocks; b++) {
      var start = b * blockMax;
      var len = Math.min(blockMax, raw.length - start);
      out[p++] = b === blocks - 1 ? 1 : 0;
      out[p++] = len & 0xff; out[p++] = (len >>> 8) & 0xff;
      out[p++] = (~len) & 0xff; out[p++] = ((~len) >>> 8) & 0xff;
      out.set(raw.subarray(start, start + len), p);
      p += len;
    }
    var ad = adler32(raw);
    out[p++] = (ad >>> 24) & 0xff; out[p++] = (ad >>> 16) & 0xff;
    out[p++] = (ad >>> 8) & 0xff; out[p++] = ad & 0xff;
    return out.subarray(0, p);
  }

  function chunk(type, data) {
    var len = data.length;
    var out = new Uint8Array(12 + len + 4);
    var p = 0;
    out[p++] = (len >>> 24) & 0xff; out[p++] = (len >>> 16) & 0xff;
    out[p++] = (len >>> 8) & 0xff; out[p++] = len & 0xff;
    for (var i = 0; i < 4; i++) out[p++] = type.charCodeAt(i);
    out.set(data, p); p += len;
    var crc = crc32(out, 4, p);
    out[p++] = (crc >>> 24) & 0xff; out[p++] = (crc >>> 16) & 0xff;
    out[p++] = (crc >>> 8) & 0xff; out[p++] = crc & 0xff;
    return out.subarray(0, p);
  }

  function encode(rgba, width, height) {
    var stride = width * 4;
    var raw = new Uint8Array((stride + 1) * height);
    for (var y = 0; y < height; y++) {
      var o = y * (stride + 1);
      raw[o] = 0;
      raw.set(rgba.subarray(y * stride, y * stride + stride), o + 1);
    }
    var ihdr = new Uint8Array(13);
    ihdr[0] = (width >>> 24) & 0xff; ihdr[1] = (width >>> 16) & 0xff;
    ihdr[2] = (width >>> 8) & 0xff; ihdr[3] = width & 0xff;
    ihdr[4] = (height >>> 24) & 0xff; ihdr[5] = (height >>> 16) & 0xff;
    ihdr[6] = (height >>> 8) & 0xff; ihdr[7] = height & 0xff;
    ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

    var sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    var parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", zlibStored(raw)), chunk("IEND", new Uint8Array(0))];
    var total = parts.reduce(function (n, p) { return n + p.length; }, 0);
    var out = new Uint8Array(total), off = 0;
    parts.forEach(function (p) { out.set(p, off); off += p.length; });
    return out;
  }

  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function toBase64(bytes) {
    var out = "", i;
    for (i = 0; i + 2 < bytes.length; i += 3) {
      var n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
      out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
    }
    if (i < bytes.length) {
      var rem = bytes.length - i;
      var m = (bytes[i] << 16) | (rem > 1 ? bytes[i + 1] << 8 : 0);
      out += B64[(m >> 18) & 63] + B64[(m >> 12) & 63];
      out += rem > 1 ? B64[(m >> 6) & 63] : "=";
      out += "=";
    }
    return out;
  }

  function toDataURL(rgba, width, height) {
    return "data:image/png;base64," + toBase64(encode(rgba, width, height));
  }

  return { encode: encode, crc32: crc32, adler32: adler32, toBase64: toBase64, toDataURL: toDataURL };
});
