'use strict';
// Changes after the first layout, generated content, extremes, and combinations of features.
module.exports = function (kit) {
  var c = kit.c, d = kit.d, T = kit.T, w = kit.w, at = kit.at;
  function box(id, wd, h, more) { return '<div id=' + id + ' style="width:' + wd + 'px;height:' + h + 'px;' + (more || '') + '"></div>'; }
  function rep(s, n) { return new Array(n + 1).join(s); }

  // ---- changes
  c('change: a new height moves what follows', box('a', 10, 20) + box('b', 10, 10), { a: [0, 0, 10, 50], b: [0, 50, 10, 10] }, { ask: { 'restyle a width:10px;height:50px': null } });
  c('change: colours only', d('a', 'color:#ff0000;height:20px', 'text') + d('b', '', 'x'), { a: [0, 0, 800, 20], b: [0, 20, 800, 20] }, { ask: { 'restyle a color:#0000ff;height:20px': null, 'colour a': '16711680 16711680' } });
  c('change: colour reaches descendants', d('a', 'color:#ff0000', '<p id=b>text</p>'), { b: [0, 0, 800, 20] }, { ask: { 'restyle a color:#00ff00': null, 'colour b': '65280 65280' } });
  c('change: colour, then size, then colour', d('a', 'color:red', 'text') + d('b', 'height:5px'), { a: [0, 0, 100, 40], b: [0, 40, 800, 5] },
    { ask: { 'restyle a color:blue': null, 'restyle a color:blue;width:100px;height:40px': null, 'restyle a color:lime;width:100px;height:40px': null, 'colour a': '65280 65280' } });
  c('change: hidden and shown', box('a', 10, 20) + box('b', 10, 10), { a: null, b: [0, 0, 10, 10] }, { ask: { 'restyle a display:none': null } });
  c('change: shown again', d('a', 'display:none', 'x') + box('b', 10, 10), { a: [0, 0, 800, 20], b: [0, 20, 10, 10] }, { ask: { 'restyle a display:block': null } });
  c('change: text', d('p', 'width:max-content', 'ab'), { p: [0, 0, T(function () { return w('longer words'); }), 20] }, { ask: { 'words p longer words': null } });
  c('change: element removed', box('a', 10, 20) + box('b', 10, 10), { b: [0, 0, 10, 10] }, { ask: { 'drop a': null } });
  c('change: element moved', d('p', '', box('a', 10, 20)) + d('q', 'padding:5px'), { p: [0, 0, 800, 0], q: [0, 0, 800, 30], a: [5, 5, 10, 20] }, { ask: { 'move a q': null } });
  c('change: window size', d('a', 'width:50%;height:10vh') + d('b', 'width:10vw;height:1px'), { a: [0, 0, 200, 30], b: [0, 30, 40, 1] }, { ask: { 'window 400 300': null } });

  // ---- used values
  c('used values: width and height', d('a', 'width:50%;padding:5px;border:1px solid;height:30px') + d('b', 'box-sizing:border-box;width:100px;padding:10px;height:50px'), {},
    { ask: { 'used a width': [400], 'used a height': [30], 'used a padding-left': [5], 'used b width': [100], 'used b height': [50] } });
  c('used values: margins', d('p', 'width:400px', d('a', 'width:100px;margin:5% auto')), {}, { ask: { 'used a margin-left': [150], 'used a margin-right': [150], 'used a margin-top': [20] } });
  c('used values: insets', d('p', 'position:relative;width:200px;height:100px;border:3px solid', d('a', 'position:absolute;left:10px;top:20px;width:50px;height:30px')), {},
    { ask: { 'used a left': [10], 'used a top': [20], 'used a right': [140], 'used a bottom': [50] } });
  c('used values: relative', d('p', 'width:200px', d('a', 'position:relative;left:10%;top:3px')), {}, { ask: { 'used a left': [20], 'used a right': [-20], 'used a top': [3], 'used a bottom': [-3] } });
  c('used values: none for inline boxes', '<span id=a>x</span>', {}, { ask: { 'used a width': 'none' } });

  // ---- generated content
  var G = function (css, html) { return '<style>' + css + '</style>' + html; };
  c('before: text', G('#a::before{content:"abc"}', '<span id=a>de</span>'), { a: [0, null, T(function () { return w('abc') + w('de'); }), null] });
  c('after: text', G('#a::after{content:"abc"}', '<span id=a>de</span><span id=b>x</span>'), { b: [T(function () { return w('de') + w('abc'); }), null, null, null] });
  c('before: block', G('#a::before{content:"";display:block;height:30px}', d('a', '', d('b', 'height:10px'))), { a: [0, 0, 800, 40], b: [0, 30, 800, 10] });
  c('after: clears floats', G('#a::after{content:"";display:block;clear:both}', d('a', '', box('f', 50, 60, 'float:left')) + d('b', 'height:5px')), { a: [0, 0, 800, 60], b: [0, 60, 800, 5] });
  c('after: clears floats, table', G('#a::before,#a::after{content:" ";display:table}#a::after{clear:both}', d('a', '', box('f', 50, 60, 'float:left')) + d('b', 'height:5px')), { a: [0, 0, 800, 60], b: [0, 60, 800, 5] });
  c('after: absolute, no effect on the flow', G('#a{position:relative}#a::after{content:"";position:absolute;inset:0}', d('a', 'height:20px') + d('b', 'height:5px')), { a: [0, 0, 800, 20], b: [0, 20, 800, 5] });
  c('after: flex item', G('#a{display:flex}#a::after{content:"";width:50px}', d('a', '', d('b', 'flex:1;height:10px'))), { b: [0, 0, 750, 10] });
  c('no content, no box', G('#a::before{display:block;height:30px}', d('a', '', d('b', 'height:10px'))), { a: [0, 0, 800, 10] });
  c('padding trick for a ratio', G('#a::before{content:"";float:left;padding-top:50%}#a::after{content:"";display:block;clear:both}', d('p', 'width:200px', d('a'))), { a: [0, 0, 200, 100] });

  // ---- lists
  c('list: marker inside, numbers', '<ol style="margin:0;padding:0;list-style-position:inside"><li id=l><span id=s>x</span></li></ol>', { l: [0, 0, 800, 20], s: [T(function () { return w('1. '); }), null, null, null] });
  c('list: marker outside takes none', '<ul style="margin:0;padding:0"><li id=l><span id=s>x</span></li></ul>', { s: [0, null, null, null] });
  c('list: empty item is a line high', '<ul style="margin:0"><li id=l></li><li id=m>x</li></ul>', { l: [40, 0, 760, 20], m: [40, 20, 760, 20] });
  c('list: nested has no margins', '<ul style="margin:0"><li id=l>x<ul id=u><li id=m>y</li></ul></li></ul>', { l: [40, 0, 760, 40], u: [40, 20, 760, 20], m: [80, 20, 720, 20] });

  // ---- extremes
  c('deep nesting', rep('<div>', 5000) + '<b id=x>x</b>' + rep('</div>', 5000) + d('b', 'height:5px'), { b: [0, null, 800, 5] });
  c('deep nesting made by a script', d('a', '', 'x') + d('b', 'height:5px'), { b: [0, 20, 800, 5] }, { ask: { 'nest a 5000': null } });
  c('deep nesting of spans', rep('<span>', 3000) + 'x' + rep('</span>', 3000) + d('b', 'height:5px'), { b: [0, 20, 800, 5] });
  c('deep nesting of flex boxes', rep('<div style="display:flex">', 600) + 'x' + rep('</div>', 600) + d('b', 'height:5px'), { b: [0, null, 800, 5] });
  c('deep nesting of tables', rep('<table><tr><td>', 100) + 'x' + rep('</table>', 100) + d('b', 'height:5px'), { b: [0, null, 800, 5] });
  c('deep nesting of inline-blocks', rep('<span style="display:inline-block">', 600) + 'x' + rep('</span>', 600) + d('b', 'height:5px'), { b: [0, null, 800, 5] });
  c('deep nesting of grids and floats', rep('<div style="display:grid"><div style="float:left">', 300) + 'x' + rep('</div></div>', 300), {});
  c('huge sizes stay finite', d('a', 'width:99999999999px;height:99999999999px') + d('b', 'margin-left:-1e30px;height:1e30px') + d('c', 'width:10px;height:10px'), { c: [0, null, 10, 10] });
  c('huge spans', '<table><tr><td colspan=99999 rowspan=99999 id=a>x</td></tr></table>' + d('b', 'height:5px'), { b: [0, null, 800, 5] });
  c('huge repeat', d('g', 'display:grid;grid-template-columns:repeat(100000,1px)', d('a', 'height:5px')), { a: [0, 0, 1, 5] });
  c('zero sizes', d('a', 'width:0;height:0;overflow:hidden', 'text text') + d('b', 'display:flex;width:0', 'x') + d('c', 'display:grid;width:0;gap:10px', 'x'), { a: [0, 0, 0, 0] });
  c('many floats in no room', d('p', 'width:10px', rep('<div style="float:left;width:50px;height:1px"></div>', 200)) + d('b', 'clear:both;height:5px'), { b: [0, 200, 800, 5] });

  // ---- combinations as pages use them
  c('holy grail with flex', '<div style="display:flex;flex-direction:column;min-height:100vh">' + d('h', 'height:50px') + d('m', 'flex:1;display:flex', d('n', 'width:150px') + d('c', 'flex:1') + d('s', 'width:100px')) + d('f', 'height:30px') + '</div>',
    { h: [0, 0, 800, 50], m: [0, 50, 800, 520], n: [0, 50, 150, 520], c: [150, 50, 550, 520], s: [700, 50, 100, 520], f: [0, 570, 800, 30] }, { page: [800, 600] });
  c('centred card', d('p', 'display:grid;place-items:center;height:400px', d('a', 'width:200px;height:100px')), { a: [300, 150, 200, 100] });
  c('centred by insets and auto margins', d('p', 'position:relative;height:400px', d('a', 'position:absolute;inset:0;margin:auto;width:200px;height:100px')), { a: [300, 150, 200, 100] });
  c('centred by translate', d('p', 'position:relative;height:400px', d('a', 'position:absolute;left:50%;top:50%;width:200px;height:100px;transform:translate(-50%,-50%)')), { a: [300, 150, 200, 100] });
  c('media object', d('p', 'overflow:hidden', box('i', 40, 40, 'float:left;margin-right:10px') + d('t', 'overflow:hidden', 'text')), { p: [0, 0, 800, 40], t: [50, 0, 750, 20] });
  c('cards of equal height', d('p', 'display:flex;gap:10px;width:410px', d('a', 'flex:1', d('x', 'height:30px')) + d('b', 'flex:1', d('y', 'height:70px'))), { a: [0, 0, 200, 70], b: [210, 0, 200, 70] });
  c('long word in a flex item', d('p', 'display:flex;width:100px', d('a', 'flex:1;min-width:0;overflow:hidden', rep('w', 60)) + box('b', 20, 5, 'flex:none')), { a: [0, 0, 80, 20], b: [80, 0, 20, 5] });
  c('picture never wider than its column', d('p', 'width:100px', '<img id=i src="200 100" style="max-width:100%;height:auto;display:block">'), { i: [0, 0, 100, 50] });
  c('picture in a line', d('p', '', '<img id=i src="30 40"> text'), { i: [0, 0, 30, 40] });
  c('grid with two spans and a sidebar', d('g', 'display:grid;grid-template-columns:100px 1fr;grid-template-rows:auto 1fr;width:400px;height:300px', d('a', 'grid-row:1 / 3') + d('b', 'height:40px') + d('c')), { a: [0, 0, 100, 300], b: [100, 0, 300, 40], c: [100, 40, 300, 260] });
  c('sticky header keeps its place in the flow', d('h', 'position:sticky;top:0;height:30px') + d('b', 'height:2000px'), { h: [0, 500, 800, 30], b: [0, 30, 800, 2000] }, { ask: { 'page 0 500': null }, page: [800, 2030] });
  c('sticky leaves with its parent', d('p', 'height:100px', d('h', 'position:sticky;top:0;height:30px')) + d('b', 'height:2000px'), { h: [0, 70, 800, 30] }, { ask: { 'page 0 500': null } });
  c('dropdown under its button', d('p', 'position:relative;display:inline-block', d('b', 'width:80px;height:20px') + d('m', 'position:absolute;left:0;top:100%;width:120px;height:50px')), { b: [0, 0, 80, 20], m: [0, 20, 120, 50] });
  c('table with percent columns', '<table id=t style="width:400px;border-spacing:0"><tr><td id=a style="width:25%;padding:0">x<td id=b style="padding:0">y</table>', { a: [0, 0, 100, 20], b: [100, 0, 300, 20] });
  c('table in a table', '<table style="border-spacing:0"><tr><td style="padding:0"><table id=t style="border-spacing:0"><tr><td id=a style="padding:0;width:30px">x</table><td id=b style="padding:0;width:20px">y</table>', { t: [0, 0, 30, 20], a: [0, 0, 30, 20], b: [30, 0, 20, 20] });
  c('br in a cell', '<table style="border-spacing:0"><tr><td id=a style="padding:0">x<br>y<td id=b style="padding:0;vertical-align:top">z</table>', { a: [0, 0, null, 40], b: [null, 0, null, 40] });
  c('inline-block columns', d('p', 'width:300px;font-size:0', rep('<div style="display:inline-block;width:50%;height:10px"></div>', 3) + '<div id=a style="display:inline-block;width:50%;height:10px"></div>'), { a: [150, null, 150, 10] });

  // ---- found with the public layout tests
  c('row-reverse uses the right margin first', d('p', 'display:flex;flex-direction:row-reverse;width:200px', d('a', 'width:20px;height:10px;margin:0 30px 0 5px') + d('b', 'width:20px;height:10px')), { a: [150, 0, 20, 10], b: [125, 0, 20, 10] });
  c('column-reverse uses the bottom margin first', d('p', 'display:flex;flex-direction:column-reverse;height:200px', d('a', 'height:20px;margin:5px 0 30px') + d('b', 'height:20px')), { a: [0, 150, 800, 20], b: [0, 125, 800, 20] });
  c('flex row from right to left', d('p', 'display:flex;direction:rtl;width:200px', d('a', 'width:20px;height:10px') + d('b', 'width:30px;height:10px')), { a: [180, 0, 20, 10], b: [150, 0, 30, 10] });
  c('flex column from right to left', d('p', 'display:flex;flex-direction:column;align-items:flex-start;direction:rtl;width:200px', d('a', 'width:20px;height:10px')), { a: [180, 0, 20, 10] });
  c('grid from right to left', d('p', 'display:grid;direction:rtl;width:200px;grid-template-columns:50px 60px', d('a', 'height:10px') + d('b', 'height:10px;width:10px')), { a: [150, 0, 50, 10], b: [140, 0, 10, 10] });
  c('block from right to left', d('p', 'direction:rtl;width:200px', d('a', 'width:20px;height:10px;margin-right:5px')), { a: [175, 0, 20, 10] });
  c('table from right to left', '<table style="border-spacing:0;direction:rtl"><tr><td id=a style="padding:0;width:20px">x<td id=b style="padding:0;width:30px">y</table>', { a: [30, 0, 20, 20], b: [0, 0, 30, 20] });
  c('absolute children ignore order', d('p', 'display:flex', d('a', 'width:10px;height:10px;order:2') + d('b', 'width:20px;height:10px;order:1') + d('x', 'position:absolute;order:-5;width:5px;height:5px')), { a: [20, 0, 10, 10], b: [0, 0, 20, 10], x: [0, 0, 5, 5] });
  c('negative margins beside no float', d('p', 'width:100px;margin-left:50px', d('a', 'overflow:hidden;margin:0 -30px 0 -20px;height:10px')), { a: [30, 0, 150, 10] });
  c('relative span moves the blocks in it', '<span style="position:relative;left:100px;top:7px">' + d('a', 'height:10px') + '</span>' + d('b', 'height:10px'), { a: [100, 7, 800, 10], b: [0, 10, 800, 10] });
  c('padding of a span around a block makes lines', '<span style="padding:0 4px">' + d('a', 'height:10px') + '</span>' + d('b', 'height:10px'), { a: [0, 20, 800, 10], b: [0, 50, 800, 10] });
  c('only the end of the span has padding', '<span style="padding-right:4px">' + d('a', 'height:10px') + '</span>' + d('b', 'height:10px'), { a: [0, 0, 800, 10], b: [0, 30, 800, 10] });
  c('fixed table in per cent takes the room', d('p', 'display:flex;width:300px', '<div id=a><div style="display:table;table-layout:fixed;width:100%;height:30px"></div></div>'), { a: [0, 0, 300, 30] });
  c('per cent and pixels together are no column width', '<table style="border-spacing:0;table-layout:fixed;width:300px"><tr><td id=a style="width:calc(50% + 20px);padding:0">x<td id=b style="width:100px;padding:0">y</table>', { a: [0, 0, 200, 20], b: [200, 0, 100, 20] });

  // ---- found by the review of 23 December
  var G = 'display:grid;width:400px;gap:10px;', wide = '<p style="white-space:nowrap">a very long line of text that does not end at all here</p>';
  c('grid: min-width 0 lets a column stay narrow', d('g', G + 'grid-template-columns:1fr 1fr', d('a', 'min-width:0', wide) + d('b')), { a: [0, 0, 195, 20], b: [205, 0, 195, 20] });
  c('grid: a wide child in an item with min-width 0', d('g', G + 'grid-template-columns:1fr 1fr', d('a', 'min-width:0', box('x', 300, 9)) + d('b')), { a: [0, 0, 195, 9], x: [0, 0, 300, 9], b: [205, 0, 195, 9] });
  c('grid: min-width in pixels is the least', d('g', G + 'grid-template-columns:1fr 3fr', d('a', 'min-width:150px', wide) + d('b')), { a: [0, 0, 150, 20], b: [160, 0, 240, 20] });
  c('grid: a min-content column ignores min-width 0', d('g', G + 'grid-template-columns:min-content 1fr', d('a', 'min-width:0', '<p style="white-space:nowrap">abc</p>') + d('b')), { a: [0, 0, T(function () { return w('abc'); }), 20] });
  var R = 'display:grid;width:300px;height:200px;';
  c('grid: a pane that scrolls keeps to its row', d('g', R + 'grid-template-rows:20px 1fr', d('a') + d('b', 'overflow:auto', box('x', 10, 500))), { b: [0, 20, 300, 180] }, { ask: { 'size b': [300, 500] } });
  c('grid: a pane that scrolls in an auto row', d('g', R + 'grid-template-rows:auto auto', d('a', 'height:20px') + d('b', 'overflow:auto', box('x', 10, 500))), { b: [0, 20, 300, 180] });
  c('grid: min-height 0 between head and foot', d('g', R + 'grid-template-rows:auto 1fr auto', d('a', 'height:20px') + d('b', 'min-height:0', box('x', 10, 500)) + d('e', 'height:30px')), { b: [0, 20, 300, 150], e: [0, 170, 300, 30] });
  c('grid: without a height the row is as high as its contents', d('g', 'display:grid;width:300px;grid-template-rows:20px 1fr', d('a') + d('b', 'overflow:auto', box('x', 10, 500))), { b: [0, 20, 300, 500] });
  c('grid: dense items of two sizes', d('g', 'display:grid;width:50px;grid-template-columns:repeat(5,10px);grid-auto-rows:10px;grid-auto-flow:dense', d('a', 'grid-column:span 3') + d('b', 'grid-column:span 3') + d('e') + d('f') + d('h') + d('i')), { a: [0, 0, 30, 10], b: [0, 10, 30, 10], e: [30, 0, 10, 10], f: [40, 0, 10, 10], h: [30, 10, 10, 10], i: [40, 10, 10, 10] });
  c('flex: boxes inside with the same style keep their height', '<style>.b{aspect-ratio:1}.c{display:flex;flex-direction:column-reverse}</style><div style="width:200px"><div class="c"><div id=a class="b"><div style="height:21px"></div><div class="c"><div id=b class="b"></div></div></div></div></div>', { a: [0, 0, 200, 221], b: [0, 21, 200, 200] });
  c('scrolled size: what sticks out into the padding', d('p', 'display:flex;flex-direction:column;width:200px;height:100px;overflow:auto;padding:8px;box-sizing:border-box', d('a', 'position:relative;align-self:flex-end;margin-top:auto;width:50px;height:20px', d('b', 'position:absolute;right:-7px;bottom:-7px;width:9px;height:9px'))), {}, { ask: { 'size p': [200, 100] } });
  c('scrolled size: padding behind the last box', d('p', 'width:200px;height:100px;overflow:auto;padding:8px;box-sizing:border-box', d('a', 'height:90px;margin-bottom:6px')), {}, { ask: { 'size p': [200, 112] } });
  c('table: parts of a pixel do not break words', '<table cellspacing=0 cellpadding=0><tr><td id=a style="padding-left:.33em">two words<td id=b style="padding-left:1.37em">two words</table>', { a: [0, 0, T(function () { return Math.ceil(w('two words') + 5.28); }), 20], b: [null, 0, null, 20] });
  c('table as wide as its contents', d('p', 'display:table', '<p id=a style="margin-left:19.95px">two words</p>'), { a: [19.95, 0, null, 20] });
  c('contents behind a line', '<style>#a::after{content:"x"}</style><hr id=a style="border:0;margin:0">', { a: [0, 0, 800, 20] });
  c('a box to tick drawn by ::before', '<style>input{appearance:none;width:42px;height:24px;margin:0;vertical-align:top}input::before{content:"";display:block;width:18px;height:18px}</style><input id=a type=checkbox><input id=b type=radio>', { a: [0, 0, 42, 24], b: [42, 0, 42, 24] }, { ask: { 'hit 5 5': '#a' } });
  c('sticky in sticky in sticky', d('p', 'height:2000px', d('a', 'position:sticky;top:10px;height:300px', d('b', 'position:sticky;top:20px;height:200px', d('e', 'position:sticky;top:30px;height:20px')))), { a: [0, 510, 800, 300], b: [0, 520, 800, 200], e: [0, 530, 800, 20] }, { ask: { 'page 0 500': null } });
  c('large letters reach farther down', '<span id=a style="font:bold 60px/60px sans-serif">g</span>', { a: [0, null, null, 66] });
  c('grid: an item over two rows', d('g', 'display:grid;width:300px;grid-template-columns:1fr 1fr;grid-template-areas:\'a b\' \'a e\'', d('a', 'grid-area:a;height:200px') + d('b', 'grid-area:b;height:40px') + d('e', 'grid-area:e;height:60px')), { g: [0, 0, 300, 200], a: [0, 0, 150, 200], b: [150, 0, 150, 40], e: [150, 90, 150, 60] });
  c('grid: an item over two columns in one as wide as its contents', d('g', 'display:inline-grid;grid-template-columns:auto auto;vertical-align:top', box('a', 30, 10) + box('b', 40, 10) + d('e', 'grid-column:span 2', box('f', 170, 10))), { g: [0, 0, 170, 20], a: [0, 0, 30, 10], b: [80, 0, 40, 10] });
};
