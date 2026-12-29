'use strict';
// Packs the host code and disk images into one self-contained HTML file.
var fs = require('fs'), path = require('path'), zlib = require('zlib'), HOST = path.join(__dirname, '..', 'host');
function bundle(entry) { // tiny CommonJS bundler
  var ids = {}, mods = [];
  function add(f) {
    if (ids[f] !== undefined) return ids[f];
    var id = ids[f] = mods.length; mods.push('');
    var src = fs.readFileSync(f, 'utf8').replace(/require\('(\.[^']+)'\)/g, function (m, p) { return '__req(' + add(path.resolve(path.dirname(f), p)) + ')'; });
    mods[id] = 'function (module, exports, __req) {' + src + '\n}'; return id;
  }
  var e = add(path.join(HOST, entry));
  return '(function () {\nvar defs = [' + mods.join(',\n') + '], got = [];\nfunction __req(i) { if (!got[i]) { got[i] = { exports: {} }; defs[i](got[i], got[i].exports, __req); } return got[i].exports; }\n__req(' + e + ');\n})();';
}
function page(img, out, extra) {
  var k = img.kernel, packed = zlib.deflateRawSync(img.system, { level: 9 }), info = Object.assign({ codeBytes: k.codeBytes, bss: k.bss, entry: k.entry, systemBytes: img.system.length }, extra || {});
  var js = bundle('main.js'); if (/<\/script/i.test(js)) throw new Error('host code contains a closing script tag');
  var html = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Lantern</title>\n<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, interactive-widget=resizes-visual">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Lantern">\n<meta name="apple-mobile-web-app-status-bar-style" content="black">\n<meta name="theme-color" content="#0d0b14">\n<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Crect x=\'7\' y=\'6\' width=\'10\' height=\'15\' rx=\'3\' fill=\'%232a1e2e\'/%3E%3Crect x=\'9\' y=\'8\' width=\'6\' height=\'11\' rx=\'2\' fill=\'%23ffc860\'/%3E%3Crect x=\'5\' y=\'4\' width=\'14\' height=\'2\' fill=\'%232a1e2e\'/%3E%3C/svg%3E">\n'
    + '<style>\nhtml, body { margin: 0; height: 100%; overflow: hidden; background: #0d0b14; overscroll-behavior: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }\ncanvas { display: block; outline: none; touch-action: none; }\n#keys { position: fixed; left: 0; top: 0; width: 1px; height: 1px; opacity: 0; border: 0; padding: 0; resize: none; pointer-events: none; font-size: 16px; -webkit-user-select: text; user-select: text; }\n#note { position: fixed; left: 50%; top: 42%; transform: translateX(-50%); color: #f6c177; font: 16px/1.5 system-ui, sans-serif; text-align: center; padding: 0 24px; }\n</style>\n</head>\n<body>\n<canvas id="screen"></canvas>\n<textarea id="keys" aria-label="Keyboard input for the Lantern computer screen" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>\n<div id="note" role="status">Starting…</div>\n<noscript>This page is a computer that runs in JavaScript. Please switch JavaScript on.</noscript>\n'
    + '<script type="application/json" id="info">' + JSON.stringify(info) + '</script>\n<script type="text/plain" id="kernel">' + k.bin.toString('base64') + '</script>\n<script type="text/plain" id="system">' + packed.toString('base64') + '</script>\n<script>\n' + js + '\n</script>\n</body>\n</html>\n';
  fs.writeFileSync(out, html);
  return html.length;
}
module.exports = { page: page, bundle: bundle };
