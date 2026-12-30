'use strict';
// Switchback on a slow computer: keys count on the page of roads even while the country behind it is still being built. The machine's clock runs eight times as fast as it should.    [--shots DIR]
var fs = require('fs'), path = require('path'), K = require('./kernel_host.js'), files = {}, real = performance.now.bind(performance), from, i, at = process.argv.indexOf('--shots'), dir = at > 0 ? process.argv[at + 1] : null, bad = 0, said = [], gold = 0xFF62BAFF;
['apps.txt', 'games.txt'].forEach(function (f) { files['share/' + f] = fs.readFileSync(path.join(__dirname, '../../share', f)); });
var h = K.machine({ 'apps/desktop.lx': 'apps/desktop.tlw', 'apps/notice.lx': 'apps/notice.tlw', 'apps/switchback.lx': 'apps/switchback/main.tlw' }, { files: files, user: new K.Store(16384), limit: 300000, width: 560, height: 420 });
function check(what, ok) { if (!ok) { bad++; console.log('FAIL ' + what); } said.push(ok); }
function shot(n) { if (dir) h.shot(path.join(dir, 'slow-' + n + '.png')); }
function chosen() { for (var k = 0, l = []; k < 4; k++) for (var y = 74; y < 82; y++) if (h.pixel(74 + k * 136, y) === gold) { l.push(k); break; } return l.join(); }      // which cards of the first row have a golden edge
h.wait(1500); h.key('Escape'); h.key('Meta'); h.wait(400); h.type('switchback'); h.wait(300); from = real(); performance.now = function () { return from + (real() - from) * 8; };
h.key('Enter'); for (i = 0; i < 6000 && h.pixel(420, 293) !== gold; i++) h.wait(20); shot('title');
function comes(k) { for (var i = 0; i < 1500 && chosen() !== k; i++) h.wait(20); return chosen() === k; }      // however long it takes: a key that is lost never comes
h.click(258, 293); check('the page of roads opens', comes('0')); shot('roads'); h.key('ArrowRight'); check('one key, one road on', comes('1')); shot('second'); h.key('ArrowRight'); check('another one', comes('2')); shot('third');
check('nothing crashed', !h.halted && !h.output.some(function (l) { return /^crash|HALTED/.test(l); })); console.log((said.length - bad) + ' of ' + said.length + ' checks passed in Switchback on a slow computer'); process.exitCode = bad ? 1 : 0;
