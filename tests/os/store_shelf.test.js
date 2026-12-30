'use strict';
// Programs from packages on the real system, with the compiler on the machine: getting one, a newer one in its place, starting, removing with and without what it kept, a text that
// does not compile, a full disk, stopping, and the power failing after every single write to the disk: there is always one whole version, or none.   [-v]
var fs = require('fs'), path = require('path'), host = require('./kernel_host.js'), S = require('../../tools/store.js'), ROOT = path.join(__dirname, '../..'), verbose = process.argv.indexOf('-v') >= 0, good = 0, bad = 0;
function check(what, ok, more) { if (ok) good++; else bad++; if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok ? '' : ': ' + JSON.stringify(more).slice(0, 900))); }
var libs = {}; fs.readdirSync(path.join(ROOT, 'lib')).forEach(function (f) { if (/\.tlw$/.test(f)) libs['share/tallow/lib/' + f] = fs.readFileSync(path.join(ROOT, 'lib', f)); });
var P = { 'apps/desktop.lx': 'tests/os/store_shelf.tlw', 'bin/tlw.lx': 'bin/tlw.tlw' };
function about(v, id) { return 'id: ' + (id || 'ants') + '\nname: Ants\nversion: ' + v + '\ngroup: Worlds\nby: Somebody\nabout: A little world to watch\nneeds: 1.4\n\nAnts look for food and find the way home.\n'; }
function pack(v, main, more, id) { var f = [{ name: 'about.txt', data: Buffer.from(about(v, id)) }, { name: 'main.tlw', data: Buffer.from(main) }]; for (var k in more) f.push({ name: k, data: Buffer.from(more[k]) }); return S.zip(f); }
function main(v) { return 'import "lib/std.tlw";\nimport "rules/two.tlw";\nconst W = embed("words.txt");\nfn main(args: []str) -> i32 { println("ants ' + v + ' ", two(), " ", W); return 0; }\n'; }
var more = { 'words.txt': 'crumbs', 'rules/two.tlw': 'fn two() -> i32 { return 2; }\n' }, packs = {
  'share/one.pack': pack(1, main(1), more), 'share/two.pack': pack(2, main(2), more), 'share/wrong.pack': pack(3, 'import "lib/std.tlw";\nfn main(args: []str) -> i32 { return nothing; }\n'), 'share/bees.pack': pack(1, main(1), more, 'bees'), 'share/bad.pack': pack(1, main(1), more).subarray(0, 300),
  'share/py.pack': S.zip([{ name: 'about.txt', data: Buffer.from(about(1, 'snake')) }, { name: 'main.py', data: Buffer.from('print("hi")\n') }]), 'share/new.pack': pack(1, main(1), more).length && S.zip([{ name: 'about.txt', data: Buffer.from(about(1).replace('1.4', '77.0')) }, { name: 'main.tlw', data: Buffer.from('x') }]) };
function run(tasks, user, flush) {
  var u = user || new host.Store(16384), h, out; if (flush) u.onFlush = flush;
  h = host.machine(P, { files: Object.assign({}, libs, packs, { 'share/task.txt': tasks.join('\n') }), user: u, limit: 100000 }); h.until(function () { return h.power !== null || h.halted; }, 200000); u.onFlush = null;
  out = h.output.filter(function (l) { return !/^start |^exit |^hearth/i.test(l); }); if (h.halted) check('the machine goes on', false, out.slice(-20)); out.user = u; out.has = function (re) { return out.some(function (l) { return re.test(l); }); }; return out;
}
function copy(u) { var c = new host.Store(u.sectors); u.chunks.forEach(function (b, i) { if (b) c.chunks[i] = b.slice(); }); return c; }

