'use strict';
// Every small control of Writer with the mouse alone: the bar, the find bar, the line below, the colours, the dialogs Page and Styles.    [--shots DIR]
var fs = require('fs'), os = require('os'), path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var img = C.compile('apps/writer/main.tlw'), good = 0, all = 0, dir = process.argv.indexOf('--shots') > 0 ? process.argv[process.argv.indexOf('--shots') + 1] : '';
var root = fs.mkdtempSync(path.join(os.tmpdir(), 'writer-')); ['home', 'home/Documents', 'home/Pictures', 'tmp'].forEach(function (d) { fs.mkdirSync(path.join(root, d)); });
var F = { frames: 1 }, FILE = path.join(root, 'home/Documents/t.leaf'), TEXT = 'p text\n: one two one\np text\n: three\n';
function crc(b) { var c = -1, i, k; for (i = 0; i < b.length; i++) { c ^= b[i]; for (k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ('0000000' + ((c ^ -1) >>> 0).toString(16)).slice(-8); }
var ONE = Buffer.from('page a4 edges=7200,6800,7200,6800 numbers=below not-first\nlook text face=serif size=1150 align=left line=145 after=700\nlook head1 face=plain size=1800 bold align=left line=125 before=1500 after=500\n' + TEXT);
var LEAF = Buffer.concat([Buffer.from('LEAF 1\ntext ' + ONE.length + ' ' + crc(ONE) + '\n'), ONE]);
// places: what is pressed, one after the other; then it is saved, and the file has to say it
function check(name, places, want, not) {
  fs.writeFileSync(FILE, LEAF); var ev = [F, F]; places.forEach(function (p) { if (typeof p === 'string') ev.push({ text: p }); else if (Array.isArray(p)) ev.push({ move: p }, F, { click: p }, F); else ev.push(p, F); }); if (dir) ev.push({ shot: path.join(dir, 'mouse-' + name.replace(/\W+/g, '-') + '.png') });
  ev.push({ key: 's', mods: 2 }, F); var r = U.run(img, { args: ['/home/Documents/t.leaf'], root: root, events: ev, stack: 256 << 10, frames: 1 }), got = fs.readFileSync(FILE).toString(), ok = !r.error && want.test(got) && !(not && not.test(got));
  all++; if (ok) good++; else console.log('FAIL ' + name + ': ' + (r.error || got.split('\n').slice(2).join(' / ').slice(0, 700)));
}
var ALL = { key: 'a', mods: 2 }, FORMAT = [180, 13], PAGE = [200, 400], STYLES = [200, 374], OK1 = [579, 458], OK2 = [588, 498];
// the bar
[['bold', 280, /bold\n/], ['italic', 312, / italic\n/], ['underlined', 344, / under\n/], ['middle', 480, /p text align=middle/], ['right', 512, /p text align=right/], ['even', 544, /p text align=full/], ['dots', 588, /list=dots/], ['numbers', 620, /list=numbers/], ['boxes', 645, /list=box/]].forEach(function (b) { check(b[0], [ALL, [b[1], 48]], new RegExp(b[2].source)); });
check('left again', [ALL, [480, 48], [447, 48]], /p text\n: one/, /align=middle/);
check('back', [ALL, [588, 48], [22, 48]], /p text\n: one/, /list=/); check('back and again', [ALL, [588, 48], [22, 48], [54, 48]], /list=dots/);
check('size', [ALL, [230, 48], [230, 48 + 18 + 26 * 2 + 13]], /hand 1 size=/); check('ink', [ALL, [376, 48], [376, 110]], /hand 1 ink=/); check('marker', [ALL, [408, 48], [430, 110]], /hand 1 mark=/);
check('typeface, under the three dots', [ALL, [837, 48], [700, 83], [256, 108]], /hand 1 face=plain/); check('table', [[709, 48], [709, 110]], /table 1 widths=/);
// find and replace
check('next', [{ key: 'f', mods: 2 }, 'one', { key: 'Enter' }, [320, 88], { key: 'Escape' }, 'X'], /: one two X|: X two one/); check('its X', [{ key: 'f', mods: 2 }, 'three', [842, 88], 'Y'], /Y/);
// Page
check('Letter, sideways', [FORMAT, PAGE, [379, 144], [574, 144], OK1], /page letter wide/); check('margins', [FORMAT, PAGE, [573, 206], OK1], /page a4/, /edges=7200,6800,7200,6800/);
check('head', [FORMAT, PAGE, [430, 268], 'My book', OK1], /\nhead My book\n/); check('foot', [FORMAT, PAGE, [430, 328], 'End', OK1], /\nfoot End\n/); check('numbers', [FORMAT, PAGE, [346, 366], OK1], /numbers=none/);
check('on the first page, too', [FORMAT, PAGE, [246, 409], OK1], /page a4/, /not-first/); check('Page, Cancel', [FORMAT, PAGE, [379, 144], [480, 458], 'Z'], /page a4/);
// Styles
check('face', [FORMAT, STYLES, [294, 232], OK2], /look text face=plain/); check('in the middle', [FORMAT, STYLES, [378, 270], OK2], /look text .*align=middle/); check('bold for all', [FORMAT, STYLES, [235, 309], OK2], /look text .* bold/); check('italic for all', [FORMAT, STYLES, [315, 309], OK2], /look text .* italic/);
check('smaller', [FORMAT, STYLES, [335, 350], OK2], /look text face=serif size=1[01]\d\d /, /look text face=serif size=1150/); check('larger', [FORMAT, STYLES, [407, 350], [407, 350], OK2], /look text face=serif size=1[23]\d\d /); check('lines', [FORMAT, STYLES, [617, 350], OK2], /look text .* line=15/);
check('above', [FORMAT, STYLES, [407, 385], OK2], /look text .* before=/); check('below', [FORMAT, STYLES, [545, 385], OK2], /look text .* after=[1-6]/); check('left', [FORMAT, STYLES, [407, 421], OK2], /look text .* left=/); check('first line', [FORMAT, STYLES, [617, 421], OK2], /look text .* first=/);
check('another kind', [FORMAT, STYLES, [430, 118], [290, 231], [235, 309], OK2], /look head1 face=plain size=1800 align/); check('Styles, Cancel', [FORMAT, STYLES, [407, 350], [495, 498], 'Z'], /look text face=serif size=1150/);
fs.rmSync(root, { recursive: true, force: true });
console.log('Writer with the mouse alone: ' + good + ' of ' + all + ' checks passed'); process.exitCode = good === all ? 0 : 1;
