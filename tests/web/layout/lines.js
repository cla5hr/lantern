'use strict';
// Columns, text in both directions, first letters and lines, hyphens, balanced lines and boxes without contents of their own.
module.exports = function (k) {
  var c = k.c, d = k.d, T = k.T, w = k.w;
  var box = function (id, wide, more) { return '<span id=' + id + ' style="display:inline-block;vertical-align:top;height:20px;width:' + wide + 'px;' + (more || '') + '"></span>'; };
  var two = 'columns:2;column-gap:0;width:200px;';

  // ---- columns
  c('two columns', d('p', 'columns:2;column-gap:20px;width:220px', d('a', '', 'x') + d('b', '', 'x')), { p: [0, 0, 220, 20], a: [0, 0, 100, 20], b: [120, 0, 100, 20] });
  c('the first column takes more', d('p', two, d('a', '', 'x') + d('b', '', 'x') + d('e', '', 'x')), { p: [0, 0, 200, 40], a: [0, 0, 100, 20], b: [0, 20, 100, 20], e: [100, 0, 100, 20] });
  c('as many columns as fit', d('p', 'column-width:100px;column-gap:20px;width:400px', d('a', '', 'x') + d('b', '', 'x') + d('e', '', 'x')), { a: [0, 0, 120, 20], b: [140, 0, 120, 20], e: [280, 0, 120, 20] });
  c('column-count is the most there may be', d('p', 'columns:100px 2;column-gap:0;width:400px', d('a', '', 'x') + d('b', '', 'x')), { a: [0, 0, 200, 20], b: [200, 0, 200, 20] });
  c('normal gap is one em', d('p', 'columns:2;width:216px', d('a', '', 'x') + d('b', '', 'x')), { a: [0, 0, 100, 20], b: [116, 0, 100, 20] });
  c('margins vanish at the top of a column', d('p', two, d('a', 'margin:10px 0', 'x') + d('b', 'margin:10px 0', 'x')), { p: [0, 0, 200, 30], a: [0, 10, 100, 20], b: [100, 0, 100, 20] });
  c('padding and border around columns', d('p', 'columns:2;column-gap:10px;width:210px;padding:5px;border:3px solid', d('a', '', 'x') + d('b', '', 'x')), { p: [0, 0, 226, 36], a: [8, 8, 100, 20], b: [118, 8, 100, 20] });
  c('a box over all columns', d('p', two, d('a', '', 'x') + d('b', '', 'x') + d('s', 'column-span:all', 'x') + d('e', '', 'x')), { p: [0, 0, 200, 60], a: [0, 0, 100, 20], b: [100, 0, 100, 20], s: [0, 20, 200, 20], e: [0, 40, 100, 20] });
  c('columns of a given height filled one after the other', d('p', two + 'column-fill:auto;height:40px', d('a', '', 'x') + d('b', '', 'x') + d('e', '', 'x')), { p: [0, 0, 200, 40], b: [0, 20, 100, 20], e: [100, 0, 100, 20] });
  c('more columns than there is room for', d('p', two + 'height:20px', d('a', '', 'x') + d('b', '', 'x') + d('e', '', 'x')), { p: [0, 0, 200, 20], b: [100, 0, 100, 20], e: [200, 0, 100, 20] });
  c('break-inside: avoid', d('p', two, d('a', 'break-inside:avoid', 'x<br>x<br>x') + d('b', '', 'x')), { p: [0, 0, 200, 60], a: [0, 0, 100, 60], b: [100, 0, 100, 20] });
  c('break-before: column', d('p', two, d('a', '', 'x') + d('b', 'break-before:column', 'x') + d('e', '', 'x')), { p: [0, 0, 200, 40], b: [100, 0, 100, 20], e: [100, 20, 100, 20] });
  c('no single lines', d('p', two, d('a', '', 'x<br>x<br>x')), { p: [0, 0, 200, 60], a: [0, 0, 100, 60] });
  c('a paragraph goes on in the next column', d('p', two, d('a', '', 'x<br>x<br>x<br>x')), { p: [0, 0, 200, 40], a: [0, 0, 100, 40] }, { ask: { 'text a 0': k.at(0, 0) } });
  c('text directly in columns', d('p', two, 'x<br>x<br>x<br>x<span id=a style="display:inline-block;width:5px;height:5px;vertical-align:top"></span>'), { p: [0, 0, 200, 40], a: [T(function () { return 100 + w('x'); }), 20, 5, 5] });
  c('columns from right to left', d('p', two + 'direction:rtl', d('a', '', 'x') + d('b', '', 'x')), { a: [100, 0, 100, 20], b: [0, 0, 100, 20] });
  c('width of a float with columns', d('p', 'float:left;columns:2;column-gap:10px', d('a', 'width:50px', 'x') + d('b', 'width:40px', 'x')), { p: [0, 0, 110, 20], a: [0, 0, 50, 20], b: [60, 0, 40, 20] });
  c('columns laid out again', d('p', two, d('a', 'background:red', 'x<br>x<br>x<br>x') + d('b', '', 'x')), { p: [0, 0, 400, 60], a: [0, 0, 200, 60], b: [200, 40, 200, 20] }, { ask: { 'restyle p columns:2;column-gap:0;width:400px': null, 'restyle a color:red': null } });
  c('a float is cut as well', d('p', two + 'height:50px;column-fill:auto', d('a', 'float:left;width:10px;height:80px') + d('b', 'clear:both', 'x')), { a: [0, 0, 10, 50], b: [100, 30, 100, 20] });
  c('no columns in a flexbox', d('p', 'display:flex;columns:2;width:200px', d('a', 'width:50px', 'x')), { a: [0, 0, 50, 20] });

  // ---- both directions
  c('boxes in a line from right to left', d('p', 'direction:rtl;width:200px', box('a', 10) + box('b', 20)), { a: [190, 0, 10, 20], b: [170, 0, 20, 20] });
  c('bidi-override turns the order', '<bdo dir=rtl>' + box('a', 10) + box('b', 20) + '</bdo>' + box('e', 5), { a: [20, 0, 10, 20], b: [0, 0, 20, 20], e: [30, 0, 5, 20] });
  c('an isolated box beside text from right to left', '<bdo dir=rtl>' + box('a', 10) + '</bdo><span style="unicode-bidi:isolate">' + box('b', 20) + '</span>', { a: [0, 0, 10, 20], b: [10, 0, 20, 20] });
  c('text from right to left begins at the right', d('p', 'direction:rtl;width:200px', '&#1488;&#1489;'), { p: [0, 0, 200, 20] }, { ask: { 'text p 0': [200, null, 1, null] } });
  c('text-align: start and end', d('p', 'direction:rtl;width:200px;text-align:end', box('a', 10)) + d('q', 'width:200px;text-align:end', box('b', 10)), { a: [0, 0, 10, 20], b: [190, 20, 10, 20] });
  c('padding of a span from right to left', d('p', 'direction:rtl;width:200px', '<span style="padding-right:7px;padding-left:3px">' + box('a', 10) + '</span>' + box('b', 10)), { a: [183, 0, 10, 20], b: [170, 0, 10, 20] });
  c('static place from right to left', d('p', 'direction:rtl;width:200px;position:relative', d('a', 'position:absolute;width:30px;height:10px')), { a: [170, 0, 30, 10] });

  // ---- first letter, first line, line ends
  c('a floating first letter', '<style>#p::first-letter{float:left;margin-right:30px}</style>' + d('p', '', 'Abc'), {}, { ask: { 'text p 1': k.at(T(function () { return w('A') + 30; }), 0) } });
  c('the first line in another size', '<style>#p::first-line{line-height:40px}</style>' + d('p', '', 'x<br>x<br>x'), { p: [0, 0, 800, 80] });
  c('a soft hyphen', d('p', 'width:40px', 'iiii&shy;iiii&shy;iiii&shy;iiii') + d('q', 'width:40px;hyphens:none', 'iiii&shy;iiii&shy;iiii&shy;iiii'), { p: null, q: [0, null, 40, 20] }, { skip: true });
  c('hyphens: none', d('q', 'width:40px;hyphens:none', 'iiii&shy;iiii&shy;iiii&shy;iiii&shy;iiii&shy;iiii'), { q: [0, 0, 40, 20] });
  c('text-align-last', d('p', 'width:200px;text-align-last:right', box('a', 10)), { a: [190, 0, 10, 20] });
  c('balanced lines', d('p', 'width:130px;text-wrap:balance', box('a', 40) + box('b', 40) + box('e', 40) + box('f', 40)), { b: [40, 0, 40, 20], e: [0, 20, 40, 20], f: [40, 20, 40, 20] });
  c('br with clear', d('q', 'float:left;width:10px;height:50px') + 'x<br clear=all>' + box('a', 10), { a: [0, 50, 10, 20] });
  c('only two lines', d('p', 'display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden', 'x<br>x<br>x<br>x'), { p: [0, 0, 800, 40] });

  c('line-clamp counts the lines of all paragraphs', d('p', 'display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden', d('a', 'margin-bottom:5px', 'x<br>x') + d('b', '', 'x<br>x<br>x') + d('e', '', 'x')) + d('f', 'height:5px'), { p: [0, 0, 800, 65], a: [0, 0, 800, 40], f: [0, 65, 800, 5] });

  // ---- sizes
  c('a size for contents that don\'t count', d('p', 'float:left;contain:size;contain-intrinsic-size:50px 30px', 'x'), { p: [0, 0, 50, 30] });
  c('contain: size without one', d('p', 'float:left;contain:size;padding:2px', 'x'), { p: [0, 0, 4, 4] });
  c('balanced flexbox', d('p', 'display:flex;flex-wrap:balance;width:100px', d('a', 'width:30px;height:10px') + d('b', 'width:30px;height:10px') + d('e', 'width:30px;height:10px') + d('f', 'width:30px;height:10px')), { b: [30, 0, 30, 10], e: [0, 10, 30, 10], f: [30, 10, 30, 10] });
  c('flex-line-count', d('p', 'display:flex;flex-wrap:balance;flex-line-count:3;width:100px', d('a', 'width:10px;height:10px') + d('b', 'width:10px;height:10px') + d('e', 'width:10px;height:10px')), { a: [0, 0, 10, 10], b: [0, 10, 10, 10], e: [0, 20, 10, 10] });
  c('least height in pixels and per cent of nothing', d('p', '', d('a', 'min-height:calc(40px + 10%)')), { a: [0, 0, 800, 40] });
  c('height: stretch and collapsing margins', d('p', 'height:100px', d('a', 'height:stretch;margin:20px 0 10px')), { p: [0, 20, 800, 100], a: [0, 20, 800, 100] });
  c('ratio and height make the width', d('p', 'float:left;height:40px;aspect-ratio:2'), { p: [0, 0, 80, 40] });
  c('empty rows made by auto-fit vanish', d('p', 'display:grid;height:100px;row-gap:10px;align-content:end;grid-template-rows:repeat(auto-fit,20px)', d('a')), { a: [0, 80, 800, 20] });

  // ---- grid
  c('baselines of a grid row', d('p', 'display:grid;grid-template-columns:50px 50px 50px;align-items:baseline', d('a', 'padding-top:10px', 'x') + d('b', '', 'x') + d('e', 'align-self:start;height:5px')), { p: [0, 0, 800, 30], a: [0, 0, 50, 30], b: [50, 10, 50, 20], e: [100, 0, 50, 5] });
  c('baseline moves the bottom of the row', d('p', 'display:grid;grid-template-columns:50px 50px;align-items:baseline', d('a', 'padding-top:10px', 'x') + d('b', 'padding-bottom:15px', 'x')), { p: [0, 0, 800, 45], b: [50, 10, 50, 35] });
  c('absolute child between grid lines', d('p', 'position:relative;display:grid;width:200px;padding:5px;grid-template-columns:50px 60px;grid-template-rows:20px 30px', d('a', 'position:absolute;inset:0;grid-area:2 / 1 / 3 / 2') + d('b', 'position:absolute;inset:0;grid-column:2')), { a: [5, 25, 50, 30], b: [55, 0, 155, 60] });
  c('columns before the first line', d('p', 'display:grid;grid-template-columns:50px 60px;grid-auto-columns:30px;justify-content:start', d('a', 'grid-column:-5;height:10px') + d('b', 'grid-column:1;height:10px')), { a: [0, 0, 30, 10], b: [60, 0, 50, 10] });
  var sub = 'display:grid;grid-column:1 / -1;grid-template-columns:subgrid;';
  c('subgrid of columns', d('p', 'display:grid;width:200px;column-gap:10px;grid-template-columns:auto 1fr', d('s', sub, d('a', 'width:40px;height:10px') + d('b', 'height:10px')) + d('t', sub, d('e', 'width:70px;height:10px') + d('f', 'height:10px'))), { s: [0, 0, 200, 10], a: [0, 0, 40, 10], b: [80, 0, 120, 10], t: [0, 10, 200, 10], f: [80, 10, 120, 10] });
  c('edges of a subgrid', d('p', 'display:grid;width:200px;grid-template-columns:auto 1fr', d('s', sub + 'padding:0 5px;border:0 solid;border-width:0 3px', d('a', 'width:40px;height:10px') + d('b', 'height:10px'))), { a: [8, 0, 40, 10], b: [48, 0, 144, 10] });
  c('subgrid of rows', d('p', 'display:grid;width:200px;grid-template-columns:100px 100px', d('s', 'display:grid;grid-row:span 2;grid-template-rows:subgrid', d('a', 'height:40px') + d('b', '', 'x')) + d('t', 'display:grid;grid-row:span 2;grid-template-rows:subgrid', d('e', 'height:10px') + d('f', 'height:30px'))), { p: [0, 0, 200, 70], b: [0, 40, 100, 30], t: [100, 0, 100, 70], f: [100, 40, 100, 30] });
  c('gap of its own in a subgrid', d('p', 'display:grid;width:200px;column-gap:20px;grid-template-columns:90px 90px', d('s', sub + 'column-gap:0', d('a', 'height:10px') + d('b', 'height:10px'))), { a: [0, 0, 100, 10], b: [100, 0, 100, 10] });

  // ---- sticky
  var tall = function (id, style) { return d(id, 'overflow:auto;height:100px;width:200px', d('h', 'height:20px;' + style, 'x') + d('x', 'height:400px')); };
  c('sticky in a scrolling box, at rest', tall('p', 'position:sticky;top:0'), { h: [0, 0, 200, 20] });
  c('sticky in a scrolling box, scrolled', tall('p', 'position:sticky;top:5px'), { h: [0, 5, 200, 20], x: [0, -40, 200, 400] }, { ask: { 'scroll p 0 60': null, 'hit 3 7': null } });
  c('sticky ends with its parent', d('p', 'overflow:auto;height:100px;width:200px', d('q', 'height:50px', d('h', 'position:sticky;top:0;height:20px')) + d('x', 'height:400px')), { h: [0, -10, 200, 20] }, { ask: { 'scroll p 0 40': null } });
  c('sticky at the bottom', d('p', 'overflow:auto;height:100px;width:200px', d('x', 'height:400px') + d('h', 'position:sticky;bottom:0;height:20px')), { h: [0, 80, 200, 20] });
  c('sticky at the left', d('p', 'overflow:auto;width:100px;height:50px', d('q', 'width:400px;display:flex', d('h', 'position:sticky;left:0;width:30px;height:10px') + d('x', 'width:300px;height:10px'))), { h: [0, 0, 30, 10], x: [-30, 0, 300, 10] }, { ask: { 'scroll p 60 0': null } });
  c('sticky head of a table', d('p', 'overflow:auto;height:60px;width:100px', '<table style="border-spacing:0"><thead><tr><th id=h style="position:sticky;top:0;padding:0;height:20px">x<tbody><tr><td id=x style="padding:0;height:300px">y</table>'), { h: [0, 0, null, 20] , x: [0, -20, null, 300] }, { ask: { 'scroll p 0 40': null } });

  // ---- other
  c('br in a flexbox belongs to the text', d('p', 'display:flex', 'x<br>x' + d('a', 'width:10px')), { p: [0, 0, 800, 40], a: [T(function () { return w('x'); }), 0, 10, 40] });
  c('content-visibility: hidden', d('p', 'content-visibility:hidden;padding:3px', d('a', 'height:50px')), { p: [0, 0, 800, 6], a: null });
  c('closed details hold no boxes', '<details id=p><summary id=s>x</summary>' + d('a', 'height:50px', d('b', '', 'x')) + '</details>', { p: [0, 0, 800, 20], a: null, b: null });
  c('a changed text moves what follows', d('a', '', d('b', 'width:60px', 'x')) + d('e', 'height:10px'), { a: [0, 0, 800, 40], e: [0, 40, 800, 10] }, { ask: { 'words b xxxxxx xxxxxx': null } });
  c('a changed text makes a float wider', d('a', 'float:left', 'x') + d('e', 'overflow:hidden;height:10px'), { a: [0, 0, T(function () { return w('xxxx'); }), 20], e: [T(function () { return w('xxxx'); }), 0, null, 10] }, { ask: { 'words a xxxx': null } });
  c('a changed text in a table', '<table style="border-spacing:0"><tr><td id=a style="padding:0">x<td id=b style="padding:0">y</table>', { b: [T(function () { return w('xxxx'); }), 0, null, 20] }, { ask: { 'words a xxxx': null } });
  c('text that vanishes', d('a', '', 'x') + d('b', 'height:10px'), { a: [0, 0, 800, 0], b: [0, 0, 800, 10] }, { ask: { 'words a ': null } });

  c('subgrid: more items than places', d('p', 'display:grid;grid-template-columns:50px 50px', d('a', 'display:grid;grid-template:subgrid/subgrid', d('x', 'height:10px') + d('y', 'height:20px') + d('z', 'height:5px')) + d('b')), { p: [0, 0, 800, 20], a: [0, 0, 50, 20], x: [0, 0, 50, 10], y: [0, 0, 50, 20], z: [0, 0, 50, 5], b: [50, 0, 50, 20] });
  // ---- widths that depend on heights
  c('column wrap: as wide as its columns', d('p', 'float:left;display:flex;flex-flow:column wrap;height:60px;padding:10px;gap:10px;align-items:flex-start', d('a', 'width:25px;height:25px') + d('b', 'width:25px;height:25px') + d('e', 'width:25px;height:25px')), { p: [0, 0, 80, 80], a: [10, 10, 25, 25], b: [10, 45, 25, 25], e: [45, 10, 25, 25] });
  c('column wrap: height in percent', d('o', 'height:120px;width:max-content', d('p', 'display:flex;flex-flow:column wrap;height:50%;gap:10px;align-items:flex-start', d('a', 'width:25px;height:25px') + d('b', 'width:25px;height:25px') + d('e', 'width:25px;height:25px'))), { o: [0, 0, 60, 120], p: [0, 0, 60, 60], e: [35, 0, 25, 25] });
  c('column wrap: border-box and max-height', d('p', 'float:left;box-sizing:border-box;display:flex;flex-flow:column wrap;max-height:80px;padding:10px;gap:10px;align-items:flex-start', d('a', 'width:25px;height:25px') + d('b', 'width:25px;height:25px') + d('e', 'width:25px;height:25px')), { p: [0, 0, 80, 80], e: [45, 10, 25, 25] });
  c('inline-table: baseline without one in the cells', '<div style="line-height:0">' + '<table id=a style="display:inline-table;border-spacing:0"><tr><td style="padding:0 0 7px;vertical-align:top">' + d('x', 'width:10px;height:20px') + '</table>' + '<b style="display:inline-block;width:5px;height:30px" id=b></b></div>', { b: [10, 0, 5, 30], a: [0, 10, 10, 27] });
  c('fields: max-content', '<input id=a style="font:20px/20px monospace;display:block;padding:0;border:0;width:max-content" value="12345"><textarea id=e style="font:20px/20px monospace;display:block;padding:0;border:0;width:max-content;height:max-content">1\n12345\n12</textarea><textarea id=f cols=5 rows=3 style="font:20px/20px monospace;display:block;padding:0;border:0;"></textarea>', { a: [0, 0, 55, 20], e: [0, 20, 63, 60], f: [0, 80, 63, 60] });
  // ---- writing modes
  var rl = 'writing-mode:vertical-rl;', lr = 'writing-mode:vertical-lr;';
  c('vertical: blocks go to the left', d('p', rl + 'width:200px;height:100px', d('a', 'width:30px') + d('b', 'width:40px')), { p: [0, 0, 200, 100], a: [170, 0, 30, 100], b: [130, 0, 40, 100] });
  c('vertical-lr: blocks go to the right', d('p', lr + 'width:200px;height:100px', d('a', 'width:30px') + d('b', 'width:40px;height:50%')), { a: [0, 0, 30, 100], b: [30, 0, 40, 50] });
  c('vertical: as wide as the contents', d('p', rl, d('a', 'width:30px;height:50px') + d('b', 'width:40px')) + d('e', 'height:5px'), { p: [0, 0, 70, 50], a: [40, 0, 30, 50], b: [0, 0, 40, 50], e: [0, 50, 800, 5] });
  c('vertical: margins and padding keep their sides', d('p', rl + 'width:200px;height:100px;padding:1px 2px 3px 4px', d('a', 'width:30px;height:20px;margin:5px 10px 0 3px') + d('b', 'width:40px;margin-right:8px')), { p: [0, 0, 206, 104], a: [164, 6, 30, 20], b: [116, 1, 40, 100] });
  c('vertical: a flexbox runs down', d('p', 'display:flex;' + lr + 'width:100px;height:100px', d('a', 'width:20px;height:30px') + d('b', 'height:20px;flex-grow:1')), { a: [0, 0, 20, 30], b: [0, 30, 100, 70] });
  c('vertical: columns of a flexbox go to the left', d('p', 'display:flex;flex-direction:column;gap:5px;' + rl + 'width:100px;height:100px', d('a', 'width:20px') + d('b', 'width:20px')), { a: [80, 0, 20, 100], b: [55, 0, 20, 100] });
  c('vertical: a grid', d('p', 'display:grid;grid-template-columns:40px 60px;' + rl + 'width:100px', d('a', 'width:20px') + d('b', 'width:20px') + d('e', 'width:20px')), { p: [0, 0, 100, 100], a: [80, 0, 20, 40], b: [80, 40, 20, 60], e: [30, 0, 20, 40] });
  c('vertical: a level box in it', d('p', rl + 'width:200px;height:100px', d('a', 'writing-mode:horizontal-tb;width:50px', d('b', '', 'x'))), { a: [150, 0, 50, 20], b: [150, 0, 50, 20] });
  c('vertical: boxes in lines', d('p', lr + 'width:100px;height:50px', box('a', 10) + box('b', 10) + box('e', 10)), { a: [10, 0, 10, 20], b: [10, 20, 10, 20], e: [30, 0, 10, 20] });
  c('vertical: absolute children', d('p', rl + 'position:relative;width:200px;height:100px', d('a', 'position:absolute;right:5px;bottom:7px;width:20px;height:10px') + d('b', 'position:absolute;inset:0') + d('e', 'position:absolute;width:20px;height:10px')), { a: [175, 83, 20, 10], b: [0, 0, 200, 100], e: [180, 0, 20, 10] });
  c('vertical: a float beside', d('p', lr + 'width:200px;height:100px', d('a', 'float:left;width:30px;height:20px') + d('b', 'overflow:hidden;width:10px')), { a: [0, 0, 30, 20], b: [0, 20, 10, 80] });
  c('vertical: cells of a table', '<table style="border-spacing:0"><tr><td id=a style="padding:0;' + rl + '">' + box('x', 10) + box('y', 10) + '<td id=b style="padding:0;height:60px;width:30px"></table>', { a: [0, 0, 20, 60], x: [10, 10, 10, 20], y: [10, 30, 10, 20], b: [20, 0, 30, 60] });
  c('vertical: a picture stays upright', d('p', rl + 'float:left', '<img id=a src="40 20" style="vertical-align:top">'), { a: [null, 0, 40, 20] }, { raw: '<!doctype html><style>body{margin:0;line-height:0}</style>' });
  c('vertical: a page', d('a', 'width:30px') + d('b', 'width:40px'), { a: [770, 0, 30, 600], b: [730, 0, 40, 600] }, { raw: '<!doctype html><style>body{margin:0;writing-mode:vertical-rl}</style>' });
  c('vertical: lines as long as the box around is high', d('p', 'display:flex;height:50px', d('a', rl + 'line-height:0', box('x', 10) + box('y', 10) + box('z', 10)) + d('b', 'width:7px')), { a: [0, 0, 20, 50], x: [10, 0, 10, 20], y: [10, 20, 10, 20], z: [0, 0, 10, 20], b: [20, 0, 7, 50] });
  c('vertical: or may be high', d('p', 'max-height:50px', d('a', lr + 'float:left;line-height:0', box('x', 10) + box('y', 10) + box('z', 10))), { a: [0, 0, 20, 50], z: [10, 0, 10, 20] });
  c('vertical-lr: the upper side of a line is on the right', d('p', lr + 'width:100px;height:100px;line-height:30px', '<b id=a style="display:inline-block;width:10px;height:20px;vertical-align:top;margin:0 3px 0 1px"></b><b id=b style="display:inline-block;width:10px;height:20px;vertical-align:bottom;margin:0 3px 0 1px"></b>'), { a: [17, 0, 10, 20], b: [1, 20, 10, 20] });
  ['vertical-rl', 'vertical-lr', 'sideways-lr'].forEach(function (m) {
    var q = {}, up = m === 'sideways-lr';
    q['text a 3'] = [4, up ? 55 - 33 : 33, 22, 1]; q['text a 0'] = [4, up ? 55 : 0, 22, 1];
    q['find 10 ' + (up ? 55 - 35 : 34)] = 'text in #a 3'; q['find 20 ' + (up ? 55 - 26 : 25)] = 'text in #a 2'; q['find 5 300'] = 'text in #a ' + (up ? 0 : 5);
    c('places in text: ' + m, '<div id=a style="writing-mode:' + m + ';font:20px/30px monospace">abcde</div>', { a: [0, 0, 30, 55] }, { ask: q });
  });
  c('sideways-lr: lines run up', d('p', 'writing-mode:sideways-lr;width:100px;height:60px', d('a', 'width:30px;height:20px') + d('b', 'width:10px')), { a: [0, 40, 30, 20], b: [30, 0, 10, 60] });
};
