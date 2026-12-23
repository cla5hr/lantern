'use strict';
// Pages that want to stop the browser: nesting whose work would double at every level, more boxes than fit into the memory,
// endless layers, shadows and drawings, sizes beyond the integers. Each must end soon, with the stack a program really has
// (tools/tlw.js run gives four times as much) and with memory left for the others.
//   node tests/web/layout_hostile.test.js [part of a name] [-v]
var path = require('path'), C = require('../../toolchain/compile.js'), U = require('../../host/usermode.js');
var only = process.argv.slice(2).filter(function (a) { return a !== '-v'; })[0], img = C.compile(path.join(__dirname, 'layout_hostile.tlw')), bad = 0, n = 0, slowest = 0, t0 = Date.now();
function rep(s, k) { return s.repeat(k); }
function seq(k, f, j) { return Array.from({ length: k }, function (_, i) { return f(i); }).join(j || ''); }
// ask: what must be true of the width and height of the page and the megabytes used
function page(name, css, body, ask) {
  if (only && name.indexOf(only) < 0) return;
  n++;
  var t = Date.now(), r = U.run(img, { args: [], stdin: '<!doctype html><style>' + css + '</style><body>' + body, limit: 30000, stack: 262144 }), v = r.out.trim().split(' ').map(Number);
  t = Date.now() - t; slowest = Math.max(slowest, t); if (process.argv.indexOf('-v') > 0) console.log(name + ' ' + t + ' ms, ' + r.out.trim());
  var why = r.error || (v[2] > 215 ? v[2] + ' MB used' : ask && !ask(v[0], v[1], v[2]) ? 'page ' + v.join(' ') : null);
  if (why) { bad++; console.log('FAIL ' + name + ': ' + why + (r.trace ? '\n  ' + r.trace.slice(0, 6).join('\n  ') : '')); }
}
var FULL = 'html,body{height:100%}';
// work that must not double at every level
page('tables of full height in each other', FULL, rep('<table height=100% width=100%><tr><td>', 40) + 'x');
page('cells of a height in per cent', 'div{display:table;height:100%}div>div{display:table-cell;height:50%}', rep('<div>', 150) + 'x');
page('rows and columns of flex', 'div{display:flex;flex:1 1 auto;align-items:center;max-height:90%}div>div{flex-direction:column;flex-wrap:wrap}', rep('<div>', 200) + 'x');
page('flex that breaks, heights in per cent', FULL + 'div{display:flex;flex-wrap:wrap;height:100%}div>div{flex-direction:column;height:80%}', rep('<div>', 150) + 'x');
page('flex in lines', 'div{display:inline-flex;flex-direction:column;max-width:90%;height:90%}', rep('<div>', 150) + 'x');
page('every kind of box in each other', 'div{display:flex}div>div{display:grid}div>div>div{display:inline-block}div>div>div>div{display:table}div:nth-child(1){min-width:min-content;height:50%}', rep('<div>', 120) + 'x');
page('sticky in sticky', 'div{position:sticky;top:3px;padding:1px}', rep('<div>', 100) + 'x');
page('deeper than the stack', 'div{display:grid;padding:1px}', rep('<div>', 5000) + 'x');
// more than fits into the memory
page('a million elements', '', rep('<div>x</div>', 1000000), function (w, h) { return h > 200000; });
page('tables without end', '', rep('<table><tr><td>', 40000) + 'x', function (w, h) { return h > 50000; });
page('faded boxes in each other', 'div{opacity:.9}', rep('<div>', 600) + 'x');
page('a filter on every level', 'div{filter:blur(1px) opacity(.9)}', rep('<div>', 600) + 'x');
// much of one kind
page('many boxes with a z-index', 'i{position:absolute;z-index:1}', rep('<i>x</i>', 40000));
page('a dense grid', '#f{display:grid;grid-template-columns:repeat(50,1fr);grid-auto-flow:dense}b{grid-column:span 30}', '<div id=f>' + rep('<i>x</i><b>x</b>', 8000));
page('a grid of a million tracks', 'div{display:grid;grid-template-columns:repeat(1000000,1px);grid-template-rows:repeat(auto-fill,1e-9px);height:900px}', '<div>x</div>');
page('a table of cells 100000 wide', '', '<table>' + rep('<tr><td colspan=100000 rowspan=65534>x<td>y', 100));
page('soft shadows', 'div{width:300px;height:300px;border-radius:9px;box-shadow:' + seq(1000, function (i) { return i + 'px 0 ' + i % 300 + 'px red'; }, ',') + '}', '<div>x</div>');
page('faded layers', 'div{opacity:.5;width:900px;height:600px;position:absolute;background:#f001}', rep('<div>x</div>', 200));
page('mixed layers', 'div{mix-blend-mode:hue;width:900px;height:600px;position:absolute;background:#f001}', rep('<div>x</div>', 200));
// sizes beyond the integers
page('everything huge', 'div{width:1e30px;height:1e30px;margin:1e30px;padding:1e30px;border:1e30px solid red;letter-spacing:1e30px;border-radius:1e30px;outline:1e30px solid;box-shadow:1e30px 1e30px 1e30px 1e30px red}', '<div>x</div><div>x</div>');
page('sizes that are no numbers', 'div{width:calc(0px/0);height:calc(1px/0);margin:calc(-1px/0);border:calc(infinity*1px) solid;font-size:calc(infinity*1px);line-height:calc(NaN);opacity:calc(NaN);z-index:calc(infinity);transform:scale(calc(NaN)) rotate(calc(infinity*1deg));flex:calc(NaN)}', '<div>x</div>');
// drawings
function svg(name, inner) { page('drawing: ' + name, '', '<svg width=900 height=600 viewBox="0 0 900 600">' + inner + '</svg>'); }
svg('use of itself', '<g id=a><use href="#b"/><use href="#a"/></g><g id=b><use href="#a"/></g><use href="#a"/>');
svg('use that multiplies', '<defs><rect id=a0 width=5 height=5 />' + seq(30, function (i) { return '<g id=a' + (i + 1) + '>' + rep('<use href="#a' + i + '" x=1 />', 10) + '</g>'; }) + '</defs><use href="#a30"/>');
svg('long filter', '<filter id=f>' + rep('<feGaussianBlur stdDeviation="50"/>', 500) + '</filter><rect width=900 height=600 filter="url(#f)"/>');
svg('filter without end', '<filter id=f x=-1e6 y=-1e6 width=1e9 height=1e9><feGaussianBlur stdDeviation=1e9 /><feTurbulence baseFrequency=.05 numOctaves=100000 /></filter>' + rep('<rect width=900 height=600 filter="url(#f)"/>', 50));
svg('markers', '<marker id=m markerWidth=1e9 markerHeight=1e9><path d="M0 0L9 9" marker-end="url(#m)" stroke=red /></marker><path d="M0 0' + rep('L9 9L90 90', 3000) + '" marker-mid="url(#m)" stroke=red />');
svg('lines that all cross each other', '<path d="M0 0' + seq(100000, function (i) { return 'L' + i * 7919 % 900 + ' ' + i * 104729 % 600; }) + '"/>');
console.log('hostile pages: ' + (n - bad) + ' of ' + n + ' shown, the slowest after ' + slowest + ' ms, all in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
process.exitCode = bad ? 1 : 0;
