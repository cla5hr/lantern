#!/usr/bin/env node
'use strict';
// Makes the Android app: one APK file with the page inside. No Android tools and no packages: everything an APK consists of is written here
// and in tools/dex.js, from the descriptions of the formats. docs/phone.md tells how to install it, and about keys.
//   node tools/apk.js [--key FILE] [--from build/lantern.html] [--out build/lantern.apk]
//   node tools/apk.js --new-key FILE        makes the key for real releases: once, outside of this folder, and to be kept
// Without --key the app is signed with a key for tests only (build/test-key.pem, made when it is missing).
var fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib'), dex = require('./dex.js'), icon = require('./icon.js'), HOME = require('../host/link.js').HOME, addresses = require('../relay/addresses.js'), ROOT = path.join(__dirname, '..');
var PACKAGE = 'io.github.cla5hr.lantern', MIN = 26, TARGET = 35;
// What the page may do in there, said once more in the web's own words: its own code and pictures, and nothing from anywhere.
var POLICY = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
// The blocks of addresses that are not public (relay/addresses.js), as letters in a string: see refuse4 in phone/app.smali.
var BLOCKS = addresses.BLOCKS4.map(function (b) { return String.fromCharCode(b[0], b[1], b[2], b[3], b[4], b[5].length) + b[5]; }).join('');
// Numbers of the attributes that Android's own programs look for, as its reference has them (android.R.attr).
var ATTR = { theme: 0x01010000, label: 0x01010001, icon: 0x01010002, name: 0x01010003, exported: 0x01010010, required: 0x0101028e, launchMode: 0x0101001d, configChanges: 0x0101001f, value: 0x01010024, mimeType: 0x01010026, scheme: 0x01010027, host: 0x01010028, pathPrefix: 0x0101002b,
  windowBackground: 0x01010054, drawable: 0x01010199, minSdkVersion: 0x0101020c, versionCode: 0x0101021b, versionName: 0x0101021c, windowSoftInputMode: 0x0101022b, targetSdkVersion: 0x01010270, allowBackup: 0x01010280, statusBarColor: 0x01010451, navigationBarColor: 0x01010452 };
var THEME = 0x01030129;                                 // android.R.style.Theme_DeviceDefault_NoActionBar
var NIGHT = 0xff0d0b14, ANDROID = 'http://schemas.android.com/apk/res/android';

