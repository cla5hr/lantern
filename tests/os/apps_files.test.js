'use strict';
// Files on the real desktop: keys, new folder, rename, copy, cut, paste, dragging, delete, opening
// with the right program.    [--check] [-v] [--shots DIR]
var fs = require('fs'), t = require('./apps_host.js')('files');
function names(p) { var f = t.files(); return Object.keys(f.files).concat(Object.keys(f.dirs)).filter(function (n) { return n.slice(0, n.lastIndexOf('/')) === p && n !== p; }).map(function (n) { return n.slice(p.length + 1); }).sort(); }
t.start(); t.key('Escape');
var docs = fs.readdirSync('share/home/Documents').sort(), readme = fs.readFileSync('share/home/Documents/Read me.txt', 'utf8');
t.check('files are put in place at the first start', names('/home/Documents'), docs);
t.check('with their contents', t.file('/home/Documents/Read me.txt'), readme);
t.check('and the folders', names('/home').filter(function (n) { return n[0] !== '.'; }), ['Desktop', 'Documents', 'Music', 'Pictures']);

t.launch('files'); t.type('Doc'); t.key('Enter'); t.wait(300); t.shot('documents');
t.key('N', 3); t.wait(300); t.check('a new folder', names('/home/Documents').indexOf('New folder') >= 0, true);
t.key('F2'); t.key('a', 2); t.type('Lamps'); t.key('Enter'); t.wait(300); t.check('gets another name', names('/home/Documents'), docs.concat('Lamps').sort());
t.key('F2'); t.key('a', 2); t.type('Keys.txt'); t.key('Enter'); t.wait(300); t.shot('taken'); t.key('Enter'); t.wait(200);
t.check('a name that is taken is refused', [names('/home/Documents'), t.file('/home/Documents/Keys.txt').length > 100], [docs.concat('Lamps').sort(), true]);
t.wait(1000); t.type('moths'); t.key('c', 2); t.shot('chosen'); t.key('Home'); t.key('Enter'); t.wait(300); t.key('v', 2); t.wait(400); t.shot('pasted');
var inner = 'Lamps', at = '/home/Documents/' + inner;
t.check('a copy arrives in the folder', [names(at), names('/home/Documents').indexOf('Moths.tlw') >= 0], [['Moths.tlw'], true]);
t.key('v', 2); t.wait(300); t.key('Escape'); t.wait(200); t.check('the question about an old one can be left', names(at), ['Moths.tlw']);
t.key('x', 2); t.key('Backspace'); t.wait(300); t.key('Backspace'); t.wait(300); t.key('v', 2); t.wait(400);
t.check('cut and paste moves it', [names(at), names('/home').indexOf('Moths.tlw') >= 0], [[], true]);
t.check('unchanged', t.file('/home/Moths.tlw'), fs.readFileSync('share/home/Documents/Moths.tlw', 'utf8'));
function basket() { var f = t.files(), out = {}; Object.keys(f.files).concat(Object.keys(f.dirs)).forEach(function (n) { var m = /^\/home\/\.basket\/[^/]+\/(.+)$/.exec(n); if (m) out[m[1]] = f.files[n] ? f.files[n].length : -1; }); return out; }
t.key('Delete'); t.wait(300); t.shot('delete'); t.check('delete puts it into the wastebasket', [names('/home').indexOf('Moths.tlw'), basket()['Moths.tlw']], [-1, fs.statSync('share/home/Documents/Moths.tlw').size]);
t.key('z', 2); t.wait(300); t.check('Ctrl+Z brings it back', [t.file('/home/Moths.tlw'), Object.keys(basket())], [fs.readFileSync('share/home/Documents/Moths.tlw', 'utf8'), []]);
t.wait(1000); t.type('moths'); t.key('F2'); t.key('a', 2); t.type('Owls.tlw'); t.key('Enter'); t.wait(300); t.key('z', 2); t.wait(300); t.check('and the old name', [names('/home').indexOf('Owls.tlw'), names('/home').indexOf('Moths.tlw') >= 0], [-1, true]);
t.wait(1000); t.type('moths'); t.key('Delete', 1); t.wait(300); t.shot('for-good'); t.key('Escape'); t.wait(200); t.check('Shift+Delete asks first', names('/home').indexOf('Moths.tlw') >= 0, true);
t.key('Delete', 1); t.wait(200); t.key('Enter'); t.wait(300); t.check('and then it is gone for good', [names('/home').indexOf('Moths.tlw'), Object.keys(basket())], [-1, []]);

