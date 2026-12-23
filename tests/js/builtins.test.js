'use strict';
// The standard library of the JavaScript engine, compared with Node:
//   - check lists (tests/js/lib/*.txt), dates in two time zones; everything again with the collector running all the
//     time and freed memory wiped, again with all memory accesses checked, and every twentieth check with both
//   - names, attributes, lengths and prototypes of all standard objects (shape.js)
//   - random numbers, big integers, texts, sorting, JSON, dates, regular expressions and classes with strings (random.js)
// node tests/js/builtins.test.js [LIST…]   only some lists; -v shows all differences
const fs = require('fs'), path = require('path');
process.env.TZ = 'UTC';
const E = require('./lib/engines.js'), LIB = path.join(__dirname, 'lib');
const args = process.argv.slice(2), all = args.includes('-v'), only = args.filter(a => a !== '-v');
const LISTS = ['object', 'array', 'string', 'number', 'json', 'date', 'regexp', 'collections', 'iterator', 'typed', 'promise', 'proxy', 'global'].filter(n => !only.length || only.includes(n));
const KINDS = ['number', 'bigint', 'string', 'sort', 'json', 'date', 'regexp', 'strings'];
// Left out on purpose: explicit resource management
const LEFT_OUT = /^(Symbol\.(asyncDispose|dispose) |Iterator\.prototype\.Symbol\(Symbol\.dispose\)|Error\.prepareStackTrace\b)/;
// Newer than the Node this runs with (ES2026): checked by the public tests and tests/js/lib/command.txt
const NEWER = /getOrInsert|sumPrecise|fromBase64|fromHex|setFromBase64|setFromHex|toBase64|toHex|Iterator\.concat/;
let bad = 0, shown = 0;
function report(text) { bad++; if (all || shown++ < 12) console.log(text); }
function broken(what, r) { if (r.error) report('BROKEN ' + what + ': ' + r.error); }

const MODES = [['', {}], [' with constant collection', { collect: true }], [' with memory checks', { check: true }]];
async function lists(names, zone) {              // → number of checks
  process.env.TZ = zone;
  const checks = names.map(n => E.parse(path.join(LIB, n + '.txt'))), scripts = checks.map(E.script), want = [];
  for (const s of scripts) want.push(await E.node(s));
  const known = new Set(), n = checks.reduce((a, c) => a + c.length, 0);
  const see = (name, r, i, list, wanted) => E.compare(list, wanted, r.out[i]).forEach(b => {
    if (!known.has(b.at)) report(b.at + '  ' + b.text.slice(0, 200) + '\n   node ' + String(b.node).slice(0, 300) + '\n   flit' + name + ' ' + String(b.flit).slice(0, 300));
    known.add(b.at);
  });
  for (const [name, opts] of MODES) { const r = E.flit(scripts, opts); broken('lists' + name, r); names.forEach((_, i) => see(name, r, i, checks[i], want[i])); }
  const some = [].concat(...checks).filter((_, i) => i % 20 === 3), s = E.script(some), r = E.flit([s], { collect: true, check: true });
  broken('lists with both', r);
  see(' with constant collection and memory checks', r, 0, some, await E.node(s));
  return n;
}
async function shape() {
  const s = fs.readFileSync(path.join(LIB, 'shape.js'), 'utf8'), r = E.flit([s]), got = new Set(r.out[0]), want = (await E.node(s)).filter(l => !LEFT_OUT.test(l)), w = new Set(want);
  broken('shape.js', r);
  want.forEach(l => { if (!got.has(l) && !NEWER.test(l)) report('shape: only in Node: ' + l); });
  got.forEach(l => { if (!w.has(l) && !NEWER.test(l)) report('shape: only in Flit: ' + l); });
  return want.length;
}
async function random(runs) {                    // runs: [seed, cases of each kind, options]
  const src = fs.readFileSync(path.join(LIB, 'random.js'), 'utf8');
  let n = 0;
  for (const [seed, count, opts] of runs) {
    const s = 'var SEED = ' + seed + ', COUNT = ' + count + ', KINDS = ' + JSON.stringify(KINDS) + ';\n' + src;
    const want = await E.node(s), r = E.flit([s], opts), got = r.out[0];
    broken('random cases', r);
    n += want.length;
    want.forEach((w, i) => { if (w !== got[i]) report('random, seed ' + seed + ': ' + w.split('\t')[0].slice(0, 300) + '\n   node ' + w.split('\t')[1].slice(0, 400) + '\n   flit ' + String(got[i]).split('\t').pop().slice(0, 400)); });
  }
  return n;
}
(async () => {
  const t = Date.now();
  const a = await lists(LISTS, 'UTC'), b = !only.length || only.includes('date') ? await lists(['date'], 'Etc/GMT-3') : 0;
  process.env.TZ = 'UTC';
  let line = a + ' checks in ' + LISTS.length + ' lists, ' + b + ' again in another time zone, all also under constant collection and with memory checks';
  if (!only.length) {
    line += '; ' + await shape() + ' properties and objects of the globals';
    line += '; ' + await random([[222, 1500, {}], [90001, 50, { collect: true }], [77, 40, { check: true }]]) + ' random cases';
  }
  if (shown > 12 && !all) console.log('… and ' + (shown - 12) + ' more (-v shows all)');
  console.log('builtins: ' + line + ': ' + (bad ? bad + ' DIFFER from Node' : 'all as in Node') + ', ' + ((Date.now() - t) / 1000).toFixed(1) + ' s');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('builtins: BROKEN ' + e.stack); process.exit(1); });
