'use strict';
// Fetches the public test suites at fixed versions: node tools/fetch-suites.js test262|html5lib|wpt|c|all
// They are used only for testing and never go into the Lantern page. Each goes into its own new folder
// under vendor/, as plain data: nothing in them is run by this program, links are skipped, and paths
// that would leave the folder stop the fetch. What was fetched is recorded in tests/suites/versions.json.
var fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
var ROOT = path.join(__dirname, '..'), VENDOR = path.join(ROOT, 'vendor'), RECORD = path.join(ROOT, 'tests/suites/versions.json');
var MB = 1 << 20;
var SUITES = {
  test262: { repo: 'tc39/test262', commit: '3bdf15a6e251c469fea90cc613486b84272785a7', dir: 'test262', max: 200 * MB },
  c: { repo: 'c-testsuite/c-testsuite', commit: '5c7275656d751de0e68b2d340a95b5681858ed07', dir: 'c-testsuite', max: 20 * MB },
  html5lib: { repo: 'html5lib/html5lib-tests', commit: 'c5495c539ca8a79c3c5107f5f14010bcff9a35d5', dir: 'html5lib-tests', max: 10 * MB },
  wpt: { repo: 'web-platform-tests/wpt', commit: 'dd602e516016b921138b6e2f21b95d5a5cf3f9c5', dir: 'wpt', max: 20 * MB, only: [
    ['html/syntax/parsing/resources', /\.dat$/], ['css/css-flexbox', /\.html$/], ['css/css-syntax', /\.html$/], ['css/selectors', /\.html$/],
    ['css/css-cascade', /\.html$/], ['css/css-values', /\.html$/], ['css/css-sizing', /\.html$/], ['css/CSS2', /\.html$/]] }
};

