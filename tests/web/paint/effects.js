'use strict';
// Layers of backgrounds, gradients of every kind, masks, shapes, filters, blend modes, transforms, SVG pictures.
module.exports = function (kit) {
  var c = kit.c, same = kit.same, ab = 'position:absolute;';
  function d(style, inner) { return '<div style="' + (style || '') + '">' + (inner || '') + '</div>'; }
  function at(x, y, w, h, more, inner) { return d(ab + 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;' + (more || ''), inner); }
  var up = 'position:relative;z-index:0;';           // a layer in any case
  function svg(inner, attrs) { return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" ' + (attrs || 'viewBox="0 0 10 10"') + '>' + inner + '</svg>').replace(/'/g, '%27'); }
  function url(inner, attrs) { return 'url(' + svg(inner, attrs) + ')'; }
  function no(c) { return function (v) { return [0, 2, 4].some(function (k, i) { return parseInt(c.substr(k, 2), 16) !== v[i]; }); }; }
  function near(r, g, b, off) { return function (v) { return Math.abs(v[0] - r) <= off && Math.abs(v[1] - g) <= off && Math.abs(v[2] - b) <= off; }; }
  var FULL = '<rect width="10" height="10"/>', HALF = '<rect width="5" height="10"/>';

  // ---- layers
  c('two layers', d('width:40px;height:20px;background:url(10x10-ff0000) no-repeat,linear-gradient(#0000ff,#0000ff)'), { 'count ff0000 0 0 200 100': 100, 'count 0000ff 0 0 200 100': 700 });
  c('layers of their own size and place', d('width:40px;height:20px;background:linear-gradient(#ff0000,#ff0000) 0 0/10px 10px no-repeat,linear-gradient(#0000ff,#0000ff) 100% 100%/5px 5px no-repeat,#00ff00'), { 'count ff0000 0 0 200 100': 100, 'count 0000ff 0 0 200 100': 25, 'px 39 19': '0000ff', 'count 00ff00 0 0 200 100': 675 });
  c('colour cut to the padding box', d('width:20px;height:20px;border:5px dashed transparent;background:#00ff00;background-clip:padding-box'), { 'count 00ff00 0 0 200 100': 400 });
  c('colour cut to the content', d('width:20px;height:20px;padding:5px;background:#00ff00 content-box'), { 'count 00ff00 0 0 200 100': 400, 'px 5 5': '00ff00', 'px 4 5': 'ffffff' });
  c('border made of a gradient', d('width:20px;height:20px;border:5px solid transparent;background:linear-gradient(#ffffff,#ffffff) padding-box,linear-gradient(#ff0000,#ff0000) border-box'), { 'count ff0000 0 0 200 100': 500, 'px 15 15': 'ffffff' });
  c('origin at the border', d('width:20px;height:20px;border:5px solid transparent;background:url(10x10-ff0000) border-box no-repeat'), { 'px 0 0': 'ff0000', 'px 9 9': 'ff0000', 'count ff0000 0 0 200 100': 100 });
  c('origin at the content', d('width:20px;height:20px;padding:5px;background:url(10x10-ff0000) no-repeat;background-origin:content-box'), { 'px 5 5': 'ff0000', 'px 14 14': 'ff0000', 'count ff0000 0 0 200 100': 100 });
  same('fixed picture stays with the window', d('margin:10px;width:40px;height:40px;background:url(20x20-ff0000-0000ff) fixed'), d(ab + 'left:0;top:0;width:200px;height:100px;background:url(20x20-ff0000-0000ff)') + at(0, 0, 200, 10, 'background:#fff') + at(0, 50, 200, 50, 'background:#fff') + at(0, 0, 10, 100, 'background:#fff') + at(50, 0, 150, 100, 'background:#fff'));
  c('layer blended with the colour', d('width:20px;height:20px;background:linear-gradient(#ffff00,#ffff00),#00ffff;background-blend-mode:multiply'), { 'px 5 5': '00ff00' });
  c('letters of a gradient', d('font-size:60px;line-height:80px;background:linear-gradient(#ff0000,#ff0000);-webkit-background-clip:text;color:transparent', 'HH'), { 'count ff0000 0 0 200 100': function (n) { return n > 300 && n < 5000; }, 'px 0 0': 'ffffff', 'px 190 90': 'ffffff' });
  same('fill colour of letters', d('color:#ff0000;-webkit-text-fill-color:#0000ff', 'letters'), d('color:#0000ff', 'letters'));

  // ---- gradients
  c('change in the middle', d('width:100px;height:10px;background:linear-gradient(to right,#ff0000 50%,#0000ff 50%)'), { 'count ff0000 0 0 200 100': 500, 'count 0000ff 0 0 200 100': 500 });
  c('stripes', d('width:100px;height:10px;background:repeating-linear-gradient(90deg,#ff0000 0 10px,#0000ff 10px 20px)'), { 'count ff0000 0 0 200 100': 500, 'px 9 5': 'ff0000', 'px 10 5': '0000ff', 'px 20 5': 'ff0000' });
  c('chess board', d('width:40px;height:40px;background:repeating-conic-gradient(#ff0000 0 25%,#0000ff 0 50%) 0 0/20px 20px'), { 'count ff0000 0 0 200 100': 800, 'px 15 5': 'ff0000', 'px 5 5': '0000ff' });
  c('quarters', d('width:40px;height:40px;background:conic-gradient(#ff0000 25%,#00ff00 0 50%,#0000ff 0 75%,#000000 0)'), { 'px 30 10': 'ff0000', 'px 30 30': '00ff00', 'px 10 30': '0000ff', 'px 10 10': '000000' });
  c('circle with a hard edge', d('width:40px;height:40px;background:radial-gradient(circle 10px at 10px 10px,#ff0000 99.9%,#0000ff 0)'), { 'px 10 10': 'ff0000', 'px 18 10': 'ff0000', 'px 21 10': '0000ff', 'px 10 21': '0000ff', 'px 18 18': '0000ff' });
  c('radial: closest side', d('width:80px;height:40px;background:radial-gradient(closest-side,#ff0000 99%,#0000ff 0)'), { 'px 40 1': 'ff0000', 'px 2 20': 'ff0000', 'px 10 5': '0000ff' });
  same('corner of a square', d('width:50px;height:50px;background:linear-gradient(to top right,#123,#fed)'), d('width:50px;height:50px;background:linear-gradient(45deg,#123,#fed)'), { off: 1 });
  c('corner of a wide box: the other corners are in the middle', d('width:100px;height:20px;background:linear-gradient(to bottom right,#000000,#ffffff)'), { 'px 99 0': near(128, 128, 128, 4), 'px 0 19': near(128, 128, 128, 4) });
  same('radial tiles', d('width:60px;height:20px;background:radial-gradient(#ff0000,#0000ff) 0 0/20px 20px'), d('display:flex', d('width:20px;height:20px;background:radial-gradient(#ff0000,#0000ff)') + d('width:20px;height:20px;background:radial-gradient(#ff0000,#0000ff)') + d('width:20px;height:20px;background:radial-gradient(#ff0000,#0000ff)')), { off: 1 });

  // ---- SVG as a picture
  c('svg background', d('width:20px;height:20px;background:' + url('<rect width="5" height="5" fill="#ff0000"/><rect x="5" y="5" width="5" height="5" fill="#0000ff"/>')), { 'count ff0000 0 0 200 100': 100, 'count 0000ff 0 0 200 100': 100 });
  c('svg image takes its own size', '<img style="display:block" src="' + svg('<rect width="30" height="20" fill="#ff0000"/>', 'width="30" height="20"').replace(/"/g, '&quot;') + '">', { 'count ff0000 0 0 200 100': 600 });
  c('svg image is drawn at the size it has on the page', '<img width=60 height=60 style="display:block" src="' + svg('<path d="M0 0h10L0 10z" fill="#ff0000"/>').replace(/"/g, '&quot;') + '">', { 'px 10 48': 'ff0000', 'px 12 47': near(255, 128, 128, 9), 'px 32 32': 'ffffff', 'count ff0000 0 0 200 100': function (n) { return n > 1700 && n < 1830; } });
  c('svg background keeps its ratio', d('width:60px;height:20px;background:' + url(FULL + '<rect width="10" height="10" fill="#ff0000"/>') + ' no-repeat'), { 'count ff0000 0 0 200 100': 400, 'px 19 5': 'ff0000', 'px 20 5': 'ffffff' });

  // ---- SVG in the page
  function pic(inner, attrs) { return '<svg width=40 height=40 viewBox="0 0 10 10" style="display:block" ' + (attrs || '') + '>' + inner + '</svg>'; }
  c('svg: rules inside of the drawing', pic('<style>.a{fill:#ff0000}#b{fill:#0000ff}g>rect.c{fill:#00ff00}</style><rect class=a width=5 height=5 /><rect id=b x=5 width=5 height=5 /><g><rect class=c y=5 width=5 height=5 /></g>'), { 'count ff0000 0 0 200 100': 400, 'count 0000ff 0 0 200 100': 400, 'count 00ff00 0 0 200 100': 400 });
  c('svg: rules of the page win', '<style>.p{fill:#0000ff}</style>' + pic('<rect class=p fill="#ff0000" width=10 height=10 />'), { 'count 0000ff 0 0 200 100': 1600 });
  c('svg: symbol from elsewhere, in the colour of the text', '<svg style="display:none"><symbol id=s viewBox="0 0 10 10"><rect width=5 height=10 fill="currentColor"/><rect x=5 width=5 height=5 /></symbol></svg>' + pic('<use href="#s"/>', 'color="#ff0000" fill="#0000ff"'), { 'count ff0000 0 0 200 100': 800, 'count 0000ff 0 0 200 100': 400 });
  c('svg: gradient from elsewhere', '<svg style="display:none"><linearGradient id=g><stop stop-color="#ff0000"/><stop offset=1 stop-color="#ff0000"/></linearGradient></svg>' + pic('<rect width=10 height=10 fill="url(#g)"/>'), { 'count ff0000 0 0 200 100': 1600 });
  c('svg: clip path, mask, opacity of a group', pic('<clipPath id=c1><rect width=5 height=10 /></clipPath><mask id=m1><rect width=10 height=5 fill="#fff"/></mask><g clip-path="url(#c1)" mask="url(#m1)"><rect width=10 height=10 fill="#ff0000"/></g><g opacity=".5"><rect x=5 y=5 width=5 height=5 fill="#000"/><rect x=5 y=5 width=5 height=5 fill="#000"/></g>'), { 'count ff0000 0 0 200 100': 400, 'px 5 5': 'ff0000', 'px 30 30': near(128, 128, 128, 2) });
  c('svg: pattern', pic('<pattern id=p1 width=2 height=2 patternUnits=userSpaceOnUse><rect width=1 height=2 fill="#ff0000"/></pattern><rect width=10 height=10 fill="url(#p1)"/>'), { 'count ff0000 0 0 200 100': 800, 'px 1 1': 'ff0000', 'px 5 5': 'ffffff' });
  c('svg: arrow head', pic('<marker id=h viewBox="0 0 2 2" refX=1 refY=1 markerWidth=2 markerHeight=2><rect width=2 height=2 fill="#0000ff"/></marker><path d="M1 5H8" stroke="#ff0000" marker-end="url(#h)"/>'), { 'px 32 20': '0000ff', 'px 29 17': '0000ff', 'px 10 20': 'ff0000', 'px 10 16': 'ffffff' });
  c('svg: nested viewport', pic('<svg x=5 y=5 width=5 height=5 viewBox="0 0 1 1"><rect width=1 height=1 fill="#ff0000"/><rect x=-1 width=1 height=1 fill="#0000ff"/></svg>'), { 'count ff0000 0 0 200 100': 400, 'count 0000ff 0 0 200 100': 0 });
  c('svg: stroke over fill, order turned round', pic('<rect x=2 y=2 width=6 height=6 fill="#ff0000" stroke="#0000ff" stroke-width=2 paint-order=stroke />'), { 'count ff0000 0 0 200 100': 576, 'count 0000ff 0 0 200 100': 448 });
  c('svg that contains itself', pic('<g id=x1><rect width=10 height=10 fill="#ff0000"/><use href="#x1"/></g><use href="#x1"/>'), { 'count ff0000 0 0 200 100': 1600 });

  // ---- masks
  c('mask of a drawing', d(up + 'width:20px;height:20px;background:#ff0000;mask:' + url(HALF)), { 'count ff0000 0 0 200 100': 200, 'px 9 5': 'ff0000', 'px 10 5': 'ffffff' });
  c('old name of the mask', d(up + 'width:20px;height:20px;background:#ff0000;-webkit-mask-image:' + url(HALF) + ';-webkit-mask-size:10px 10px;-webkit-mask-repeat:no-repeat;-webkit-mask-position:50% 50%'), { 'count ff0000 0 0 200 100': 50, 'px 5 5': 'ff0000', 'px 4 5': 'ffffff', 'px 10 5': 'ffffff' });
  c('mask of a gradient', d(up + 'width:100px;height:20px;background:#000000;mask:linear-gradient(to right,#000,transparent)'), { 'px 0 5': near(1, 1, 1, 3), 'px 50 5': near(128, 128, 128, 4), 'px 99 5': near(254, 254, 254, 3) });
  c('mask by brightness', d(up + 'width:20px;height:20px;background:#ff0000;mask:linear-gradient(to right,#fff 50%,#000 50%) luminance'), { 'count ff0000 0 0 200 100': 200 });
  c('masks cut out of each other', d(up + 'width:20px;height:20px;padding:5px;background:#ff0000;mask:linear-gradient(#000,#000) content-box exclude,linear-gradient(#000,#000)'), { 'count ff0000 0 0 200 100': 500, 'px 15 15': 'ffffff' });
  c('a mask that is missing hides', d(up + 'width:20px;height:20px;background:#ff0000;mask:url(broken)'), { 'count ffffff 0 0 200 100': 20000 });
  c('mask leaves the page behind', '<style>body{background:#00ff00}</style>' + d(up + 'width:20px;height:20px;background:#ff0000;mask:' + url(HALF)), { 'px 15 5': '00ff00', 'px 5 5': 'ff0000' });

  // ---- clip-path
  c('clip: inset', d(up + 'width:20px;height:20px;background:#ff0000;clip-path:inset(5px 2px 3px 4px)'), { 'count ff0000 0 0 200 100': 14 * 12, 'px 4 5': 'ff0000' });
  c('clip: polygon', d(up + 'width:20px;height:20px;background:#ff0000;clip-path:polygon(0 0,50% 0,50% 100%,0 100%)'), { 'count ff0000 0 0 200 100': 200 });
  c('clip: circle', d(up + 'width:40px;height:40px;background:#ff0000;clip-path:circle(10px at 20px 20px)'), { 'px 20 20': 'ff0000', 'px 12 20': 'ff0000', 'px 8 20': 'ffffff', 'px 11 11': 'ffffff' });
  c('clip: ellipse', d(up + 'width:40px;height:40px;background:#ff0000;clip-path:ellipse(20px 5px)'), { 'px 2 20': 'ff0000', 'px 20 14': 'ffffff', 'px 20 16': 'ff0000' });
  c('clip: path', d(up + 'width:40px;height:40px;background:#ff0000;clip-path:path(\'M0 0h10v10h-10z\')'), { 'count ff0000 0 0 200 100': 100 });
  c('clip cuts children', d(up + 'width:20px;height:20px;clip-path:inset(0)', d('width:60px;height:60px;background:#ff0000')), { 'count ff0000 0 0 200 100': 400 });

  // ---- filters
  c('grey', d(up + 'width:20px;height:20px;background:#ff0000;filter:grayscale(1)'), { 'px 5 5': near(54, 54, 54, 1) });
  c('brighter, inverted', d(up + 'width:20px;height:20px;background:#204060;filter:brightness(2)') + d(up + 'width:20px;height:20px;background:#ff0000;filter:invert(1)'), { 'px 5 5': '4080c0', 'px 5 25': '00ffff' });
  c('contrast, half see-through', d(up + 'width:20px;height:20px;background:#ff0000;filter:contrast(0)') + d(up + 'width:20px;height:20px;background:#000;filter:opacity(.5)'), { 'px 5 5': near(128, 128, 128, 1), 'px 5 25': near(128, 128, 128, 2) });
  c('blur', d(ab + 'left:40px;top:40px;width:40px;height:20px;background:#000;filter:blur(4px)'), { 'px 60 40': near(128, 128, 128, 14), 'px 60 50': function (v) { return v[0] < 10; }, 'px 60 30': function (v) { return v[0] > 245; }, 'px 60 36': function (v) { return v[0] > 180 && v[0] < 250; } });
  c('wide blur', d(ab + 'left:-100px;top:50px;width:400px;height:400px;background:#000;filter:blur(20px)'), { 'px 100 50': near(128, 128, 128, 6), 'px 100 30': near(214, 214, 214, 8), 'px 100 70': near(40, 40, 40, 8) });
  c('shadow of a shape', d(ab + 'left:10px;top:10px;width:20px;height:20px;background:#00ff00;border-radius:50%;filter:drop-shadow(30px 0 0 #ff0000)'), { 'px 20 20': '00ff00', 'px 50 20': 'ff0000', 'px 41 11': 'ffffff' });
  c('filter lets the page show', '<style>body{background:#0000ff}</style>' + d(up + 'width:20px;height:20px;border-left:10px solid #ff0000;filter:grayscale(1)'), { 'px 20 5': '0000ff', 'px 5 5': near(54, 54, 54, 1) });
  c('what is behind, inverted', at(0, 0, 40, 40, 'background:#ff0000') + at(10, 10, 20, 20, 'backdrop-filter:invert(1)'), { 'px 5 5': 'ff0000', 'px 15 15': '00ffff', 'count 00ffff 0 0 200 100': 400 });
  same('filters that do nothing', d(up + 'filter:blur(0) brightness(1) saturate(1)', 'text ' + '<b>bold</b>'), d(up, 'text <b>bold</b>'));

  // ---- blend modes
  c('multiply', at(0, 0, 40, 40, 'background:#ffff00') + at(10, 10, 20, 20, 'background:#00ffff;mix-blend-mode:multiply'), { 'px 15 15': '00ff00', 'px 5 5': 'ffff00' });
  c('difference and screen', at(0, 0, 80, 40, 'background:#ffff00') + at(10, 10, 20, 20, 'background:#ffffff;mix-blend-mode:difference') + at(50, 10, 20, 20, 'background:#0000ff;mix-blend-mode:screen'), { 'px 15 15': '0000ff', 'px 55 15': 'ffffff' });
  c('blended half', at(0, 0, 40, 40, 'background:#ffffff') + at(10, 10, 20, 20, 'background:#000;mix-blend-mode:multiply;opacity:.5'), { 'px 15 15': near(128, 128, 128, 2) });

  // ---- text
  same('underline as thick as a pixel', '<style>u{text-decoration-skip-ink:none}</style><u>mnmn</u>', '<span style="text-decoration:underline 1px">mnmn</span>');
  c('thick underline', '<span style="text-decoration:underline 5px #ff0000">mmmmmmmmmm</span>', { 'count ff0000 0 0 200 100': function (n) { return n > 400 && n % 5 === 0; } });
  c('double line', '<span style="font-size:20px;text-decoration:underline double 2px #ff0000;text-underline-offset:4px">mmmm</span>', { 'count ff0000 0 0 200 100': function (n) { return n > 100 && n % 4 === 0; } });
  c('wavy line', '<span style="font-size:20px;text-decoration:underline wavy #ff0000">mmmmmm</span>', { 'count ffffff 0 0 200 100': function (n) { return n < 20000; } });
  c('tails of letters interrupt the line', '<span style="font-size:30px;line-height:50px;text-decoration:underline 2px #ff0000">pppp</span>', { 'count ff0000 0 0 200 100': function (n) { return n > 20 && n < 100; } });
  c('soft shadow of text', '<span style="font-size:60px;line-height:80px;color:transparent;text-shadow:0 0 4px #000">MM</span>', { 'count ffffff 0 0 200 100': function (n) { return n < 17500 && n > 4000; }, 'px 199 99': 'ffffff' });

  // ---- transforms
  c('mirrored', at(10, 10, 20, 10, 'transform:rotate(180deg);background:linear-gradient(to right,#ff0000 50%,#0000ff 50%)'), { 'px 10 15': '0000ff', 'px 29 15': 'ff0000', 'count ff0000 0 0 200 100': 100 });
  c('turned by a right angle', at(20, 20, 20, 10, 'transform:rotate(90deg);background:linear-gradient(to right,#ff0000 50%,#0000ff 50%)'), { 'count ff0000 0 0 200 100': 100, 'count 0000ff 0 0 200 100': 100, 'px 30 16': 'ff0000', 'px 30 34': '0000ff' });
  c('text in a scaled box is drawn at that size', at(0, 0, 40, 20, 'transform:scale(4);transform-origin:0 0;line-height:20px', 'll'), { 'count 000000 0 0 200 100': function (n) { return n > 60; } });
  c('text under something stays under it', at(0, 0, 40, 20, 'transform:scale(2);transform-origin:0 0', 'mmm' + at(0, 0, 40, 20, 'background:#00ff00')), { 'count 00ff00 0 0 80 40': 3200 });
  same('picture in a larger box', at(0, 0, 40, 20, 'transform:scale(2);transform-origin:0 0', '<img src="40x20-ff0000-0000ff" style="display:block">'), '<img src="40x20-ff0000-0000ff" style="display:block;width:80px">', { off: 1 });
  c('box made larger has sharp edges', at(5, 5, 20, 10, 'transform:scale(2);transform-origin:0 0;background:#ff0000'), { 'count ff0000 0 0 200 100': 800 });
  c('picture made larger', '<img src="10x10-ff0000-0000ff" style="display:block;transform:scale(4);transform-origin:0 0;image-rendering:pixelated">', { 'count ff0000 0 0 200 100': 800, 'count 0000ff 0 0 200 100': 800 });

  // ---- pictures
  c('object-position', '<img src="10x10-ff0000" style="display:block;width:40px;height:10px;object-fit:none;object-position:100% 0">', { 'px 30 5': 'ff0000', 'px 29 5': 'ffffff', 'count ff0000 0 0 200 100': 100 });
  c('visible pixels', '<img src="2x1-ff0000-0000ff" style="display:block;width:40px;height:10px;image-rendering:pixelated">', { 'count ff0000 0 0 200 100': 200, 'count 0000ff 0 0 200 100': 200 });
  c('oval corners', d('width:40px;height:40px;background:#ff0000;border-radius:20px/5px'), { 'px 0 0': 'ffffff', 'px 0 6': 'ff0000', 'px 20 0': 'ff0000', 'px 5 0': 'ffffff' });
  c('dashed outline', d('margin:10px;width:40px;height:40px;outline:4px dashed #ff0000'), { 'count ff0000 0 0 200 100': function (n) { return n > 250 && n < 600; }, 'px 6 6': 'ff0000' });

  // ---- signs with colours, list signs, very thin things, cut in one direction
  function some(a, b) { return function (n) { return n >= a && (b === undefined || n <= b); }; }
  c('colour sign in a turned box keeps its colours', at(0, 0, 60, 60, 'transform:rotate(90deg);font-size:50px;line-height:60px;color:#0000ff', '&#x1F600;'), { 'count 0000ff 0 0 200 100': 0, 'count ffffff 0 0 60 60': some(1000, 2900) });
  same('colour sign in a larger box', at(0, 0, 60, 30, 'transform:scale(2);transform-origin:0 0;font-size:20px;line-height:30px', '&#x1F600;'), at(0, 0, 60, 60, 'font-size:40px;line-height:60px', '&#x1F600;'), { off: 255, n: 400 });
  same('letter and mark are one', 'caf\u00e9', 'cafe\u0301');
  same('letter and mark in a field', '<input value="caf\u00e9">', '<input value="cafe\u0301">');
  c('list sign with a style of its own', '<style>li::marker{color:#ff0000}</style><ol style="padding:0 0 0 60px;font-size:30px;line-height:50px"><li>a</li></ol>', { 'count ff0000 0 0 60 50': some(15), 'count ff0000 60 0 140 100': 0 });
  c('box thinner than a pixel', d('margin-top:10px;width:50px;height:.25px;background:#ff0000'), { 'count ff0000 0 0 200 100': 50 });
  c('border thinner than a pixel', d('margin-top:10px;width:50px;height:10px;border-top:.25px solid #ff0000'), { 'count ff0000 0 0 200 100': 50 });
  c('box without any height', d('margin-top:10px;width:50px;height:0;background:#ff0000'), { 'count ff0000 0 0 200 100': 0 });
  c('cut on the sides only', at(10, 10, 20, 20, 'overflow-x:clip', at(-5, 0, 100, 40, 'background:#ff0000')) + at(100, 10, 20, 20, 'overflow-x:clip', d('width:50px;height:40px;background:#0000ff')), { 'count 0000ff 0 0 200 100': 800 });
  c('cut below only', at(10, 10, 20, 20, 'overflow-y:clip', d('width:50px;height:40px;background:#0000ff')), { 'count 0000ff 0 0 200 100': 1000 });

  // ---- effects without a z-index are layers too
  c('filter alone', d('width:20px;height:20px;background:#ff0000;filter:hue-rotate(0) invert(1)'), { 'count 00ffff 0 0 200 100': 400 });
  c('mask alone', d('width:20px;height:20px;background:#ff0000;mask:' + url(HALF)), { 'count ff0000 0 0 200 100': 200 });
  c('shape alone', d('width:20px;height:20px;background:#ff0000;clip-path:inset(5px)'), { 'count ff0000 0 0 200 100': 100 });

  // ---- scrolling: what stands still, and what may not be cut in parts. Every page is compared with a whole painting.
  var ask0 = { 'px 199 99': function () { return true; } }, tall = d('height:400px;background:repeating-linear-gradient(#fff 0 11px,#cde 11px 22px)', '<p>one</p><p>two words</p><p>three</p>');
  function bar(style) { return d(style + ';height:20px;background:#ff8800;color:#000', 'head'); }
  c('scroll: sticky head', bar('position:sticky;top:0') + tall, ask0, { part: 45 });
  c('scroll: sticky head, not there yet', d('height:25px', 'before') + bar('position:sticky;top:5px;box-shadow:0 3px 6px #000') + tall, ask0, { part: 70 });
  c('scroll: sticky foot', tall + bar('position:sticky;bottom:0'), ask0, { part: 45 });
  c('scroll: sticky in a part that ends', d('height:60px', bar('position:sticky;top:0')) + tall, ask0, { part: 45 });
  c('scroll: fixed corner', tall + d('position:fixed;right:5px;bottom:5px;width:20px;height:20px;border-radius:9px;background:#ff0000;box-shadow:0 0 9px #000'), ask0, { part: 60 });
  c('scroll: fixed box in the middle by a transform', tall + d('position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) rotate(20deg);width:40px;height:20px;background:#ff0000'), ask0, { part: 60 });
  c('scroll: fixed before a pseudo element', '<style>i::before{content:"x";position:fixed;left:9px;top:9px;background:#0f0}</style><i></i>' + tall, ask0, { part: 45 });
  c('scroll: fixed picture', d('height:400px;background:url(30x30-ff0000-00ff00-0000ff) fixed'), ask0);
  c('scroll: glass head', d('position:sticky;top:0;height:20px;z-index:2;backdrop-filter:blur(4px);background:#ffffff80') + tall, ask0, { part: 75 });
  c('scroll: glass that moves along', tall + at(20, 40, 100, 30, 'backdrop-filter:blur(5px);background:#ffffff40'), ask0, { glass: true });          // glass: it blurs what is there, so tiles show
  c('scroll: sticky inside of an effect', d('filter:brightness(.8)', bar('position:sticky;top:0') + tall), ask0);
  c('scroll: halves of pixels', d('height:10.5px') + d('height:20.5px;background:#ff0000;border-bottom:1px solid #000') + d('height:9.5px') + d('height:300.5px;background:#00ff00'), ask0, { part: 30 });
  c('a box inside is scrolled', at(10, 10, 50, 50, 'overflow:auto;background:#eee', '<div id=x></div>' + tall).replace('<div style', '<div id=b style') + tall, ask0, { set: 'touch b 0 30', touch: 30 });
  // a film of two frames, red and blue, 4 x 4
  var GIF = (function () {
    function frame(k) { var bits = [], out = []; for (var i = 0; i < 16; i++) { if (i % 2 === 0) bits.push(4); bits.push(k); } bits.push(5); bits = bits.map(function (v) { return [v & 1, v >> 1 & 1, v >> 2 & 1]; }).reduce(function (a, b) { return a.concat(b); }); for (i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce(function (a, b, j) { return a | b << j; }, 0)); return [0x21, 0xF9, 4, 0, 10, 0, 0, 0, 0x2C, 0, 0, 0, 0, 4, 0, 4, 0, 0, 2, out.length].concat(out, 0); }
    var loop = [0x21, 0xFF, 11].concat(Array.from(Buffer.from('NETSCAPE2.0')), 3, 1, 0, 0, 0);
    return 'data:image/gif;base64,' + Buffer.from(Array.from(Buffer.from('GIF89a')).concat([4, 0, 4, 0, 0x81, 0, 0, 255, 0, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255], loop, frame(0), frame(1), 0x3B)).toString('base64');
  })();
  var film = '<img width=20 height=20 style="vertical-align:top" src="' + GIF + '">';
  c('film', film + tall, { 'count ff0000 0 0 200 100': 400 }, { films: 10 });
  c('two films, one of them as a background', film + d('margin-left:100px;width:20px;height:20px;background:url(' + GIF + ')') + tall, { 'count ff0000 0 0 200 100': 800 }, { films: 15 });
  c('film under an effect', d('width:40px;filter:brightness(.5)', film) + tall, ask0, { films: 100 });
  c('film in round corners under a head', bar('position:sticky;top:0') + film.replace('style="', 'style="border-radius:9px;') + tall, ask0, { films: 20 });
  c('list sign on the right', '<style>li::marker{color:#ff0000}</style><ul style="margin:0;padding:0 60px 0 0;font-size:30px;line-height:50px;direction:rtl"><li>\u05d0</li></ul>', { 'count ff0000 140 0 60 50': some(20), 'count ff0000 0 0 140 100': 0 });
  c('blending alone', d('width:20px;height:20px;background:#ffff00', d('width:10px;height:10px;background:#00ffff;mix-blend-mode:multiply')), { 'count 00ff00 0 0 200 100': 100 });

  // ---- the edge of letters, rules of the page for lines in drawings, cells without contents
  c('edge of letters', '<span style="font-size:60px;line-height:80px;color:transparent;-webkit-text-stroke:3px #ff0000">MM</span>', { 'count ff0000 0 0 200 100': some(300), 'count 000000 0 0 200 100': 0 });
  c('edge over the letters', '<span style="font-size:60px;line-height:80px;color:#00ff00;-webkit-text-stroke:2px #ff0000">MM</span>', { 'count ff0000 0 0 200 100': some(60), 'count 00ff00 0 0 200 100': some(100) });
  c('edge in the colour of the text', '<span style="font-size:60px;line-height:80px;color:#0000ff;-webkit-text-stroke:4px">M</span>', { 'count 0000ff 0 0 200 100': some(600) });
  same('no edge', '<span style="font-size:30px;-webkit-text-stroke:0 #ff0000">letters</span>', '<span style="font-size:30px">letters</span>');
  c('svg: ends of lines from the page', '<style>path{stroke:#ff0000;stroke-width:2;stroke-linecap:square}</style>' + pic('<path d="M2 5H8"/>'), { 'count ff0000 0 0 200 100': 256 });
  c('svg: dashes from the page', '<style>path{stroke:#ff0000;stroke-width:2;stroke-dasharray:1 1}</style>' + pic('<path d="M0 5H10"/>'), { 'count ff0000 0 0 200 100': 160 });
  c('svg: dashes that move', '<style>path{stroke:#ff0000;stroke-width:2;stroke-dasharray:10;stroke-dashoffset:4}</style>' + pic('<path d="M0 5H10"/>'), { 'count ff0000 0 0 200 100': 192 });
  c('svg: fill rule and opacity from the page', '<style>path{fill:#ff0000;fill-rule:evenodd}rect{fill:#000;fill-opacity:.5}</style>' + pic('<path d="M0 0h10v10H0zM2 2h6v6H2z"/><rect x=4 y=4 width=2 height=2 />'), { 'count ff0000 0 0 200 100': 1024, 'px 20 20': near(128, 128, 128, 2) });
  c('svg: colours of a gradient from the page', '<style>stop{stop-color:#ff0000}</style>' + pic('<linearGradient id=g2><stop/><stop offset=1 /></linearGradient><rect width=10 height=10 fill="url(#g2)"/>'), { 'count ff0000 0 0 200 100': 1600 });
  c('svg: the attribute counts where no rule does', '<style>.q{stroke-linecap:square}</style>' + pic('<path d="M2 5H8" stroke="#ff0000" stroke-width=2 stroke-linecap=square />'), { 'count ff0000 0 0 200 100': 256 });
  c('cells without contents', '<table style="empty-cells:hide;border-spacing:5px"><td style="width:20px;height:20px;padding:0;background:#ff0000"></td><td style="width:20px;height:20px;padding:0;background:#0000ff"><div style="height:20px"></div></td></table>', { 'count ff0000 0 0 200 100': 0, 'count 0000ff 0 0 200 100': 400 });
  c('scroll: a turned box with something over its text', tall + at(20, 20, 60, 40, 'transform:rotate(9deg)', 'some words' + at(30, 0, 20, 20, 'background:#0000ff')), ask0, { glass: true });

  // ---- boxes that go on in the next column are cut straight; what cuts what in many boxes
  c('a round box over two columns', '<div style="columns:2;column-gap:0;width:200px;height:40px;column-fill:auto"><div style="height:80px;background:#ff0000;border-radius:20px"></div></div>', { 'px 2 1': near(255, 255, 255, 0), 'px 97 1': near(255, 255, 255, 0), 'px 1 38': near(255, 0, 0, 0), 'px 98 38': near(255, 0, 0, 0), 'px 101 1': near(255, 0, 0, 0), 'px 198 1': near(255, 0, 0, 0), 'px 101 38': near(255, 255, 255, 0), 'px 198 38': near(255, 255, 255, 0) });
  c('cut by the third of five', '<div style="position:relative;overflow:hidden;width:120px;height:90px"><div style="position:relative;overflow:hidden;width:100px;height:80px;left:5px"><div style="position:relative;overflow:hidden;width:30px;height:20px;top:7px"><div style="position:relative;overflow:hidden;width:90px;height:70px;left:3px"><div style="position:relative;overflow:hidden;width:200px;height:200px;background:#ff0000"></div></div></div></div></div>', { 'count ff0000 0 0 200 100': 540, 'px 8 7': near(255, 0, 0, 0), 'px 34 26': near(255, 0, 0, 0), 'px 7 7': near(255, 255, 255, 0), 'px 35 26': near(255, 255, 255, 0) });

  // ---- a picture with a file of its own in a drawing of the page
  c('svg: a picture file', pic('<image href="2x1-ff0000-0000ff" x=1 y=2 width=8 height=4 preserveAspectRatio=none style="image-rendering:pixelated" />'), { 'px 6 15': near(255, 0, 0, 2), 'px 33 15': near(0, 0, 255, 2), 'px 2 15': 'ffffff', 'px 38 15': 'ffffff', 'px 20 6': 'ffffff', 'px 20 26': 'ffffff' });
  c('svg: a picture file, moved and cut', '<svg width=40 height=40 viewBox="0 0 10 10" style="display:block"><clipPath id=pc><circle cx=5 cy=5 r=5 /></clipPath><g clip-path="url(#pc)"><image href="4x4-ff0000" width=10 height=10 /></g></svg>', { 'px 20 20': near(255, 0, 0, 1), 'px 1 1': 'ffffff', 'px 38 38': 'ffffff' });
  c('svg: a picture file that is missing', pic('<image href="missing" width=10 height=10 /><rect width=2 height=2 fill="#ff0000"/>'), { 'count ff0000 0 0 200 100': 64 });

  // ---- text that runs down or up the page
  var run = function (mode, css, inner) { return d('writing-mode:' + mode + ';font-size:20px;line-height:20px;width:20px;height:90px;' + css, inner); };
  c('letters that run down', run('vertical-rl', 'font-weight:bold;color:#ff0000', 'MMMM'), { 'count ff0000 0 0 20 90': some(150), 'count ff0000 20 0 180 100': 0 });
  c('letters that run up', run('sideways-lr', 'font-weight:bold;color:#ff0000', 'MM'), { 'count ff0000 0 50 20 40': some(70), 'count ff0000 0 0 20 40': 0, 'count ff0000 20 0 180 100': 0 });
  c('a line under letters that run down', run('vertical-rl', 'color:transparent;text-decoration:underline #0000ff', 'MMMM'), { 'count 0000ff 0 0 10 90': some(50), 'count 0000ff 10 0 190 100': 0 });
  c('a line under letters that run up', run('sideways-lr', 'color:transparent;text-decoration:underline #0000ff', 'MMMM'), { 'count 0000ff 10 0 10 90': some(50), 'count 0000ff 0 0 10 100': 0 });
  c('the shadow of letters that run down', run('vertical-rl', 'font-weight:bold;color:transparent;text-shadow:40px 0 #00ff00', 'MM'), { 'count 00ff00 40 0 20 50': some(70), 'count 00ff00 0 0 40 100': 0 });
  c('an inline box that runs down goes on in the next line', d('writing-mode:vertical-rl;font-size:20px;line-height:30px;width:60px;height:50px;color:transparent', '<span style="background:#ff0000;border:4px solid #0000ff">MM MM</span>'), { 'px 45 1': '0000ff', 'px 45 46': no('0000ff'), 'px 15 1': no('0000ff') });
  c('signs above the items', '<ul style="writing-mode:vertical-rl;margin:0;padding:30px 0 0;width:40px;height:60px;color:#ff0000;font-size:20px;line-height:20px"><li>M<li>M</ul>', { 'count ff0000 0 0 20 30': some(12), 'count ff0000 20 0 20 30': some(12) });
  c('numbers above the items', '<ol style="writing-mode:vertical-rl;margin:0;padding:30px 0 0;width:40px;height:60px;color:#ff0000;font-size:20px;line-height:20px;font-weight:bold"><li><li></ol>', { 'count ff0000 0 0 20 30': some(12), 'count ff0000 20 0 20 30': some(12), 'count ff0000 0 30 200 70': 0 });

  // ---- found by the review of 23 December
  c('an outline beyond the integers', d('border:1e30px solid red;outline:1e30px solid #00ff00;border-radius:1e30px;width:1e30px;height:1e30px;margin:1e30px;box-shadow:1e30px 1e30px 1e30px 1e30px red'), {});
  c('a drawing with a size of its own has the ratio of that size', d('width:10px;height:10px;background:' + url('<rect y="-8" width="32" height="32" fill="red"/>', 'width="32" height="32" viewBox="0 0 32 16"').replace(/"/g, '&quot;') + ' no-repeat;background-size:10px'), { 'count ff0000 0 0 10 10': 100, 'count ff0000 0 0 200 100': 100 });
  same('z-index of many boxes', [5, 3, 9, 3, -1, 7, 5, -4, 9].map(function (z, i) { return at(i * 9, i * 6, 40, 40, 'z-index:' + z + ';background:rgb(' + i * 25 + ',90,' + (250 - i * 25) + ')'); }).join(''),
    [7, 4, 1, 3, 0, 6, 5, 2, 8].map(function (i) { return at(i * 9, i * 6, 40, 40, 'background:rgb(' + i * 25 + ',90,' + (250 - i * 25) + ')'); }).join(''));
  same('letters of a gradient keep their feet', d('font:bold 60px/60px sans-serif;color:#336699', 'gyp'), d('font:bold 60px/60px sans-serif', '<span style="background:linear-gradient(#336699,#336699);-webkit-background-clip:text;color:transparent">gyp</span>'), { off: 2 });
  c('forty faded boxes in each other', new Array(41).join('<div style="opacity:.99;padding:1px">') + '<div style="height:20px;background:#ff0000"></div>' + new Array(41).join('</div>'), { 'px 100 50': near(255, 85, 85, 60) });
};