// ---- resources and binary XML: chunks of (kind, size of the head, size of all) ------------------------------------------------
function chunk(kind, head, body) { var b = Buffer.alloc(8); b.writeUInt16LE(kind, 0); b.writeUInt16LE(8 + head.length, 2); b.writeUInt32LE(8 + head.length + body.length, 4); return Buffer.concat([b, head, body]); }
function u32(l) { var b = Buffer.alloc(l.length * 4); l.forEach(function (v, i) { b.writeUInt32LE(v >>> 0, i * 4); }); return b; }
function u16(l) { var b = Buffer.alloc(l.length * 2); l.forEach(function (v, i) { b.writeUInt16LE(v, i * 2); }); return b; }
function pool(l) {
  var at = [], data = [], n = 0;
  l.forEach(function (s) { var b = Buffer.concat([u16([s.length]), Buffer.from(s, 'utf16le'), u16([0])]); if (s.length > 0x7fff) throw new Error('string too long'); at.push(n); data.push(b); n += b.length; });
  if (n & 3) data.push(Buffer.alloc(4 - (n & 3)));
  return chunk(1, u32([l.length, 0, 0, 28 + l.length * 4, 0]), Buffer.concat([u32(at)].concat(data)));
}
function value(v) { // {ref}, {int}, {hex}, {bool}, {color} -> [kind, number]
  if (v.ref !== undefined) return [1, v.ref]; if (v.int !== undefined) return [16, v.int]; if (v.hex !== undefined) return [17, v.hex]; if (v.bool !== undefined) return [18, v.bool ? -1 : 0]; if (v.color !== undefined) return [28, v.color];
  throw new Error('value');
}
// node: [name, {attribute: 'text' or a value}, child…]. An attribute with a number in ATTR belongs to Android, any other to nobody.
function xml(root) {
  var ids = {}, texts = [], index = {}, out = [], line = 1;
  (function walk(n) { Object.keys(n[1]).forEach(function (a) { if (ATTR[a]) ids[a] = 1; }); n.slice(2).forEach(walk); })(root);
  Object.keys(ids).sort(function (a, b) { return ATTR[a] - ATTR[b]; }).forEach(function (a) { index['@' + a] = texts.length; texts.push(a); });      // these come first, in the same order as the table of their numbers
  var numbers = texts.map(function (a) { return ATTR[a]; });
  function text(s) { if (index[s] === undefined) { index[s] = texts.length; texts.push(s); } return index[s]; }
  function part(kind, body) { out.push(chunk(kind, u32([line++, -1]), u32(body))); }
  part(0x100, [text('android'), text(ANDROID)]);
  (function walk(n) {
    var l = Object.keys(n[1]).sort(function (a, b) { return (ATTR[a] || 0xffffffff) - (ATTR[b] || 0xffffffff); }), body = [-1, text(n[0]), 20 | 20 << 16, l.length, 0];
    l.forEach(function (a) {
      var v = n[1][a], raw = typeof v === 'string' ? text(v) : -1, t = raw >= 0 ? [3, raw] : value(v);
      body.push(ATTR[a] ? text(ANDROID) : -1, ATTR[a] ? index['@' + a] : text(a), raw, 8 | t[0] << 24, t[1]);
    });
    part(0x102, body); n.slice(2).forEach(walk); part(0x103, [-1, text(n[0])]);
  })(root);
  part(0x101, [text('android'), text(ANDROID)]);
  return chunk(3, Buffer.alloc(0), Buffer.concat([pool(texts), chunk(0x180, Buffer.alloc(0), u32(numbers))].concat(out)));
}
// types: [[type, {density, sdk}, [[name, value or file name or {parent, items: {attribute: value}}]]]] -> {data, id: {'type/name': number}}
function resources(types) {
  var files = [], keys = [], id = {}, body = [], self;
  types.forEach(function (t, i) { t[2].forEach(function (e, j) { id[t[0] + '/' + e[0]] = 0x7f000000 | i + 1 << 16 | j; keys.push(e[0]); }); });
  keys = keys.filter(function (k, i) { return keys.indexOf(k) === i; });
  types.forEach(function (t, i) {
    var at = [], data = [], n = 0, config = Buffer.alloc(64), fix = function (v) { return typeof v.ref === 'string' ? { ref: id[v.ref] } : v; };
    config.writeUInt32LE(64, 0); config.writeUInt16LE(t[1].density || 0, 14); config.writeUInt16LE(t[1].sdk || 0, 24);
    t[2].forEach(function (e) {
      var v = e[1], b, w, items;
      if (typeof v === 'string') { files.push(v); w = [3, files.length - 1]; b = u32([8, keys.indexOf(e[0]), 8 | w[0] << 24, w[1]]); }
      else if (v.items) { items = Object.keys(v.items).sort(function (a, b) { return ATTR[a] - ATTR[b]; }); b = u32([16 | 1 << 16, keys.indexOf(e[0]), v.parent, items.length].concat([].concat.apply([], items.map(function (a) { w = value(fix(v.items[a])); return [ATTR[a], 8 | w[0] << 24, w[1]]; })))); }
      else { w = value(fix(v)); b = u32([8, keys.indexOf(e[0]), 8 | w[0] << 24, w[1]]); }
      at.push(n); data.push(b); n += b.length;
    });
    body.push(chunk(0x202, u32([i + 1, t[2].length]), u32(t[2].map(function () { return 0; }))));
    body.push(chunk(0x201, Buffer.concat([u32([i + 1, t[2].length, 84 + t[2].length * 4]), config]), Buffer.concat([u32(at)].concat(data))));
  });
  var a = pool(types.map(function (t) { return t[0]; })), b = pool(keys), name = Buffer.alloc(256); name.write(PACKAGE, 0, 'utf16le');
  self = chunk(0x200, Buffer.concat([u32([0x7f]), name, u32([288, types.length, 288 + a.length, keys.length, 0])]), Buffer.concat([a, b].concat(body)));
  return { data: chunk(2, u32([1]), Buffer.concat([pool(files), self])), id: id };
}