// The place for one file, or an error if its name is not a plain relative path.
function placeFor(dest, name) {
  var parts = name.split('/');
  if (!name || /[\\:*?"<>|\x00-\x1f]/.test(name) || parts.some(function (p) { return p === '' || p === '.' || p === '..' || /[. ]$/.test(p) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(p); })) return null;
  var full = path.resolve(dest, parts.join(path.sep));
  if (full.slice(0, dest.length + 1) !== dest + path.sep) return null;
  return full;
}

function text(b, at, len) { var s = b.toString('utf8', at, at + len), z = s.indexOf('\0'); return z < 0 ? s : s.slice(0, z); }

// Reads a tar archive: { commit, files: [{name, data}], skipped: [names] }.
function readTar(b) {
  var at = 0, long = null, out = { commit: null, files: [], skipped: [] };
  while (at + 512 <= b.length) {
    if (b[at] === 0) break;
    var sum = 256; for (var i = 0; i < 512; i++) if (i < 148 || i > 155) sum += b[at + i];
    if (parseInt(text(b, at + 148, 8), 8) !== sum) throw new Error('damaged archive at byte ' + at);
    var name = text(b, at, 100), size = parseInt(text(b, at + 124, 12), 8) || 0, kind = String.fromCharCode(b[at + 156]), pre = text(b, at + 345, 155);
    if (pre) name = pre + '/' + name;
    at += 512; if (at + size > b.length) throw new Error('archive ends early');
    var data = b.subarray(at, at + size); at += Math.ceil(size / 512) * 512;
    if (kind === 'g' || kind === 'x') {
      for (var p = 0; p < data.length;) { var sp = data.indexOf(32, p), n = parseInt(data.toString('latin1', p, sp), 10); if (!(n > 0)) throw new Error('damaged header'); var kv = data.toString('utf8', sp + 1, p + n - 1), eq = kv.indexOf('='); if (kind === 'x' && kv.slice(0, eq) === 'path') long = kv.slice(eq + 1); if (kind === 'g' && kv.slice(0, eq) === 'comment') out.commit = kv.slice(eq + 1); p += n; }
      continue;
    }
    if (long !== null) { name = long; long = null; }
    if (kind === '0' || kind === '\0') out.files.push({ name: name, data: data });
    else if (kind !== '5') out.skipped.push(name);
  }
  return out;
}

async function get(url, max) {
  for (var tries = 0; ; tries++) {
    try {
      var r = await fetch(url, { headers: { 'user-agent': 'test-suite-fetcher' }, signal: AbortSignal.timeout(300000) });
      if (r.status !== 200) throw Object.assign(new Error('HTTP ' + r.status + ' for ' + url), { final: r.status === 404 || r.status === 403 });
      var parts = [], n = 0;
      for await (var c of r.body) { n += c.length; if (n > max) throw Object.assign(new Error('larger than the ' + (max / MB) + ' MB expected: ' + url), { final: true }); parts.push(c); }
      return Buffer.concat(parts);
    } catch (e) { if (e.final || tries === 3) throw e; await new Promise(function (go) { setTimeout(go, 1000 << tries); }); }
  }
}

// Whole repository as one archive, without the outer folder GitHub adds.
async function whole(s) {
  var tar = readTar(zlib.gunzipSync(await get('https://codeload.github.com/' + s.repo + '/tar.gz/' + s.commit, s.max), { maxOutputLength: 4 * s.max }));
  if (!tar.commit || tar.commit.indexOf(s.commit) !== 0) throw new Error('the archive is not version ' + s.commit);
  tar.files.forEach(function (f) { f.name = f.name.slice(f.name.indexOf('/') + 1); });
  return tar;
}

// Chosen folders only, file by file, each checked against the checksum in the repository's listing.
async function chosen(s) {
  var api = 'https://api.github.com/repos/' + s.repo, commit = JSON.parse(await get(api + '/commits/' + s.commit, 20 * MB)), want = [], total = 0;
  if (commit.sha.indexOf(s.commit) !== 0) throw new Error('GitHub returned another version');
  for (var o of s.only) {
    var tree = JSON.parse(await get(api + '/git/trees/' + commit.sha + ':' + o[0] + '?recursive=1', 50 * MB));
    if (tree.truncated) throw new Error('listing cut short: ' + o[0]);
    tree.tree.forEach(function (t) { if (t.type === 'blob' && t.mode !== '120000' && o[1].test(t.path)) { want.push({ name: o[0] + '/' + t.path, sha: t.sha }); total += t.size; } });
  }
  if (total > s.max) throw new Error('the chosen files add up to more than expected');
  var next = 0, files = new Array(want.length);
  await Promise.all(Array.from({ length: 12 }, async function () {
    while (next < want.length) { var i = next++, w = want[i], data = await get('https://raw.githubusercontent.com/' + s.repo + '/' + commit.sha + '/' + w.name.split('/').map(encodeURIComponent).join('/'), 5 * MB);
      if (crypto.createHash('sha1').update('blob ' + data.length + '\0').update(data).digest('hex') !== w.sha) throw new Error('checksum differs: ' + w.name);
      files[i] = { name: w.name, data: data }; }
  }));
  return { commit: commit.sha, files: files, skipped: [] };
}

// Writes the files into a folder that must not exist yet, after checking every name.
function unpack(got, dest) {
  if (fs.existsSync(dest)) throw new Error('already there, left alone: ' + dest);
  var bytes = 0, bad = [], places = got.files.map(function (f) { bytes += f.data.length; var p = placeFor(dest, f.name); if (!p) bad.push(f.name); return p; });
  if (bad.length) throw new Error('unsafe file name, nothing written: ' + JSON.stringify(bad.slice(0, 5)));
  var part = dest + '.part', dirs = new Set(); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.mkdirSync(part);
  got.files.forEach(function (f, i) { var p = part + places[i].slice(dest.length), d = path.dirname(p); if (!dirs.has(d)) { fs.mkdirSync(d, { recursive: true }); dirs.add(d); } fs.writeFileSync(p, f.data, { flag: 'wx' }); });
  for (var tries = 0; ; tries++) {                         // Windows: a virus scanner may still be reading what was just written, and holds the folder for so long
    try { fs.renameSync(part, dest); break; } catch (e) { if (tries === 40 || !/^(EPERM|EACCES|EBUSY)$/.test(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); }
  }
  return { files: got.files.length, bytes: bytes };
}

async function main(which) {
  var names = which === 'all' ? Object.keys(SUITES) : [which];
  if (!which || names.some(function (n) { return !Object.prototype.hasOwnProperty.call(SUITES, n); })) { console.log('usage: node tools/fetch-suites.js ' + Object.keys(SUITES).join('|') + '|all'); process.exit(2); }
  for (var n of names) {
    var s = SUITES[n], got = await (s.only ? chosen(s) : whole(s)), r = unpack(got, path.join(VENDOR, s.dir)), rec = {};
    try { rec = JSON.parse(fs.readFileSync(RECORD, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    rec[n] = { repository: s.repo, commit: got.commit, files: r.files, bytes: r.bytes, skipped_links: got.skipped.length, folders: s.only ? s.only.map(function (o) { return o[0]; }) : 'all' };
    fs.writeFileSync(RECORD, JSON.stringify(rec, null, 2) + '\n');
    console.log(n + ': ' + r.files + ' files, ' + (r.bytes / MB).toFixed(1) + ' MB, version ' + got.commit);
  }
}
module.exports = { readTar: readTar, placeFor: placeFor, unpack: unpack };
if (require.main === module) main(process.argv[2]).catch(function (e) { console.error('not fetched: ' + e.message); process.exit(1); });
