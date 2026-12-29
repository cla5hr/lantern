'use strict';
// Burrow's window on the whole machine, with a kernel of our own (tests/linux/tiny.js): the page that explains, files that are no kernel, the question before
// a kernel nobody knows, keys and the clipboard, sleeping and waking, switching off. If Linux is here (tools/linux.js finds it), then the same with Linux.
var B = require('../../tools/build.js'), H = require('../../host/headless.js').Headless, L = require('../../tools/linux.js'), fs = require('fs'), T = require('./tiny.js'), n = 0, bad = 0;
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
B.build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exit(1); }
  var W = 1100, HI = 760, h;
  function start() { h = new H(img, { log: null, width: W, height: HI }); h.wait(2500); h.key('Escape'); h.wait(200); }
  function open(name) { h.click(60, HI - 22); h.wait(300); h.type(name); h.wait(200); h.key('Enter'); h.wait(900); }
  function give(name, data) { h.m.give(Buffer.from(name), data, 500, 400); h.wait(900); }
  // all that is on the glass: a drag from its first to its last place, copied. The window is 80 x 25 in the middle of the screen.
  function text() { h.clip = ''; h.drag(229, 95, 868, 612); h.wait(100); h.key('c', 2); h.wait(200); return String(h.clip).replace(/ +$/gm, ''); }
  function fine() { ok(!h.halted && !h.output.filter(function (l) { return /crash|HALT|panic/i.test(l); }).length, h.output.join('\n')); }
  start(); open('linux');      // the start menu finds it by what it is
  h.click(780, 386); h.wait(200); ok(/^https:\/\/raw\.githubusercontent\.com\/.*\.zip$/.test(h.clip), 'the address is on the clipboard: ' + h.clip);
  var before = h.pixel(260, 520); give('letter.txt', Buffer.alloc(100000, 'no kernel ')); give('nothing', Buffer.alloc(0)); h.type('x'); h.wait(100); ok(!h.halted, 'files that are no kernel'); void before;
  give('Image', T.tiny()); h.key('Escape'); h.wait(300); h.clip = 'as it was'; h.drag(229, 95, 868, 612); h.key('c', 2); h.wait(200); ok(h.clip === 'as it was', 'not started without a yes');
  give('Image', T.tiny()); h.key('Enter'); h.wait(800); var s = text(); ok(/^Tiny says hello\n~ #/.test(s), 'it starts: ' + JSON.stringify(s));
  h.type('abc'); h.wait(200); ok(/~ # abc\n/.test(s = text()), 'keys come back: ' + JSON.stringify(s));
  h.type('XT'); h.wait(200); ok(/abc!!!!!!\.\n/.test(s = text()), 'what is forbidden, and its clock: ' + JSON.stringify(s));
  h.m.setClip(Buffer.from('one\ntwo')); h.key('v', 2); h.wait(300); ok(/\.one\n~ # two\n/.test(s = text()), 'pastes: ' + JSON.stringify(s));
  h.key('F4', 4); h.wait(500); h.key('Escape'); h.wait(300); h.type('d'); h.wait(200); ok(/two\n*d|twod/.test(s = text()), 'goes on after the question: ' + JSON.stringify(s));
  h.key('F4', 4); h.wait(500); h.key('Enter'); h.wait(2500); h.clip = ''; open('burrow'); h.wait(700); h.type('e'); h.wait(200); ok(/twode\n/.test(s = text()) && /^Tiny/.test(s), 'slept and woke: ' + JSON.stringify(s));
  h.type('R'); h.wait(500); ok((text().match(/Tiny says hello/g) || []).length === 2, 'starts anew by itself'); h.type('Q'); h.wait(300); h.type('zzz'); h.wait(100); ok(!/zzz/.test(text()), 'off is off'); h.key('Enter'); h.wait(600); ok(/^Tiny says hello\n~ #\n/.test(s = text()), 'and on again: ' + JSON.stringify(s));
  h.key('ArrowUp', 8); h.wait(700); h.type('q'); h.wait(100); h.key('ArrowDown', 8); h.wait(700); h.key('F4', 4); h.wait(500); h.key('Escape'); h.wait(200); fine();
  open('terminal'); h.type('linux ls; echo "said $?"\n'); h.wait(1500); fine();
  var file = L.find(), more = 'Linux itself is not here';
  if (file) {
    start(); open('burrow'); h.m.give(Buffer.from('linux.zip'), fs.readFileSync(file), 500, 400); h.wait(250); for (var j = 0; j < 12; j++) { h.type('echo early' + j + '\n'); h.wait(20); } h.wait(5000); s = text(); for (j = 0; j < 12; j++) if (s.indexOf('early' + j + '\nearly' + j + '\n') < 0) break; ok(j === 12, 'typed before it was ready, nothing lost: ' + j + JSON.stringify(s)); h.type('clear; exit\n'); h.wait(2500); ok(/buildroot login: root/.test(s = text()) && /~ #\n*$/.test(s), 'Linux starts: ' + JSON.stringify(s));
    h.type('clear; uname -a; echo $((6 * 7)); stty size; pwd; (echo inside)\n'); h.wait(1500); ok(/Linux buildroot 6\.1\.14 .*riscv32 GNU\/Linux\n42\n25 80\n\/root\ninside\n~ #/.test(s = text()), 'a shell: ' + JSON.stringify(s));
    give('some words.txt', Buffer.from('words from outside\n')); h.type('clear; cat some*; rev=$(date +%Y); [ $rev -gt 2023 ] && echo today\n'); h.wait(1500); ok(/words from outside\ntoday\n/.test(s = text()), 'a file goes in: ' + JSON.stringify(s));
    h.type('clear; sleep 1000\n'); h.wait(500); h.key('c', 2); h.wait(300); h.type('echo after $?\n'); h.wait(400); ok(/after 130/.test(s = text()), 'Ctrl+C: ' + JSON.stringify(s));
    h.type('echo one >a; echo "secon'); h.key('ArrowLeft'); h.key('ArrowRight'); h.type('d" >b; vi a\n'); h.wait(700); h.type('dd:r b\n'); h.wait(300); h.type(':wq\n'); h.wait(500); h.type('clear; cat a | wc; cat a\n'); h.wait(700); ok(/2 +1 +8\n\nsecond\n/.test(s = text()), 'vi: ' + JSON.stringify(s));
    h.key('F4', 4); h.wait(500); h.key('Enter'); h.wait(3500); open('burrow'); h.wait(1200); h.type('clear; cat b; seq 20000 | md5sum\n'); for (var i = 0; i < 20; i++) { h.wait(500); if (/  -\n/.test(text())) break; } ok(/^second\ne071f707df7bbeee2a6a1eb48011ddd0  -\n/.test(s = text()), 'slept with its files: ' + JSON.stringify(s)); fine();
    more = 'with Linux';
  }
  console.log('burrow: ' + (n - bad) + ' of ' + n + ' checks passed, ' + more); process.exitCode = bad ? 1 : 0;
});
