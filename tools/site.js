#!/usr/bin/env node
'use strict';
// Makes the folder of the web site: the page, and what a browser needs to install it as an app that also starts without the internet
// (docs/phone.md). All paths are relative, so it works in any folder of any https address.
//   node tools/site.js [--from build/lantern.html] [--out build/site]
// build/lantern.html itself stays a single file that asks nobody for anything; only the copy here names other files.
var fs = require('fs'), path = require('path'), crypto = require('crypto'), icon = require('./icon.js'), ROOT = path.join(__dirname, '..');
var ICONS = [['icon-192.png', 192, 'any', { back: 'round', lamp: 0.72, glow: true }], ['icon-512.png', 512, 'any', { back: 'round', lamp: 0.72, glow: true }],
  ['icon-mask-192.png', 192, 'maskable', { back: 'full', lamp: 0.54, glow: true }], ['icon-mask-512.png', 512, 'maskable', { back: 'full', lamp: 0.54, glow: true }], ['icon-touch.png', 180, null, { back: 'full', lamp: 0.66, glow: true }]];
var HEAD = '<link id="site-manifest" rel="manifest" href="manifest.webmanifest">\n<link id="site-touch" rel="apple-touch-icon" href="icon-touch.png">\n<script id="site-worker">\n' +
  "// Keeps this page for the next start (sw.js), and looks for a new version when somebody comes back to it after an hour or more.\n" +
  "if (navigator.serviceWorker && /^https?:$/.test(location.protocol)) window.addEventListener('load', function () {\n" +
  "  navigator.serviceWorker.register('sw.js').then(function (r) {\n    var last = Date.now();\n" +
  "    document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - last > 3600000) { last = Date.now(); r.update().catch(function () { }); } });\n" +
  '  }).catch(function () { });\n});\n</script>\n';
function manifest() {
  return { id: 'lantern', name: 'Lantern', short_name: 'Lantern', description: 'A whole computer, built from nothing, in one web page.', lang: 'en', start_url: './?app', scope: './', display: 'standalone', orientation: 'any',
    background_color: '#0d0b14', theme_color: '#0d0b14', categories: ['entertainment', 'education', 'games'],
    icons: ICONS.filter(function (i) { return i[2]; }).map(function (i) { return { src: i[0], sizes: i[1] + 'x' + i[1], type: 'image/png', purpose: i[2] }; }) };
}
function site(html) { // -> {file name: bytes}
  var at = html.indexOf('</head>\n<body>'), page, out = {};
  if (at < 0 || html.indexOf('<canvas id="screen">') < 0) throw new Error('this is not the page that tools/build.js makes');
  if (html.indexOf('id="site-') >= 0 && html.indexOf('id="site-') < at) throw new Error('this page is already one of a web site');
  page = Buffer.from(html.slice(0, at) + HEAD + html.slice(at), 'utf8');
  out['index.html'] = page;
  out['sw.js'] = Buffer.from(fs.readFileSync(path.join(ROOT, 'phone/sw.js'), 'utf8').replace(/\r\n/g, '\n').replace('@HASH@', crypto.createHash('sha256').update(page).digest('hex')));
  out['manifest.webmanifest'] = Buffer.from(JSON.stringify(manifest(), null, 1) + '\n');
  ICONS.forEach(function (i) { out[i[0]] = icon.png(icon.draw(i[1], i[3]), i[1], i[1]); });
  out['.nojekyll'] = Buffer.alloc(0);
  return out;
}
module.exports = { site: site, manifest: manifest };
if (require.main === module) {
  var argv = process.argv.slice(2), from = path.join(ROOT, 'build/lantern.html'), to = path.join(ROOT, 'build/site'), i, files, n;
  for (i = 0; i < argv.length; i += 2) { if (argv[i] === '--from' && argv[i + 1]) from = path.resolve(argv[i + 1]); else if (argv[i] === '--out' && argv[i + 1]) to = path.resolve(argv[i + 1]); else { console.error('node tools/site.js [--from build/lantern.html] [--out build/site]'); process.exit(1); } }
  files = site(fs.readFileSync(from, 'utf8'));
  if (fs.existsSync(to)) { // only a folder of our own is emptied
    if (fs.readdirSync(to).length && !fs.existsSync(path.join(to, 'sw.js'))) { console.error(to + ' holds something else. Nothing was written.'); process.exit(1); }
    fs.readdirSync(to).forEach(function (f) { if (/^(index\.html|sw\.js|manifest\.webmanifest|icon-[\w-]+\.png|\.nojekyll)$/.test(f)) fs.rmSync(path.join(to, f)); });
  }
  fs.mkdirSync(to, { recursive: true });
  for (n in files) { fs.writeFileSync(path.join(to, n), files[n]); console.log((files[n].length + '').padStart(9) + '  ' + n); }
  console.log(to);
}
