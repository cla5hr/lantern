'use strict';
// Tally, the table: writing cells, pointing at them for a sum, copying, rows and columns, undo, files.
var t = require('./apps_host.js')('tally'), CTRL = 2, SHIFT = 1, ALT = 4, F = '/home/Documents/t.csv';
t.start({ programs: { 'apps/tally.lx': 'apps/tally.tlw' } });
t.h.key('Escape'); t.wait(300);
function cell(c, r) { return [46 + c * 84 + 40, 91 + (r - 1) * 23 + 12]; }          // A = 0, rows from 1
function put(s) { t.type(s); t.key('Enter'); }
function save() { t.key('s', CTRL); t.wait(300); return t.file(F); }
function at(c, r) { var p = cell(c, r); t.click(p[0], p[1]); }
t.launch('tally'); t.shot('empty');
put('pears'); put('3'); put('4.50'); put('=a2+a3'); t.key('s', CTRL); t.wait(500); t.key('a', CTRL); t.type('t.csv'); t.key('Enter'); t.wait(500);
t.check('typed and saved', t.file(F), 'pears\n3\n4.50\n=a2+a3\n');
// Tab, an arrow leaves the cell, F2 and double click change it
at(1, 1); t.type('x'); t.key('Tab'); t.type('y'); t.key('ArrowDown'); t.type('7'); t.key('Enter'); at(1, 1); t.key('F2'); t.type('z'); t.key('Enter'); var p = cell(2, 1); t.double(p[0], p[1]); t.key('Home'); t.type('a'); t.key('Enter');
t.check('Tab, arrows, F2, double click', save(), 'pears,xz,ay\n3,,7\n4.50\n=a2+a3\n');
// pointing: a click and a pull put names into the sum
at(3, 1); t.type('='); at(0, 2); t.type('*'); at(2, 2); t.key('Enter'); t.type('=sum('); var a = cell(0, 2), b = cell(0, 3); t.h.down(t.x + a[0], t.y + a[1]); t.wait(40); t.h.move(t.x + b[0], t.y + b[1], 1); t.wait(40); t.shot('pointing'); t.h.up(t.x + b[0], t.y + b[1]); t.wait(40); t.key('Enter');
t.check('pointing', save(), 'pears,xz,ay,=A2*C2\n3,,7,=sum(A2:A3)\n4.50\n=a2+a3\n');
// copying: names move along; undo and redo
at(3, 1); t.key('c', CTRL); at(3, 3); t.key('v', CTRL); t.check('the clipboard has the result', t.h.clip, '21');
t.check('a copied sum', save(), 'pears,xz,ay,=A2*C2\n3,,7,=sum(A2:A3)\n4.50,,,=A4*C4\n=a2+a3\n');
t.key('z', CTRL); t.check('taken back', save(), 'pears,xz,ay,=A2*C2\n3,,7,=sum(A2:A3)\n4.50\n=a2+a3\n'); t.key('y', CTRL); t.key('z', CTRL);
at(3, 1); t.key('c', CTRL); at(3, 4); t.key('v', CTRL | SHIFT); t.check('only the result', save(), 'pears,xz,ay,=A2*C2\n3,,7,=sum(A2:A3)\n4.50\n=a2+a3,,,21\n'); t.key('z', CTRL);
// text from elsewhere, and a series
at(5, 1); t.h.clip = 'a\tb\n1\t2'; t.h.m.setClip && t.h.m.setClip(t.h.clip);
at(5, 1); t.type('2'); t.key('Enter'); t.type('4'); t.key('Enter'); at(5, 1); for (var i = 0; i < 5; i++) t.key('ArrowDown', SHIFT); t.key('d', CTRL); t.shot('filled');
t.check('a series goes on', save().split('\n').map(function (l) { return l.split(',')[5]; }).join(), '2,4,6,8,10,12,');
// Alt+=: the sum of the numbers above
at(5, 7); t.key('=', ALT); t.check('the sum above', save().split('\n')[6], ',,,,,=SUM(F1:F6)');
// rows and columns: formulas follow
at(0, 2); t.click(p[0] - 168, p[1] + 23, 2); t.wait(300); t.shot('context'); t.key('Escape');
function menu(k, n) { t.click([20, 62, 108, 162][k], 14); t.wait(200); for (var i = 0; i < n; i++) t.key('ArrowDown'); t.key('Enter'); t.wait(300); }
at(0, 2); menu(2, 3); t.shot('row'); t.check('a row put in', save(), 'pears,xz,ay,=A3*C3,,2\n\n3,,7,=sum(A3:A4),,4\n4.50,,,,,6\n=a3+a4,,,,,8\n,,,,,10\n,,,,,12\n,,,,,=SUM(F1:F7)\n'.replace('=a3+a4', '=A3+A4').replace('\n\n', '\n\n'));
menu(2, 5); t.check('and taken out', save(), 'pears,xz,ay,=A2*C2,,2\n3,,7,=sum(A2:A3),,4\n4.50,,,,,6\n=A2+A3,,,,,8\n,,,,,10\n,,,,,12\n,,,,,=SUM(F1:F6)\n');
at(1, 1); menu(2, 6); t.check('a column taken out', save().split('\n')[0], 'pears,ay,=A2*B2,,2');
for (i = 0; i < 40; i++) t.key('z', CTRL); t.check('back to the beginning', save(), ''); t.key('y', CTRL); t.check('and forward', save(), 'pears\n'); for (i = 0; i < 40; i++) t.key('y', CTRL);
t.check('all of it', save().split('\n')[0], 'pears,ay,=A2*B2,,2');
t.key('F4', ALT); t.wait(300);
// the example, opened from its file
t.launch('Night garden'); t.wait(400); t.shot('garden'); t.key('ArrowDown', CTRL); t.shot('garden-2');
menu(3, 6); t.shot('functions'); t.key('Enter'); t.wait(200);
t.key('n', ALT); t.wait(400); put('who,'); put('9'); put('b'); put('10'); put('a'); put('-1'); at(0, 3); menu(2, 7); F = '/home/Documents/u.csv'; t.key('s', CTRL); t.wait(500); t.key('a', CTRL); t.type('u.csv'); t.key('Enter'); t.wait(500);
t.check('sorted, numbers first', t.file(F), '"who,"\n-1\n9\n10\na\nb\n'); menu(2, 8); t.check('and down', save(), '"who,"\nb\na\n10\n9\n-1\n');
t.type('q'); t.key('Enter'); t.h.click(t.x + 780, t.y - 14); t.wait(400); t.shot('leave'); t.key('Escape'); t.check('closing asks first', save(), /q/);
t.done();
