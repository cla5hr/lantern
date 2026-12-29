'use strict';
// Saving in the browser (host/shell.js): only the first of several tabs may save, and what is stored is always
// one complete state of the disk, whatever fails. With stand-ins for the browser's locks, channels and database.
var shell = require('../../host/shell.js'), Store = require('../../host/machine.js').Store, good = 0, bad = 0;
function check(what, ok) { if (ok) good++; else { bad++; console.log('FAIL ' + what); } }
function later(f) { setTimeout(f, 0); }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
// Waits until it is so, two seconds at the most: on a busy computer a fixed short time is sometimes too short.
async function until(f) { for (var end = Date.now() + 2000; !f() && Date.now() < end;) await wait(2); }

// ---- stand-ins ----
function Locks() { this.held = {}; }
Locks.prototype.tab = function () { // navigator.locks of one tab, with close()
  var all = this, mine = [];
  return {
    request: function (name, o, f) { return new Promise(function (yes, no) { later(function () { if (all.held[name]) { f(null); yes(); return; } all.held[name] = true; mine.push(name); Promise.resolve(f({ name: name })).then(yes, no); }); }); },
    close: function () { mine.forEach(function (n) { delete all.held[n]; }); }
  };
};
var refusing = { request: function () { return Promise.reject(new Error('SecurityError')); } }, throwing = { request: function () { throw new Error('SecurityError'); } };
var ears = [];
function Channel(name) { this.name = name; this.onmessage = null; ears.push(this); }
Channel.prototype.postMessage = function (d) { var me = this; ears.slice().forEach(function (c) { if (c !== me && c.name === me.name) later(function () { if (ears.indexOf(c) >= 0 && c.onmessage) c.onmessage({ data: d }); }); }); };
Channel.prototype.close = function () { ears = ears.filter(function (c) { return c !== this; }, this); };
function Database() { this.kept = {}; this.fail = 0; this.closed = false; this.commits = 0; }
Database.prototype.open = function () {
  var self = this, rq = {};
  later(function () {
    rq.result = {
      createObjectStore: function () { },
      transaction: function (n, mode) {
        if (self.closed) throw new Error('InvalidStateError');
        var tx = {}, puts = {}, given = false;
        if (mode === 'readwrite') later(function () {
          if (given) return;
          if (self.fail > 0) { self.fail--; if (tx.onerror) tx.onerror({}); if (tx.onabort) tx.onabort({}); return; }
          for (var k in puts) self.kept[k] = puts[k];
          self.commits++; tx.oncomplete({});
        });
        tx.abort = function () { given = true; if (tx.onabort) tx.onabort({}); };
        tx.objectStore = function () {
          return {
            put: function (v, k) { puts[k] = v.slice(); },
            openCursor: function () { var c = {}, keys = Object.keys(self.kept), i = 0; function step() { later(function () { c.result = i < keys.length ? { key: +keys[i], value: self.kept[keys[i]].slice(), continue: function () { i++; step(); } } : null; c.onsuccess(); }); } step(); return c; }
          };
        };
        return tx;
      }
    };
    rq.onsuccess();
  });
  return rq;
};
function world(locks, channel, db) {
  Object.defineProperty(global, 'navigator', { value: locks ? { locks: locks } : {}, configurable: true, writable: true });
  global.BroadcastChannel = channel; global.window = { indexedDB: db };
}
function claim(locks, channel) { world(locks, channel, null); return new Promise(function (r) { var n = 0; shell.claim('disk', function (first) { n++; if (n > 1) check('answered once', false); r(first); }); }); }
function open(db) { world(null, undefined, db); return new Promise(function (r) { shell.openStore('disk', 4096, r); }); }

// ---- a disk whose states can be told apart: every commit writes its number into some chunks and into chunk 0 ----
function Model(store) { this.store = store; this.now = {}; this.states = [JSON.stringify({})]; }
Model.prototype.write = function (n, chunks) {
  var b = new Uint8Array(512), self = this; b[0] = n & 255; b[1] = n >> 8;
  chunks.forEach(function (c) { self.store.io(true, c * 128, b, 0, 1); self.now[c] = n; });
  this.states.push(JSON.stringify(this.now)); this.store.flush();
};
function stateOf(db) { var o = {}; Object.keys(db.kept).map(Number).sort(function (a, b) { return a - b; }).forEach(function (c) { o[c] = db.kept[c][0] | db.kept[c][1] << 8; }); return JSON.stringify(o); }

