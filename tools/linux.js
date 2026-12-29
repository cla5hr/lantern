#!/usr/bin/env node
'use strict';
// Linux for Burrow (apps/burrow, spec/linux.md). It is not part of this project; most people get it with their browser, Burrow tells how.
//   node tools/linux.js --fetch              gets it from its official place into vendor/linux/ and checks it
//   node tools/linux.js [--image FILE] COMMAND...     starts it here, without a browser, and runs a command; FILE: the zip file or the kernel
var fs = require('fs'), path = require('path'), crypto = require('crypto'), ROOT = path.join(__dirname, '..');
var NAME = 'linux-6.1.14-rv32nommu-cnl-1.zip', FROM = 'https://raw.githubusercontent.com/cnlohr/mini-rv32ima-images/master/images/' + NAME;
var SIZE = 1507463, SUM = 'add651195348b538c309becb39c5f8ef4f9d15ec275a2954b02016fc38091393', KERNEL_SIZE = 3476752, KERNEL_SUM = '5f596134705d5aa8e7c8c406695a560d08faaff4a86bc715659e53cbebba6c7e';
function is(b, size, sum) { return b.length === size && crypto.createHash('sha256').update(b).digest('hex') === sum; }
function known(b) { return is(b, SIZE, SUM) || is(b, KERNEL_SIZE, KERNEL_SUM); }
// The file, if it is here: the one that is named (or in LANTERN_LINUX), else what --fetch got. null: none
function find(file) { return [file || process.env.LANTERN_LINUX, path.join(ROOT, 'vendor/linux', NAME)].filter(function (f) { return f && fs.existsSync(f); })[0] || null; }
async function get(dir, from) {
  var file = path.join(dir, NAME), parts = [], n = 0;
  if (fs.existsSync(file) && known(fs.readFileSync(file))) { console.log(file + ' is there already'); return file; }
  console.log('getting ' + from);
  var r = await fetch(from, { headers: { 'user-agent': 'linux-fetcher' }, signal: AbortSignal.timeout(300000) });
  if (r.status !== 200) throw new Error('HTTP ' + r.status + ' for ' + from);
  for await (var c of r.body) { n += c.length; if (n > SIZE) throw new Error('larger than expected: ' + from); parts.push(c); }
  parts = Buffer.concat(parts); if (!is(parts, SIZE, SUM)) throw new Error('that is not the file that was expected: ' + from);
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, parts);
  return file;
}
// Runs a command in a folder of its own → its number
function run(file, command) {
  var home = fs.mkdtempSync(path.join(ROOT, 'build/linux-')), at = path.join(home, 'home/Burrow');
  try {
    fs.mkdirSync(at, { recursive: true }); fs.copyFileSync(file, path.join(at, 'linux'));
    return require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'tlw.js'), 'run', '--root', home, path.join(ROOT, 'apps/burrow/main.tlw'), '-c', command], { stdio: 'inherit' }).status;
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
}
async function main(args) {
  if (args.length === 1 && args[0] === '--fetch') {
    var got = await get(path.join(ROOT, 'vendor/linux'), FROM);
    console.log(got + ': ' + (fs.statSync(got).size / 1048576).toFixed(1) + ' MB, checked\nStart Burrow in Lantern and drop the file onto its window.'); return;
  }
  var file = null; if (args[0] === '--image' && args.length > 1) { file = args[1]; args = args.slice(2); if (!fs.existsSync(file)) throw new Error('there is no ' + file); }
  if (!args.length || args[0][0] === '-') { console.log('usage: node tools/linux.js --fetch\n       node tools/linux.js [--image FILE] COMMAND...\nLinux comes from ' + FROM); process.exitCode = 2; return; }
  file = find(file); if (!file) throw new Error('there is no Linux here yet: node tools/linux.js --fetch');
  process.exitCode = run(file, args.join(' '));
}
module.exports = { find: find, known: known, get: get };
if (require.main === module) main(process.argv.slice(2)).catch(function (e) { console.error(e.message); process.exitCode = 1; });