// a folder with things in it: copy it, then delete the first one
t.wait(1000); t.type('doc'); t.key('c', 2); t.key('v', 2); t.wait(600);
var twin = names('/home').filter(function (n) { return /^Documents./.test(n); })[0]; t.shot('twin');
t.check('a folder is copied with all that is in it', twin ? names('/home/' + twin) : null, names('/home/Documents'));
t.key('Delete'); t.wait(500); t.check('it lies in the wastebasket with all that is in it', Object.keys(basket()).sort(), [twin].concat(names('/home/Documents').map(function (n) { return twin + '/' + n; })).sort());
t.check('and is gone from its place', [names('/home').indexOf(twin), names('/home/' + twin)], [-1, []]);

// the mouse: list rows are 28 high and start at y 74; places are on the left
t.wait(1000); t.type('doc'); t.key('Enter'); t.wait(300);
var rows = names('/home/Documents').sort(function (a, b) { var d = [a === inner ? 0 : 1, b === inner ? 0 : 1]; return d[0] - d[1] || (a.toLowerCase() < b.toLowerCase() ? -1 : 1); }), y = 74 + 14;
function row(n) { return y + rows.indexOf(n) * 28; }
t.stroke([[220, row('Keys.txt')], [230, row('Keys.txt') - 12], [240, y + 4], [242, y]]); t.wait(400); t.shot('dragged');
t.check('dragging onto a folder moves it there', [names(at), names('/home/Documents').indexOf('Keys.txt')], [['Keys.txt'], -1]);
t.double(220, y); t.wait(300); t.stroke([[220, y], [160, y + 20], [90, 100], [80, 94]]); t.wait(400);
t.check('dragging onto a place too', [names(at), names('/home/Documents').indexOf('Keys.txt') >= 0], [[], true]);
// several at once: a frame around the three lower rows, copied with the menu into Lamps
t.key('Backspace'); t.wait(300); t.stroke([[500, 330], [480, 200], [300, 74 + 28 * 2 + 10], [200, 74 + 28 * 2 + 6]]); t.shot('frame'); t.click(230, 74 + 28 * 3 + 14, 2); t.wait(300); t.shot('context'); t.type('c'); t.type('c'); t.key('Enter'); t.wait(300);
t.double(220, y); t.wait(400); t.key('v', 2); t.wait(700); t.shot('several'); t.check('three files chosen with a frame are copied by the menu', names(at), rows.slice(2));
t.key('a', 2); t.key('Delete'); t.wait(500); t.check('all of them deleted again', [names(at), names('/home/Documents').length], [[], rows.length]);
t.click(720 - 104 + 20 + 15, 22); t.wait(300); t.check('new folder with the button', names(at), ['New folder']); t.key('ArrowLeft', 4); t.wait(300); t.key('ArrowRight', 4); t.wait(300); t.key('a', 2); t.key('Delete'); t.wait(300); t.check('back and forward come to the same folder', names(at), []);
// to the disk in memory and back: two different file systems
t.key('Backspace'); t.wait(300); t.wait(1000); t.type('keys'); t.key('x', 2); t.click(80, 60 + 32 * 5); t.wait(400); t.key('v', 2); t.wait(500); t.shot('tmp');
t.check('moved to the temporary folder', names('/home/Documents').indexOf('Keys.txt'), -1);
t.key('x', 2); t.click(80, 60 + 32); t.wait(400); t.key('v', 2); t.wait(500); t.check('and back, unharmed', t.file('/home/Documents/Keys.txt'), fs.readFileSync('share/home/Documents/Keys.txt', 'utf8'));
t.click(80, 60 + 32 + 32); t.wait(300); t.click(704 + 16, 22); t.wait(400); t.shot('pictures');
t.check('the picture view is remembered', t.setting('files.view'), 'icons');
t.click(80, 60 + 32); t.wait(300); t.wait(1000); t.type('read'); t.key('Enter'); t.wait(900); t.find(); t.shot('opened');
t.key('End', 2); t.type('Hm.'); t.key('s', 2); t.wait(400); t.check('a text opens in the editor', t.file('/home/Documents/Read me.txt'), readme + 'Hm.');
t.key('F4', 4); t.wait(300);