// ---- the parts of the app -----------------------------------------------------------------------------------------------------
function manifest(id, version) {
  var n = version.split('.').map(Number), home = new URL(HOME), all = 0x5000ffff;       // all: every change that would start the window anew (turning the phone, another keyboard …) is ours to handle, and the page does
  if (n.length !== 3 || n.some(function (v) { return !(v >= 0 && v < 100); })) throw new Error('version ' + version);
  return ['manifest', { versionCode: { int: n[0] * 10000 + n[1] * 100 + n[2] }, versionName: version, package: PACKAGE },
    ['uses-sdk', { minSdkVersion: { int: MIN }, targetSdkVersion: { int: TARGET } }],
    ['uses-permission', { name: 'android.permission.INTERNET' }],                       // for Tin Can, from browser to browser, and for Moth; the page itself is never loaded from there
    ['uses-permission', { name: 'android.permission.RECORD_AUDIO' }], ['uses-permission', { name: 'android.permission.MODIFY_AUDIO_SETTINGS' }],      // to talk in Tin Can. Android asks the user for the first; without the second, which nobody is asked for, web views find no microphone
    ['uses-feature', { name: 'android.hardware.microphone', required: { bool: false } }],      // good without one, too
    ['application', { theme: { ref: id['style/app'] }, label: 'Lantern', icon: { ref: id['mipmap/lantern'] }, allowBackup: { bool: false } },      // no copy of somebody's files on a server of the phone's maker
      ['meta-data', { name: 'android.webkit.WebView.MetricsOptOut', value: { bool: true } }], ['meta-data', { name: 'android.webkit.WebView.EnableSafeBrowsing', value: { bool: false } }],      // nobody is told about the one address there is
      ['activity', { name: PACKAGE + '.Main', exported: { bool: true }, launchMode: { int: 2 }, configChanges: { hex: all }, windowSoftInputMode: { hex: 0x10 } },
        ['intent-filter', {}, ['action', { name: 'android.intent.action.MAIN' }], ['category', { name: 'android.intent.category.LAUNCHER' }]],
        ['intent-filter', {}, ['action', { name: 'android.intent.action.VIEW' }], ['category', { name: 'android.intent.category.DEFAULT' }], ['category', { name: 'android.intent.category.BROWSABLE' }], ['data', { scheme: 'https', host: home.host, pathPrefix: home.pathname }]],
        ['intent-filter', {}, ['action', { name: 'android.intent.action.SEND' }], ['category', { name: 'android.intent.category.DEFAULT' }], ['data', { mimeType: 'text/plain' }]]]]];
}
// The page as it is, and a word for web views that are too old. In the style of such old ones.
var OLD = '<script id="site-old">\n(function () {\n  var m = /Chrome\\/(\\d+)/.exec(navigator.userAgent), d;\n  if (!m || +m[1] >= 80) return;\n  window.addEventListener("load", function () {\n    d = document.createElement("div");\n' +
  '    d.textContent = "The part of Android that shows Lantern is from long ago (version " + m[1] + "). Get the newest \\u201cAndroid System WebView\\u201d and \\u201cChrome\\u201d from the Play Store if something does not work. Tap here to go on.";\n' +
  '    d.style.cssText = "position: fixed; left: 0; right: 0; top: 0; padding: 16px; background: #f6c177; color: #241c3c; font: 16px sans-serif";\n    d.onclick = function () { document.body.removeChild(d); };\n    document.body.appendChild(d);\n  });\n})();\n</script>\n';
