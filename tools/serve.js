'use strict';
// Development only: serves build/ on 127.0.0.1. `node tools/serve.js [port]`
var http = require('http'), fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '..', 'build'), TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'text/javascript' };
var port = +process.argv[2] || 8931;
http.createServer(function (q, r) {
  var p = path.join(DIR, path.normalize(decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/lantern.html')));
  if (p.indexOf(DIR) !== 0 || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); r.end('not found'); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(r);
}).listen(port, '127.0.0.1', function () { console.log('http://127.0.0.1:' + port + '/'); });