var r = run(['get|/sys/share/one.pack|store', 'list', 'run|ants', 'put|/home/.kept/ants/a.txt|12345', 'put|/home/.games/ants.txt|best 3', 'list', 'get|/sys/share/two.pack|friend', 'list', 'run|ants', 'get|/sys/share/py.pack|store', 'list']), lists = r.filter(function (l) { return /^list/.test(l); });
var ic = run(['icon']); check('an icon stays in its place', ic.has(/^icon 576 0$/), ic.slice()); check('got', r.has(/^get 1 $/), r.slice()); check('it is on the list', lists[0] === 'list ants:1:store:64:tlw:0', lists); check('it runs', r.has(/ants 1 2 crumbs/), r.slice()); check('what it keeps is known', lists[1] === 'list ants:1:store:64:tlw:11', lists);
check('a newer one takes its place', lists[2] === 'list ants:2:friend:64:tlw:11' && r.has(/ants 2 2 crumbs/), lists); check('Python needs no compiler', lists[3] === 'list ants:2:friend:64:tlw:11 snake:1:store:64:py:0', lists);
var all = copy(r.user);
r = run(['remove|ants|', 'list', 'has|/home/.kept/ants/a.txt', 'get|/sys/share/one.pack|store', 'list', 'remove|ants|all', 'list', 'has|/home/.kept/ants', 'has|/home/.games/ants.txt', 'remove|../ants|all', 'remove|ants|all'], copy(all)); lists = r.filter(function (l) { return /^list/.test(l); });
check('removed, and what it kept stays', lists[0] === 'list snake:1:store:64:py:0' && r.has(/^has \/home\/\.kept\/ants\/a.txt true/) && lists[1] === 'list ants:1:store:64:tlw:11 snake:1:store:64:py:0', r.slice());
check('removed with everything', lists[2] === 'list snake:1:store:64:py:0' && r.has(/^has \/home\/\.kept\/ants false/) && r.has(/^has \/home\/\.games\/ants.txt false/) && r.has(/^remove -2/) && r[r.length - 2] === 'remove 0', r.slice());
r = run(['get|/sys/share/wrong.pack|store', 'list', 'has|/home/.programs/.new-ants', 'get|/sys/share/bad.pack|store', 'get|/sys/share/new.pack|store', 'get|/sys/share/one.pack|store|stop', 'has|/home/.programs/.new-ants', 'list'], copy(all));
check('what does not compile changes nothing, and the compiler says why', r.has(/^get -1 It does not compile.*nothing/) && r.filter(function (l) { return l === 'list ants:2:friend:64:tlw:11 snake:1:store:64:py:0'; }).length === 2 && r.filter(function (l) { return l === 'has /home/.programs/.new-ants false'; }).length === 2, r.slice());
check('damaged, too new, stopped', r.has(/^get no: It is damaged/) && r.has(/^get -1 It needs a newer/) && r.has(/^get -1 It was stopped/), r.slice());
r = run(['get|/sys/share/bees.pack|store', 'fill|60', 'get|/sys/share/two.pack|store', 'list', 'has|/home/.programs/.new-ants', 'remove|bees|', 'list']); check('a full disk: nothing half is left, and removing works', r.has(/^full/) && r.has(/^get -4 The disk is full/) && r.has(/^list bees:1/) && r.has(/new-ants false/) && r.has(/^list$/), r.slice());

// ---- the power fails: after every commit of a newer version, and of removing everything ----
function pulled(name, tasks, from, fine) {
  var shots = [], seen = {}, u = copy(from), n = 0, wrong = null, i, c, last = 0; run(tasks, u, function () { shots.push(copy(u)); });
  for (i = 0; i < shots.length; i++) { // the last ones all, of the others some: they only write files that nobody knows yet
    if (shots.length - i > 14 && i % 5) continue; r = run(['tidy', 'list', 'has|/home/.programs/.new-ants', 'has|/home/.programs/.old-ants'], shots[i]); n++; c = r.filter(function (l) { return /^list/.test(l); })[0]; seen[c] = true;
    if (!fine.test(c) || !r.has(/new-ants false/) || !r.has(/old-ants false/)) wrong = wrong || [i, shots.length, r.slice()]; last = c;
  }
  check(name + ': ' + n + ' of ' + shots.length + ' moments', !wrong && shots.length > 3 && Object.keys(seen).length === 2, [wrong, seen, shots.length]); return last;
}
var small = run(['get|/sys/share/one.pack|store', 'put|/home/.kept/ants/a.txt|1']).user;
check('in the end it is the new one', pulled('power off while a newer one is set up', ['get|/sys/share/two.pack|store'], small, /^list ants:[12]:store:64:tlw:1$/) === 'list ants:2:store:64:tlw:1');
check('in the end it is gone', pulled('power off while it is removed', ['remove|ants|all'], small, /^list( ants:1:store:64:tlw:[01])?$/) === 'list');
console.log('store_shelf: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exitCode = bad ? 1 : 0;
