'use strict';
// The built-in internet for programs run without the operating system (tools/tlw.js run):
// pages come straight from web/. Node only.
var fs = require('fs'), path = require('path'), net = require('./net.js');
function files(root) {
  var guest = '/almanac.example/tutorial.html', kept = path.join(root, '../share/tallow/tutorial.html'); // kept once, shown twice, as tools/build.js does it
  function at(p) { return p === guest && !fs.existsSync(path.join(root, p)) ? kept : path.join(root, p.replace(/\\/g, '')); }
  function walk(d, pre, out) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { out.push(pre + '/' + e.name); if (e.isDirectory()) walk(path.join(d, e.name), pre + '/' + e.name, out); }); return out; }
  return {
    list: function () { var l = fs.existsSync(root) ? walk(root, '', []) : []; if (l.indexOf(guest) < 0 && l.indexOf('/almanac.example') >= 0 && fs.existsSync(kept)) l.push(guest); return l.sort(); },
    isDir: function (p) { try { return p.indexOf('..') < 0 && fs.statSync(at(p)).isDirectory(); } catch (e) { return false; } },
    read: function (p) { try { return p.indexOf('..') < 0 && fs.statSync(at(p)).isFile() ? new Uint8Array(fs.readFileSync(at(p))) : null; } catch (e) { return null; } }
  };
}
// Same streams as host/net.js, but recv follows the system call: a negative number is an error.
function create(cfg) {
  cfg = Object.assign({ files: files(path.join(__dirname, '../web')) }, cfg);
  var n = net.create(cfg);
  return {
    net: n,
    open: function (host, port, flags) {
      var c = n.open(host, port, flags, function () { });
      return {
        status: function () { return c.status(); },
        send: function (b) { return c.status() === 2 ? c.send(b) : c.status() === 1 ? -11 : -10; },
        recv: function (max) { var b = c.recv(max), s = c.status(); return b.length || max <= 0 ? b : s === 1 || s === 2 ? -11 : s === 4 || s === 0 ? -10 : b; },
        close: function () { c.close(); }
      };
    }
  };
}
module.exports = { create: create, files: files };
