'use strict';
// A folder of this computer as a small web site of its own, for the window "Porthole" in Lantern: a game the user has,
// made for browsers. relay.js starts it with --game FOLDER. Only for this computer, and only to be read:
//   * It listens on 127.0.0.1 only, on a port of its own. That is another origin than Lantern's, so what runs there can touch
//     neither Lantern's page nor its files. (Not "localhost": browsers take that for a foreign site and may forget its saves.)
//   * Only Lantern's page may show it in a frame; other sites in the same browser get nothing.
//   * Nothing outside of the folder is handed out, whatever the address or a link in the folder says.
// The files are served as they are. Around the first page lies a small one of ours (/~lantern/) that listens for the keys
// Ctrl+Alt+L, because Lantern itself can't see any key while the game has the keyboard. And it lets the game ask for a folder:
// browsers refuse showDirectoryPicker() to pages in a frame, but not the older <input webkitdirectory>, which does the same.
var http = require('http'), fs = require('fs'), path = require('path');
var TYPES = { html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', wasm: 'application/wasm', txt: 'text/plain; charset=utf-8', list: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', ico: 'image/x-icon', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm', woff2: 'font/woff2', ttf: 'font/ttf' };
var FIRST = ['host.html', 'index.html', 'index.htm'];

function around(first, page) { // our page around the first one of the folder
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Porthole</title>\n<style>html, body { margin: 0; height: 100%; overflow: hidden; background: #000 } iframe { display: block; width: 100%; height: 100%; border: 0 }</style>\n</head>\n<body>\n'
    + '<iframe allow="autoplay; fullscreen; gamepad; cross-origin-isolated"></iframe>\n<script>\n(' + String(function (first, page) {
      var f = document.querySelector('iframe'), known = new WeakSet();
      function key(e) {
        if (!e.ctrlKey || !e.altKey || e.code !== 'KeyL') return;
        e.preventDefault(); e.stopImmediatePropagation();
        all(window, function (w) { if (w.document.pointerLockElement) w.document.exitPointerLock(); });
        window.parent.postMessage('lantern: back', page);
      }
      function all(w, run) { // this window and the frames in it that we may look into
        var i; try { if (!w.document) return; } catch (e) { return; }
        run(w); for (i = 0; i < w.length; i++) all(w[i], run);
      }
      function look() { all(window, function (w) { if (!known.has(w.document)) { known.add(w.document); w.addEventListener('keydown', key, true); if (w !== window) w.showDirectoryPicker = function () { return folder(w); }; } }); }
      function folder(w) { // what showDirectoryPicker gives, made from the list of files: to be read only
        return new Promise(function (yes, no) {
          var i = w.document.createElement('input'); i.type = 'file'; i.webkitdirectory = true; i.style.display = 'none'; w.document.body.appendChild(i);
          i.addEventListener('cancel', function () { i.remove(); no(new w.DOMException('The user aborted a request.', 'AbortError')); });
          i.addEventListener('change', function () {
            var top = dir(i.files.length ? i.files[0].webkitRelativePath.split('/')[0] : ''), k, d, l, n;
            for (k = 0; k < i.files.length; k++) { l = i.files[k].webkitRelativePath.split('/'); d = top; for (n = 1; n < l.length - 1; n++) { if (!d.has.has(l[n])) d.has.set(l[n], dir(l[n])); d = d.has.get(l[n]); } d.has.set(l[n], file(i.files[k])); }
            i.remove(); yes(top.handle);
          });
          i.click();
          function file(f) { return { handle: { kind: 'file', name: f.name, getFile: function () { return Promise.resolve(f); }, isSameEntry: function (o) { return Promise.resolve(o === this); }, queryPermission: granted, requestPermission: granted } }; }
          function granted() { return Promise.resolve('granted'); }
          function dir(name) {
            var has = new Map();
            function get(kind) { return function (n) { var e = has.get(n); return e && e.handle.kind === kind ? Promise.resolve(e.handle) : Promise.reject(new w.DOMException(e ? 'It is of another kind.' : 'There is no ' + n, e ? 'TypeMismatchError' : 'NotFoundError')); }; }
            var h = { kind: 'directory', name: name, getFileHandle: get('file'), getDirectoryHandle: get('directory'), queryPermission: granted, requestPermission: granted, isSameEntry: function (o) { return Promise.resolve(o === h); },
              entries: async function* () { for (var e of has) yield [e[0], e[1].handle]; }, keys: async function* () { yield* has.keys(); }, values: async function* () { for (var e of has.values()) yield e.handle; } };
            h[Symbol.asyncIterator] = h.entries;
            return { handle: h, has: has };
          }
        });
      }
      function deep() { var w = f.contentWindow; try { while (w.length === 1 && w[0].document) w = w[0]; } catch (e) { } if (document.hasFocus()) w.focus(); } // to the game itself, not to a page around it
      window.addEventListener('message', function (e) { if (e.source === window.parent && e.origin === page && e.data === 'lantern: yours') deep(); });
      f.addEventListener('load', look);
      setInterval(look, 500); look();
      f.src = first;
    }) + ')(' + JSON.stringify(first).replace(/</g, '\\u003c') + ', ' + JSON.stringify(page).replace(/</g, '\\u003c') + ');\n</script>\n</body>\n</html>\n';
}

// What is wrong with a folder, as a sentence, or null. first: its first page, if the user named one
function wrong(folder, first) {
  var st; try { st = fs.statSync(folder); } catch (e) { return 'There is no folder ' + folder; }
  if (!st.isDirectory()) return folder + ' is not a folder';
  if (first ? !fs.existsSync(path.join(folder, first)) : !FIRST.some(function (f) { return fs.existsSync(path.join(folder, f)); })) return 'There is no ' + (first || FIRST.slice(0, 2).join(' or ')) + ' in ' + folder;
  return null;
}

// opts: {folder, first, port, page: Lantern's origin}. done({url, port, close()})
function start(opts, done) {
  var root = fs.realpathSync(opts.folder), first = opts.first || FIRST.filter(function (f) { return fs.existsSync(path.join(root, f)); })[0], me = '', shell = null;
  var COMMON = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Origin-Agent-Cluster': '?1', 'Content-Security-Policy': 'frame-ancestors \'self\' ' + opts.page };
  function send(res, code, head, body) { res.writeHead(code, Object.assign({ 'Cache-Control': 'no-cache' }, COMMON, head)); res.end(body); }
  function no(res, code, text) { send(res, code, { 'Content-Type': 'text/plain; charset=utf-8' }, text + '\n'); }
  var server = http.createServer({ maxHeaderSize: 16384 }, function (req, res) {
    var h = req.headers, site = h['sec-fetch-site'], ours = req.url === '/~lantern/', name, file, st, m, from, to, tag;
    if (h.host !== me) return no(res, 421, 'This is http://' + me + '/ and nothing else.');
    if (h.origin !== undefined && h.origin !== 'http://' + me) return no(res, 403, 'Not for other sites.');
    if (site !== undefined && site !== 'none' && site !== 'same-origin' && !(ours && h['sec-fetch-dest'] === 'iframe')) return no(res, 403, 'Not for other sites.');
    if (req.method !== 'GET' && req.method !== 'HEAD') return no(res, 405, 'Only reading.');
    if (ours) return send(res, 200, { 'Content-Type': TYPES.html, 'Cross-Origin-Resource-Policy': 'cross-origin' }, req.method === 'HEAD' ? undefined : shell); // the one page another origin puts into a frame
    try { name = decodeURIComponent(req.url.replace(/[?#].*$/, '')); } catch (e) { return no(res, 400, 'A damaged address.'); }
    if (/[\0\\:]/.test(name) || name[0] !== '/') return no(res, 400, 'A damaged address.');
    if (name.slice(-1) === '/') name += name === '/' ? first : 'index.html';
    try { file = fs.realpathSync(path.join(root, name)); st = fs.statSync(file); } catch (e) { return no(res, 404, 'There is no such file.'); }
    if (file.indexOf(root + path.sep) !== 0 || !st.isFile()) return no(res, 404, 'There is no such file.');
    tag = '"' + st.size.toString(36) + '-' + Math.floor(st.mtimeMs).toString(36) + '"';
    var head = { 'Content-Type': TYPES[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream', 'Cross-Origin-Resource-Policy': 'same-origin', 'Accept-Ranges': 'bytes', ETag: tag };
    if (h['if-none-match'] === tag) return send(res, 304, head);
    from = 0; to = st.size - 1; m = /^bytes=(\d*)-(\d*)$/.exec(h.range || '');
    if (m && (m[1] || m[2]) && (h['if-range'] === undefined || h['if-range'] === tag)) {
      if (m[1]) { from = +m[1]; if (m[2]) to = Math.min(to, +m[2]); } else from = Math.max(0, st.size - +m[2]);
      if (from > to) return send(res, 416, { 'Content-Range': 'bytes */' + st.size });
      head['Content-Range'] = 'bytes ' + from + '-' + to + '/' + st.size;
    } else m = null;
    head['Content-Length'] = to - from + 1;
    res.writeHead(m ? 206 : 200, Object.assign({ 'Cache-Control': 'no-cache' }, COMMON, head));
    if (req.method === 'HEAD' || st.size === 0) return res.end();
    var s = fs.createReadStream(file, { start: from, end: to });
    s.on('error', function () { res.destroy(); }); res.on('close', function () { s.destroy(); });
    s.pipe(res);
  });
  server.on('clientError', function (e, s) { s.destroy(); });
  server.headersTimeout = 10000; server.requestTimeout = 15000;
  server.listen(opts.port || 0, '127.0.0.1', function () {
    me = '127.0.0.1:' + server.address().port;
    shell = Buffer.from(around('/' + first.split('/').map(encodeURIComponent).join('/'), opts.page));
    done({ url: 'http://' + me + '/~lantern/', port: server.address().port, close: function (then) { server.close(then); server.closeAllConnections(); } });
  });
  return server;
}
module.exports = { start: start, wrong: wrong };