// the computer around us: dropping files on the window, giving them back, archives
function drop(name, data, x, y) { t.h.m.give(Buffer.from(name), data === null ? null : new Uint8Array(Buffer.from(data)), x === undefined ? t.x + 500 : x, y === undefined ? t.y + 300 : y); t.wait(200); }
var big = Buffer.alloc(300000, 'moth lamp '), out = [];
t.h.m.o.onFile = function (n, parts) { out.push([n, Buffer.concat(parts)]); };
t.launch('files'); t.type('doc'); t.key('Enter'); t.wait(300);
drop('visitor.txt', 'from outside\n'); t.check('a dropped file arrives in the folder', t.file('/home/Documents/visitor.txt'), 'from outside\n');
drop('visitor.txt', 'another'); t.check('and never replaces one', [t.file('/home/Documents/visitor.txt'), t.file('/home/Documents/visitor 2.txt')], ['from outside\n', 'another']);
t.h.m.coming = 2; drop('trip/', ''); t.h.m.coming = 1; drop('trip/a/big.txt', big); t.h.m.coming = 0; drop('trip/../../etc/b.txt', 'b');
t.check('a folder with all that is in it, and nothing outside of it', [t.file('/home/Documents/trip/a/big.txt') === big.toString(), t.file('/home/Documents/trip/etc/b.txt')], [true, 'b']);
drop('x'.repeat(90) + '.txt', 'long'); t.check('a very long name is cut', names('/home/Documents').filter(function (n) { return /^x{51}\.txt$/.test(n); }).length, 1);
drop('locked', null); t.shot('dropped'); t.click(740 - 68 + 15, 22);
t.wait(1000); t.type('trip'); var r2 = names('/home/Documents').filter(function (n) { return t.files().dirs['/home/Documents/' + n]; });
t.click(230, 74 + 14 + 28 * r2.indexOf('trip'), 2); t.type('p'); t.shot('pack'); t.key('ArrowDown'); t.key('Enter'); t.wait(600);
t.check('a folder is given away as a zip file', out.length === 1 ? [out[0][0], out[0][1].slice(0, 2).toString()] : out.length, ['trip.zip', 'PK']);
t.click(230, 74 + 14 + 28 * r2.indexOf('trip'), 2); t.type('p'); t.key('Enter'); t.wait(600); t.check('or packed beside it', (t.files().files['/home/Documents/trip.zip'] || '').length, out[0][1].length);
t.key('Enter'); t.wait(700); t.shot('unpacked'); t.check('and unpacked again', [t.file('/home/Documents/trip 2/a/big.txt') === big.toString(), t.file('/home/Documents/trip 2/etc/b.txt')], [true, 'b']);
drop('lost.txt', 'on the wall', 1000, 20); t.check('dropped on the wall it goes to Downloads', t.file('/home/Downloads/lost.txt'), 'on the wall');
t.key('F4', 4); t.wait(300);

// the wastebasket itself: the last place on the left, newest first
t.launch('files'); t.click(80, 60 + 32 * 7); t.wait(400); t.shot('basket'); var before = Object.keys(basket()).filter(function (n) { return n.indexOf('/') < 0; });
t.check('all that was thrown away is there', before.length >= 5, true);
t.click(300, 74 + 36 + 14); t.wait(300); t.shot('basket-chosen'); t.key('Enter'); t.wait(300); t.shot('basket-back'); t.key('Enter'); t.wait(500);
t.check('one thing goes back to where it was', Object.keys(basket()).filter(function (n) { return n.indexOf('/') < 0; }).length, before.length - 1);
t.key('F4', 4); t.wait(300);

t.start(); t.wait(300); t.check('the next start leaves changed files alone', t.file('/home/Documents/Read me.txt'), readme + 'Hm.');
t.check('and does not bring back deleted ones', names('/home').indexOf('Moths.tlw'), -1);
t.done();