function page(html) { var at = html.indexOf('</head>\n<body>'); if (at < 0 || html.indexOf('<canvas id="screen">') < 0 || /id="site-/.test(html.slice(0, at))) throw new Error('this is not the page that tools/build.js makes'); return html.slice(0, at) + OLD + html.slice(at); }
function program() { return fs.readFileSync(path.join(ROOT, 'phone/app.smali'), 'utf8').replace('@POLICY@', POLICY).replace('"@BLOCKS@"', function () { return JSON.stringify(BLOCKS); }); }
function parts(html, version) { // [name, bytes, packed?]
  var r = resources([['color', {}, [['night', { color: NIGHT }]]], ['drawable', { density: 640 }, [['back', 'res/back.png'], ['front', 'res/front.png'], ['ink', 'res/ink.png']]], ['mipmap', { density: 0xfffe, sdk: 26 }, [['lantern', 'res/lantern.xml']]],
    ['style', {}, [['app', { parent: THEME, items: { windowBackground: { ref: 'color/night' }, statusBarColor: { color: NIGHT }, navigationBarColor: { color: NIGHT } } }]]]]);
  function layer(n) { return { drawable: { ref: r.id['drawable/' + n] } }; }
  function picture(o) { return icon.png(icon.draw(432, o), 432, 432); }                 // 108 units in the finest grain; phones cut any shape out of the middle 72
  return [['AndroidManifest.xml', xml(manifest(r.id, version)), true], ['classes.dex', dex.assemble(program()), true], ['resources.arsc', r.data, false],
    ['assets/index.html', Buffer.from(page(html)), true], ['res/lantern.xml', xml(['adaptive-icon', {}, ['background', layer('back')], ['foreground', layer('front')], ['monochrome', layer('ink')]]), true],
    ['res/back.png', picture({ back: 'full' }), false], ['res/front.png', picture({ lamp: 0.44, glow: true }), false], ['res/ink.png', picture({ lamp: 0.44, ink: 0xffffff }), false]];
}

// ---- zip and signature --------------------------------------------------------------------------------------------------------
// -> [the files, the list of them, the end]; what is not packed begins at a multiple of 4, for Android reads it in place
function zip(list) {
  var out = [], dir = [], at = 0, size = 0;
  list.forEach(function (f) {
    var name = Buffer.from(f[0]), raw = f[1], data = f[2] ? zlib.deflateRawSync(raw, { level: 9 }) : raw, pad = f[2] ? 0 : 6 + (-(at + 30 + name.length + 6) & 3), extra = Buffer.alloc(pad), h = Buffer.alloc(30), d = Buffer.alloc(46), crc = zlib.crc32(raw) >>> 0;
    if (pad) { extra.writeUInt16LE(0xd935, 0); extra.writeUInt16LE(pad - 4, 2); extra.writeUInt16LE(4, 4); }       // the field that Android's own tools fill up with
    [0x04034b50].forEach(function (v) { h.writeUInt32LE(v, 0); }); h.writeUInt16LE(20, 4); h.writeUInt16LE(f[2] ? 8 : 0, 8); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(name.length, 26); h.writeUInt16LE(pad, 28);
    d.writeUInt32LE(0x02014b50, 0); d.writeUInt16LE(20, 4); h.copy(d, 6, 4, 28); d.writeUInt32LE(at, 42);         // the same again, with the place; the time is always 1 January 1980, so the same page gives the same file
    out.push(h, name, extra, data); dir.push(d, name); at += 30 + name.length + pad + data.length; size += 46 + name.length;
  });
  var end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(list.length, 8); end.writeUInt16LE(list.length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16);
  return [Buffer.concat(out), Buffer.concat(dir), end];
}
function lp() { var b = Buffer.concat(Array.prototype.slice.call(arguments)); return Buffer.concat([u32([b.length]), b]); }      // with its length in front
// APK Signature Scheme v2: a check sum over everything, signed, in a block between the files and the list of them.
function sign(three, key) {
  var sums = [], n = 0, i, algo = u32([0x0103]);                                         // RSA (PKCS #1 v1.5) with SHA-256
  three.forEach(function (b) { for (i = 0; i < b.length; i += 1048576) { var c = b.subarray(i, i + 1048576), h = Buffer.alloc(5); h[0] = 0xa5; h.writeUInt32LE(c.length, 1); sums.push(crypto.createHash('sha256').update(h).update(c).digest()); n++; } });
  var h = Buffer.alloc(5); h[0] = 0x5a; h.writeUInt32LE(n, 1);
  var sum = crypto.createHash('sha256').update(h).update(Buffer.concat(sums)).digest(), said = Buffer.concat([lp(lp(algo, lp(sum))), lp(lp(key.cert)), lp()]);
  var signer = Buffer.concat([lp(said), lp(lp(algo, lp(crypto.sign('sha256', said, key.key)))), lp(crypto.createPublicKey(key.key).export({ type: 'spki', format: 'der' }))]), all = lp(lp(signer));
  var pair = Buffer.alloc(12); pair.writeBigUInt64LE(BigInt(4 + all.length), 0); pair.writeUInt32LE(0x7109871a, 8);
  var size = Buffer.alloc(8); size.writeBigUInt64LE(BigInt(pair.length + all.length + 24));
  return Buffer.concat([size, pair, all, size, Buffer.from('APK Sig Block 42')]);
}
function der(tag) { var b = Buffer.concat(Array.prototype.slice.call(arguments, 1)), n = b.length, l = n < 128 ? [n] : n < 256 ? [0x81, n] : [0x82, n >> 8, n & 255]; return Buffer.concat([Buffer.from([tag].concat(l)), b]); }
// A key and a paper that says whose it is (X.509, signed by itself). Android compares it with the one of the app that is there already.
function newKey(name) {
  var k = crypto.generateKeyPairSync('rsa', { modulusLength: 3072 }), oid = der(0x30, Buffer.from('06092a864886f70d01010b0500', 'hex')), who = der(0x30, der(0x31, der(0x30, Buffer.from('0603550403', 'hex'), der(0x0c, Buffer.from(name))))), serial = crypto.randomBytes(8); serial[0] = serial[0] & 127 | 64;
  var said = der(0x30, der(0xa0, Buffer.from([2, 1, 2])), der(2, serial), oid, who, der(0x30, der(0x17, Buffer.from('260101000000Z')), der(0x18, Buffer.from('20660101000000Z'))), who, k.publicKey.export({ type: 'spki', format: 'der' }));
  var cert = der(0x30, said, oid, der(3, Buffer.from([0]), crypto.sign('sha256', said, k.privateKey)));
  return k.privateKey.export({ type: 'pkcs8', format: 'pem' }) + '-----BEGIN CERTIFICATE-----\n' + cert.toString('base64').replace(/(.{64})/g, '$1\n').trim() + '\n-----END CERTIFICATE-----\n';
}
function readKey(pem) {
  var c = /-----BEGIN CERTIFICATE-----([^-]+)-----END CERTIFICATE-----/.exec(pem), k = { key: crypto.createPrivateKey(pem), cert: c && Buffer.from(c[1], 'base64') };
  if (!c || k.key.asymmetricKeyType !== 'rsa' || !new crypto.X509Certificate(k.cert).checkPrivateKey(k.key)) throw new Error('this file does not hold a key made with --new-key');
  return k;
}
function apk(html, version, pem) { var z = zip(parts(html, version)), block = sign(z, readKey(pem)), end = Buffer.from(z[2]); end.writeUInt32LE(z[0].length + block.length, 16); return Buffer.concat([z[0], block, z[1], end]); }       // what is signed says where the list would be without the block
module.exports = { apk: apk, newKey: newKey, program: program, PACKAGE: PACKAGE, POLICY: POLICY };

if (require.main === module) {
  var o = { from: path.join(ROOT, 'build/lantern.html'), out: path.join(ROOT, 'build/lantern.apk') }, a = process.argv.slice(2), i, test = path.join(ROOT, 'build/test-key.pem'), file;
  for (i = 0; i < a.length; i += 2) { if (!/^--(key|from|out|new-key)$/.test(a[i]) || !a[i + 1]) { console.error('node tools/apk.js [--key FILE] [--from build/lantern.html] [--out build/lantern.apk]\nnode tools/apk.js --new-key FILE'); process.exit(1); } o[a[i].slice(2)] = path.resolve(a[i + 1]); }
  if (o['new-key']) {
    file = o['new-key'];
    i = path.relative(fs.realpathSync(ROOT), path.join(fs.realpathSync(path.dirname(file)), path.basename(file)));
    if (!/^\.\.[\\\/]/.test(i) && !path.isAbsolute(i)) { console.error('Not inside the project: it could end up in public with it. Choose another folder.'); process.exit(1); }
    if (fs.existsSync(file)) { console.error('There is a file with this name already, perhaps the key itself. Nothing was written.'); process.exit(1); }
    fs.writeFileSync(file, newKey('Lantern'), { flag: 'wx', mode: 0o600 });
    console.log(file + '\nThis is the key for the app. Keep it, and a second copy somewhere else, and show it to nobody:\n  * lost: phones that have the app can never be given a newer one;\n  * stolen: somebody else could make one that they take for yours.'); process.exit(0);
  }
  if (!o.key && !fs.existsSync(test)) { fs.mkdirSync(path.dirname(test), { recursive: true }); fs.writeFileSync(test, newKey('Lantern, only a test'), { mode: 0o600 }); }
  var version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version, out = apk(fs.readFileSync(o.from, 'utf8'), version, fs.readFileSync(o.key || test, 'utf8'));
  fs.writeFileSync(o.out, out); console.log(o.out + '\nLantern ' + version + ' for Android 8 and newer, ' + (out.length / 1048576).toFixed(1) + ' MB');
  if (!o.key) console.log('Signed with a TEST key (build/test-key.pem). Good for trying it, not for others: an app signed with another key later can\'t replace this one.\nAndroid then wants the old one removed first, and its files go with it. See docs/phone.md.');
}
