'use strict';
// A program goes into a link and comes out of it at a friend's: made with the Editor, with Files and with the command line,
// then opened, read, compiled and started in the machine of a visit.    [--check] [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), t = require('./apps_host.js')('share'), K = require('./kernel_host.js'), L = require('../../host/link.js'), ALT = 4, CTRL = 2, ROOT = path.join(__dirname, '../..');
var P = { 'apps/terminal.lx': 'apps/terminal.tlw', 'apps/visit.lx': 'apps/visit.tlw', 'bin/sh.lx': 'bin/sh.tlw', 'bin/share.lx': 'bin/share.tlw', 'bin/cp.lx': 'bin/cp.tlw', 'bin/tlw.lx': 'bin/tlw.tlw', 'bin/cc.lx': 'bin/cc.tlw' }, more = {}, asked = [];
function walk(d, pre) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else more[pre + e.name] = fs.readFileSync(path.join(d, e.name)); }); }
walk(path.join(ROOT, 'lib'), 'share/tallow/lib/'); walk(path.join(ROOT, 'share/c'), 'share/c/');
var WINDOW = '// Grüße\nimport "lib/ui.tlw";\nfn main(args: []str) -> i32 {\n    let ui = ui_open("Hello from afar", 320, 160, 0);\n    while ui.next() { ui.clear(); ui.label(24, 28, "It works."); ui.done(); }\n    return 0;\n}\n';
var TEXT = 'import "lib/std.tlw";\nfn main(args: []str) -> i32 { print("words from afar\\n"); return 0; }\n', WRONG = 'import "lib/std.tlw";\nfn main(args: []str) -> i32 { return nothing; }\n';
function drop(name, data) { t.h.m.give(Buffer.from(name), new Uint8Array(Buffer.from(data)), 1000, 690); t.wait(400); }
function link() { var c = t.h.clip || '', p = L.parse(c.slice(c.indexOf('#'))); return p && Object.assign(p, { url: c }); }
function shut() { t.key('F4', ALT); t.wait(300); }

// ---- making links ----
t.start({ programs: P, files: more }); t.key('Escape');
drop('hello.tlw', WINDOW); t.launch('hello.tlw');
t.find(); t.key('f', ALT); t.wait(200); t.shot('menu'); t.click(90, 210); t.wait(500); t.shot('editor'); var a = link();
t.check('Editor: the link holds the file', [a.state, a.name, Buffer.from(a.data).toString(), a.url.indexOf(L.HOME + '#p=1')], [1, 'hello.tlw', WINDOW, 0]);
t.key('Enter'); t.wait(200);
t.h.clip = ''; t.key('Home', CTRL); t.type('// new\n'); t.key('f', ALT); t.wait(200); t.click(90, 210); t.wait(500); t.check('Editor: saves first', [String(link().data.length), t.file('/home/Downloads/hello.tlw')], [String(Buffer.byteLength(WINDOW) + 7), '// new\n' + WINDOW]);
t.key('Escape'); shut();
t.launch('terminal'); t.type('cd /home/Downloads\n'); t.type('share hello.tlw > said.txt\n'); t.wait(500);
t.check('share: on the clipboard, says how long', [link().name, t.file('/home/Downloads/said.txt').split('\n')[0]], ['hello.tlw', 'The link is on the clipboard: ' + t.h.clip.length + ' letters.']);
t.type('share -p hello.tlw > said.txt\n'); t.wait(300); t.check('share -p: prints it', t.file('/home/Downloads/said.txt').trim(), t.h.clip);
t.type('share nothing.txt 2> said.txt; echo $? >> said.txt\n'); t.wait(300); t.check('share: a file that isn\'t there', t.file('/home/Downloads/said.txt'), /nothing\.txt.*\n1\n$/);
t.type('cp /sys/bin/sh.lx x.lx; share x.lx 2> said.txt\n'); t.wait(400); t.check('share: not a finished program', t.file('/home/Downloads/said.txt'), /share its text/); shut();
t.launch('files'); t.wait(300); t.h.clip = ''; t.key('Backspace'); t.wait(200); t.shot('files');
var files = t.files().files; t.check('nothing was left behind', Object.keys(files).filter(function (f) { return /Downloads/.test(f); }).sort(), ['/home/Downloads/hello.tlw', '/home/Downloads/said.txt', '/home/Downloads/x.lx']); shut();
t.launch('Downloads'); t.wait(400); t.find(); t.click(200, 87, 2); t.wait(300); t.shot('context'); t.click(260, 365); t.wait(500); t.shot('files-share');
t.check('Files: the link holds the file', [link() && link().name, link() && link().data.length], ['hello.tlw', Buffer.byteLength(WINDOW) + 7]); t.key('Enter');

// ---- what comes out ----
function visit(name, text, w, h) {
  asked = []; t.user = new K.Store(32768); t.x = t.y = 0;
  t.start({ programs: P, files: more, width: w || 1280, height: h || 720, link: { base: L.HOME, file: text === null ? { state: name, name: '', data: new Uint8Array(0) } : { state: 1, name: name, data: new Uint8Array(Buffer.from(text)) }, ask: function (n) { asked.push(n); } } }); t.wait(500);
  t.check(name + ': there is a window', t.find(), true);
}
function press(n) { t.click(40 + 118 * n + (n ? 10 : 20), t.low ? 200 : 342); }
function windows(re) { return t.h.output.filter(function (l) { return re.test(l); }).length; }
visit('hello.tlw', WINDOW); t.shot('visit');
t.check('nothing has been started', windows(/hello\.lx/), 0); t.key('Enter'); t.wait(1800);
t.shot('started'); t.check('Enter starts it', windows(/^start \d+ \/tmp\/hello\.lx/), 1);
visit('words.tlw', TEXT); press(0); t.wait(2500); t.shot('terminal'); t.check('a program without a window runs in the terminal', windows(/^start \d+ \/tmp\/words\.lx/), 1);
visit('wrong.tlw', WRONG); press(0); t.wait(1500); t.shot('wrong'); t.check('one that does not compile is not started', windows(/wrong\.lx/), 0); press(2); t.check('Keep only asks', asked, [1]);
press(1); t.wait(900); t.shot('read'); t.type('// mine\n'); t.key('s', CTRL); t.wait(300); t.check('it can be read, and changed for the time of the visit', t.file('/home/Desktop/wrong.tlw'), '// mine\n' + WRONG);
var C = '#include <lantern.h>\nint main(void) { struct event e; win_open(300, 120, "From C", WIN_CENTRED); while (win_event(&e, -1)) if (e.kind == EV_CLOSE) return 0; }\n';
visit('window.c', C); press(0); t.wait(4000); t.shot('c'); t.check('a window written in C', windows(/^start \d+ \/tmp\/window\.lx/), 1); visit('words.c', '#include <stdio.h>\nint main(void) { puts("words"); }\n'); press(0); t.wait(4000); t.shot('c-terminal'); t.check('words from C run in the terminal', windows(/^start \d+ \/tmp\/words\.lx/), 1);
visit(2, null); t.shot('cut'); visit(3, null); visit(4, null); visit(5, null); t.shot('large');
visit('notes.txt', 'just text\n', 480, 320); t.shot('small');
t.done();
