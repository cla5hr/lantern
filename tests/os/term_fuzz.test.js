'use strict';
// Nonsense for the shell (random scripts) and the terminal (random text and codes, resizing in between).
// Nothing may crash.     node tests/os/term_fuzz.test.js [seed] [scripts] [--check]
var fs = require('fs'), host = require('./kernel_host.js'), arg = process.argv.slice(2), num = arg.filter(function (a) { return a[0] !== '-'; }), check = arg.indexOf('--check') >= 0;
var seed = +num[0] || 1, many = +num[1] || 400, bad = 0;
function rnd(n) { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 8) % n; }
function pick(a) { return a[rnd(a.length)]; }
var progs = {}; fs.readdirSync(__dirname + '/../../bin').forEach(function (f) { if (/\.tlw$/.test(f) && f !== 'flit.tlw') progs['bin/' + f.replace('.tlw', '.lx')] = 'bin/' + f; });
var words = ['echo', 'cat', 'true', 'false', 'if', 'then', 'else', 'elif', 'fi', 'while', 'do', 'done', 'for', 'in', 'until', '{', '}', '(', ')', '!', '|', '||', '&', '&&', ';', '\x01', '>', '>>', '<', '2>', '>&1', '2>&1', '"', "'", '\\', '$', '$x', '${x}', '${x:-', '${#x}', '$(', '$((', '))', '`', '*', '?', '[', ']', '[a-', '~', '#', 'x=1', 'y=$x', 'f()', 'f', 'a', 'b', '-n', '-l', '1', '3', '+', '/', '%', '==', 'read', 'set', 'shift', 'cd', 'exit', 'return', 'break', 'continue', '.', 'wait', 'alias', 'unset', 'test', '-eq', 'ls', 'grep', 'sort', 'wc', 'head', 'uniq', 'cut', 'tr', 'rev', 'tee', 'seq', 'find', 'tree', 'hex', 'calc', 'say', 'cal', 'touch', 'mkdir', 'rm', 'cp', 'mv', 'über', '\xff'];
var good = ['for i in 1 2 3; do echo $i | cat; done', 'x=$(echo a | tr a b); if [ "$x" = b ]; then echo "$x"; fi', 'f() { echo "$1" > a; cat < a; }; f "q r"', 'i=0; while [ $i -lt 5 ]; do i=$((i + 1)); done; echo $i', '{ echo b; echo a; } | sort | head -n 1 && true || false', 'echo a > b; cp b a; ls -l *; grep -n a b | wc'];
var lines = [];
for (var i = 0; i < many; i++) {
  var s = '';
  if (i % 3) { for (var k = rnd(12) + 1; k > 0; k--) s += pick(words) + (rnd(4) ? ' ' : ''); }                       // loose words
  else { s = pick(good); for (k = rnd(4); k > 0; k--) { var at = rnd(s.length + 1); s = s.slice(0, at) + (rnd(2) ? pick(words) : '') + s.slice(at + rnd(4)); } }     // a good one, damaged
  lines.push(s.replace(/\n/g, ' '));
}
progs['apps/desktop.lx'] = 'tests/os/term_fuzz.tlw';
var h = host.machine(progs, { files: { 'share/scripts': Buffer.from(lines.join('\n'), 'latin1') }, check: check });
for (var t = 0; t < 4000 && !h.power && !h.halted; t++) h.wait(100);
var crash = h.output.filter(function (l) { return /^(crash|CRASH|MEMORY|MACHINE)/.test(l); }), done = h.output.filter(function (l) { return /^@done/.test(l); })[0];
if (!done || crash.length) { bad++; console.log(h.output.filter(function (l) { return !/^(ok|Hearth)/.test(l); }).slice(0, 30).join('\n')); }

// The terminal.
progs = { 'apps/desktop.lx': 'tests/os/term_ui.tlw', 'apps/terminal.lx': 'apps/terminal.tlw', 'bin/sh.lx': 'bin/sh.tlw', 'bin/cat.lx': 'bin/cat.tlw' };
var files = {}, codes = 'mHABCDGJKsuhlX', rounds = 12;
for (i = 0; i < rounds; i++) {
  var b = [];
  while (b.length < 6000) {
    var kind = rnd(10);
    if (kind < 4) b.push('\x1b[' + (rnd(6) ? '' : '?') + (rnd(4) ? pick([0, 1, 2, 3, 5, 7, 25, 31, 38, 48, 90, 104, 999, 99999999999]) : '') + (rnd(3) ? '' : ';' + rnd(300) + ';' + rnd(300)) + codes[rnd(codes.length)]);
    else if (kind < 5) b.push(pick(['\n', '\r', '\t', '\b', '\x1b', '\x1b]7;/tmp;0\x07', '\x1b]8;440;50\x07', '\x1b]9', '\x1b[?1h', '\x1b[?1l', '\x07']));
    else if (kind < 6) b.push(String.fromCharCode(rnd(256)));
    else if (kind < 7) b.push(Buffer.from(pick(['▀▄█░▒▓▖▞▟', '─│┌┐└┘├┤┼═║', '⠁⣿⡇', 'äöü→✓€', '漢字', '\u{1F41B}'])).toString('latin1'));
    else b.push('abc def ghi '.repeat(rnd(20)));
  }
  files['share/n' + i] = Buffer.from(b.join('') + '\x1b[?1l\x1b[0m\n', 'latin1');
}
h = host.machine(progs, { files: files, check: check }); h.wait(check ? 3000 : 1200);
for (i = 0; i < rounds; i++) {
  h.type('cat /sys/share/n' + i + '\n'); h.wait(30 + rnd(300));
  for (k = 0; k < 6; k++) {
    var what = rnd(7);
    if (what === 0) h.key('=', 2); else if (what === 1) h.key('-', 2); else if (what === 2) h.drag(130 + rnd(600), 120 + rnd(400), 130 + rnd(600), 120 + rnd(400)); else if (what === 3) h.m.send(6, 300, 300, rnd(2000) - 1000);
    else if (what === 4) h.key(pick(['ArrowUp', 'ArrowLeft', 'Tab', 'Home', 'Delete', 'Backspace', 'PageUp', 'Escape']), rnd(3)); else if (what === 5) h.key('l', 2); else h.key('c', 2);
    h.wait(20);
  }
  h.key('Escape'); h.key('c', 2); h.key('c', 2); h.wait(150);
}
h.key('0', 2); h.type('\n'); h.wait(check ? 4000 : 200); h.key('l', 2); h.type('echo still here\n'); h.wait(check ? 4000 : 900); h.drag(116 + 9, 108 + 18, 116 + 730, 108 + 510); h.clip = null; h.key('c', 2); h.wait(check ? 1000 : 100);
crash = h.output.filter(function (l) { return !/^(@|Hearth)/.test(l); });
if (crash.length || h.halted || !/still here\nstill here|^still here$/m.test(h.clip || '')) { bad++; console.log('terminal: ' + JSON.stringify(h.clip) + '\n' + crash.slice(0, 30).join('\n')); if (process.env.SHOT) h.shot(process.env.SHOT); }
console.log('shell and terminal nonsense: ' + (done || 'not finished').replace(/^@done (\d+) (\d+) (\d+)/, '$1 scripts, $2 ended for taking long, $3 crashes') + '; ' + rounds + ' pages of noise, ' + (bad ? 'TROUBLE' : 'nothing broke'));
process.exitCode = bad ? 1 : 0;