(async function () {
  // who may save
  var L = new Locks(), t1 = L.tab(), t2 = L.tab(), t3 = L.tab();
  check('the first tab saves', await claim(t1, undefined) === true);
  check('the second does not', await claim(t2, undefined) === false);
  t1.close(); check('after the first is gone the next one saves', await claim(t3, undefined) === true);
  L = new Locks(); t1 = L.tab(); await claim(t1, undefined); setTimeout(function () { t1.close(); }, 250);
  check('a page that is being reloaded gets its disk back', await claim(L.tab(), undefined) === true);
  for (var what of [['no locks', null], ['locks refused', refusing], ['locks that throw', throwing]]) {
    ears = [];
    check(what[0] + ': first', await claim(what[1], Channel) === true);
    check(what[0] + ': second', await claim(what[1], Channel) === false);
    check(what[0] + ': third', await claim(what[1], Channel) === false);
    ears = [];
    check(what[0] + ': after all are closed', await claim(what[1], Channel) === true);
    ears = [];
    var both = await Promise.all([claim(what[1], Channel), claim(what[1], Channel), claim(what[1], Channel)]);
    check(what[0] + ': three at the same moment give one', both.filter(Boolean).length === 1);
    check(what[0] + ', no channels: just go on', await claim(what[1], undefined) === true);
  }
  // what is stored
  var db = new Database(), s = await open(db), m = new Model(s), troubles = [];
  check('ready to save', s.persistent === true);
  s.onTrouble = function () { troubles.push(s.persistent); };
  m.write(1, [0, 1, 2]); m.write(2, [0, 3]); m.write(3, [0, 1]); await until(function () { return stateOf(db) === JSON.stringify(m.now); });
  check('all commits are stored', stateOf(db) === JSON.stringify(m.now));
  db.fail = 1; m.write(4, [0, 5]); await until(function () { return troubles.length; });
  check('a failed commit changes nothing', stateOf(db) === m.states[3] && troubles.join() === 'false');
  m.write(5, [0, 6]); await until(function () { return troubles.length > 1; });
  check('it goes along with the next one', stateOf(db) === JSON.stringify(m.now) && troubles.join() === 'false,true' && s.persistent);
  var again = await open(db), b = new Uint8Array(512); again.io(false, 5 * 128, b, 0, 1);
  check('read back after a reload', b[0] === 4);
  db.closed = true; m.write(6, [0, 7]); await until(function () { return !s.persistent; });
  check('a database that is gone is noticed', !s.persistent); db.closed = false; m.write(7, [0]); await until(function () { return s.persistent; });
  check('and used again when it is back', s.persistent && stateOf(db) === JSON.stringify(m.now));
  // at random: whatever fails and however the commits overlap, the stored disk is one that existed
  for (var seed = 1; seed <= 60; seed++) {
    var x = seed * 7919, rnd = function (n) { x = Math.imul(x, 1103515245) + 12345 | 0; return (x >>> 8) % n; };
    db = new Database(); s = await open(db); m = new Model(s); s.onTrouble = function () { };
    var seen = true;
    for (var n = 1; n <= 40; n++) {
      if (rnd(5) === 0) db.fail = 1 + rnd(3);
      if (rnd(12) === 0) db.closed = !db.closed;
      var list = [0]; for (var k = rnd(4); k > 0; k--) list.push(1 + rnd(9));
      m.write(n, list);
      if (rnd(3) === 0) await wait(0);
      if (m.states.indexOf(stateOf(db)) < 0) seen = false;
    }
    db.fail = 0; db.closed = false; m.write(41, [0]);
    for (k = 0; k < 40 && stateOf(db) !== JSON.stringify(m.now); k++) await wait(2);
    check('random run ' + seed + ': always a state that existed', seen);
    check('random run ' + seed + ': all stored in the end', stateOf(db) === JSON.stringify(m.now));
  }
  // a failure with no commit after it is made good as well
  db = new Database(); s = await open(db); m = new Model(s); db.fail = 1; m.write(1, [0, 4]); await wait(3200);
  check('tried again after a while', s.persistent && stateOf(db) === JSON.stringify(m.now));
  // a browser without a database
  world(null, undefined, { open: function () { throw new Error('no'); } });
  check('no database: goes on without saving', (await new Promise(function (r) { shell.openStore('disk', 4096, r); })).persistent === false);
  console.log('saving in the browser: ' + good + ' checks passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})();
