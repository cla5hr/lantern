'use strict';
module.exports = function (kit) {
  var c = kit.c, same = kit.same;
  function d(style, inner) { return '<div style="' + (style || '') + '">' + (inner || '') + '</div>'; }
  var ab = 'position:absolute;';
  function at(x, y, w, h, more, inner) { return d(ab + 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;' + (more || ''), inner); }

  // ---- backgrounds
  c('white page', '', { 'px 5 5': 'ffffff', 'count ffffff 0 0 200 100': 20000 });
  c('body background covers the window', '<style>body{background:#336699}</style>', { 'px 0 0': '336699', 'px 199 99': '336699' });
  c('html background wins the window', '<style>html{background:#112233}body{background:#445566;height:20px}</style>', { 'px 0 0': '445566', 'px 5 50': '112233' });
  c('background colour', d('width:50px;height:20px;background:#ff0000'), { 'count ff0000 0 0 200 100': 1000, 'px 49 19': 'ff0000', 'px 50 19': 'ffffff' });
  c('see-through colour', d('height:20px;background:rgba(0,0,0,.5)'), { 'px 5 5': '7f7f7f' }, { off: 1 });
  c('background under the border', d('width:20px;height:20px;border:5px dashed transparent;background:#00ff00'), { 'count 00ff00 0 0 200 100': 900 });
  c('visibility', d('visibility:hidden;height:20px;background:red', d('visibility:visible;height:5px;background:#0000ff')), { 'count 0000ff 0 0 200 100': 1000, 'px 5 10': 'ffffff' });
  c('picture repeats', d('width:40px;height:30px;background:url(10x10-ff0000-0000ff)'), { 'count ff0000 0 0 200 100': 600, 'px 4 0': 'ff0000', 'px 5 0': '0000ff', 'px 35 25': '0000ff' });
  c('picture once', d('width:40px;height:30px;background:url(10x10-ff0000) no-repeat'), { 'count ff0000 0 0 200 100': 100 });
  c('picture centred', d('width:40px;height:30px;background:#00ff00 url(10x10-ff0000) center no-repeat'), { 'px 15 10': 'ff0000', 'px 24 19': 'ff0000', 'px 14 10': '00ff00', 'px 25 19': '00ff00', 'count ff0000 0 0 200 100': 100 });
  c('picture right below', d('width:40px;height:30px;background:url(10x10-ff0000) right bottom no-repeat'), { 'px 30 20': 'ff0000', 'px 39 29': 'ff0000', 'count ff0000 0 0 200 100': 100 });
  c('picture in one direction', d('width:40px;height:30px;background:url(10x10-ff0000) repeat-x'), { 'count ff0000 0 0 200 100': 400 });
  c('picture sizes: cover', d('width:40px;height:20px;background:url(10x10-ff0000) center/cover'), { 'count ff0000 0 0 200 100': 800 }, { off: 1 });
  c('picture sizes: contain', d('width:40px;height:20px;background:url(10x10-ff0000) no-repeat;background-size:contain'), { 'count ff0000 0 0 200 100': 400 });
  c('picture sizes: lengths', d('width:40px;height:20px;background:url(10x10-ff0000) no-repeat;background-size:50% 5px'), { 'count ff0000 0 0 200 100': 100 });
  c('see-through picture', d('height:20px;background:#000000 url(10x10-ffffff80)'), { 'px 5 5': '808080' }, { off: 2 });

  // ---- gradients
  c('gradient down', d('height:100px;background:linear-gradient(#000,#fff)'), { 'px 5 0': function (v) { return v[0] < 6; }, 'px 5 50': function (v) { return Math.abs(v[0] - 128) < 4; }, 'px 5 99': function (v) { return v[0] > 249; } });
  c('gradient right', d('height:20px;background:linear-gradient(90deg,#f00,#00f)'), { 'px 0 5': function (v) { return v[0] > 250 && v[2] < 5; }, 'px 199 5': function (v) { return v[2] > 250; } });
  c('hard stops', d('height:20px;background:linear-gradient(to right,#f00 25%,#0f0 25% 75%,#00f 75%)'), { 'px 45 5': 'ff0000', 'px 55 5': '00ff00', 'px 145 5': '00ff00', 'px 155 5': '0000ff' });
  same('gradient turned round', d('height:50px;background:linear-gradient(0deg,#123,#def)'), d('height:50px;background:linear-gradient(#def,#123)'), { off: 1 });
  c('gradient to transparent', d('height:20px;background:linear-gradient(to right,#f000,#f00)'), { 'px 100 5': 'ff7f7f' }, { off: 3 });
  c('radial', d('width:100px;height:100px;background:radial-gradient(#f00,#00f)'), { 'px 50 50': function (v) { return v[0] > 245; }, 'px 0 0': function (v) { return v[2] > 245; } });

  // ---- borders
  c('solid border', d('width:20px;height:20px;border:3px solid #ff0000'), { 'count ff0000 0 0 200 100': 26 * 26 - 400 });
  c('sides of their own', d('width:20px;height:20px;border:solid #ff0000;border-width:1px 2px 3px 4px'), { 'count ff0000 0 0 200 100': 26 * 24 - 400 });
  c('missing side', d('width:20px;height:20px;border:3px solid #ff0000;border-left:0'), { 'px 0 10': 'ffffff', 'px 0 0': 'ff0000', 'px 22 10': 'ff0000' });
  c('triangle', d('width:0;height:0;border:20px solid transparent;border-bottom-color:#ff0000'), { 'px 20 39': 'ff0000', 'px 2 39': 'ff0000', 'px 20 25': 'ff0000', 'px 5 25': 'ffffff', 'px 20 15': 'ffffff', 'px 2 20': 'ffffff' });
  c('corner between colours', d('width:20px;height:20px;border:10px solid #ff0000;border-left-color:#0000ff'), { 'px 7 2': 'ff0000', 'px 2 7': '0000ff' });
  c('double', d('width:20px;height:20px;border:6px double #ff0000'), { 'px 0 15': 'ff0000', 'px 1 15': 'ff0000', 'px 2 15': 'ffffff', 'px 3 15': 'ffffff', 'px 4 15': 'ff0000', 'px 5 15': 'ff0000', 'px 6 15': 'ffffff' });
  c('dashed starts and ends with a dash', d('width:100px;height:0;border-top:4px dashed #ff0000'), { 'px 0 1': 'ff0000', 'px 99 1': 'ff0000', 'count ff0000 0 0 100 4': function (n) { return n > 200 && n < 300; } });
  c('dotted', d('width:100px;height:0;border-top:2px dotted #ff0000'), { 'px 0 0': 'ff0000', 'px 2 0': 'ffffff', 'count ff0000 0 0 100 2': 100 });
  c('inset and outset', d('width:20px;height:20px;border:4px inset #a0a0a0') + d('width:20px;height:20px;border:4px outset #a0a0a0'), { 'px 1 15': function (v) { return v[0] < 0x70; }, 'px 26 15': 'a0a0a0', 'px 1 40': 'a0a0a0', 'px 26 40': function (v) { return v[0] < 0x70; } });
  same('groove is ridge the other way', d('width:20px;height:20px;border:4px groove #a0a0a0'), d('width:28px;height:28px;border:0', at(0, 0, 24, 24, 'border:2px inset #a0a0a0') + at(2, 2, 20, 20, 'border:2px outset #a0a0a0')));
  c('collapsed table borders', '<table style="border-collapse:collapse"><tr><td style="border:2px solid #ff0000;width:20px;height:20px;padding:0"><td style="border:2px solid #ff0000;width:20px;height:20px;padding:0"></table>', { 'px 0 10': 'ff0000', 'px 1 10': 'ff0000', 'px 2 10': 'ffffff', 'px 22 10': 'ff0000', 'px 23 10': 'ff0000', 'px 24 10': 'ffffff', 'px 45 10': 'ff0000' });

  // ---- round corners
  c('round corners', d('width:40px;height:40px;border-radius:20px;background:#ff0000'), { 'px 0 0': 'ffffff', 'px 39 39': 'ffffff', 'px 20 0': 'ff0000', 'px 0 20': 'ff0000', 'px 20 20': 'ff0000', 'count ff0000 0 0 40 40': function (n) { return n > 1100 && n < 1257; } }, { off: 2 });
  same('radii too big are made smaller', d('width:40px;height:40px;border-radius:999px;background:#f00'), d('width:40px;height:40px;border-radius:50%;background:#f00'));
  c('one corner', d('width:40px;height:40px;border-radius:0 20px 0 0;background:#ff0000'), { 'px 0 0': 'ff0000', 'px 39 0': 'ffffff', 'px 39 39': 'ff0000', 'px 0 39': 'ff0000' });
  c('round border', d('width:30px;height:30px;border:5px solid #0000ff;border-radius:20px;background:#ff0000'), { 'px 0 0': 'ffffff', 'px 20 2': '0000ff', 'px 2 20': '0000ff', 'px 20 20': 'ff0000', 'px 8 8': '0000ff' });
  c('round corners cut the contents', d('width:40px;height:40px;border-radius:20px;overflow:hidden', d('height:40px;background:#ff0000')), { 'px 0 0': 'ffffff', 'px 39 0': 'ffffff', 'px 20 20': 'ff0000' });
  c('round corners cut placed contents', d('position:relative;width:40px;height:40px;border-radius:20px;overflow:hidden', at(0, 0, 40, 40, 'background:#ff0000')), { 'px 0 0': 'ffffff', 'px 39 39': 'ffffff', 'px 20 20': 'ff0000' });
  c('no cut without overflow', d('width:40px;height:40px;border-radius:20px', d('height:40px;background:#ff0000')), { 'px 0 0': 'ff0000' });

  // ---- shadows, outline
  c('hard shadow', at(10, 10, 20, 20, 'box-shadow:5px 5px #ff0000'), { 'px 32 32': 'ff0000', 'px 12 32': 'ffffff', 'px 20 20': 'ffffff', 'count ff0000 0 0 200 100': 400 - 225 });
  c('spread', at(10, 10, 20, 20, 'box-shadow:0 0 0 3px #ff0000'), { 'count ff0000 0 0 200 100': 26 * 26 - 400 });
  c('soft shadow fades', at(50, 30, 40, 40, 'box-shadow:0 0 10px #000;background:#ff0000'), { 'px 49 50': function (v) { return v[0] > 110 && v[0] < 170; }, 'px 42 50': function (v) { return v[0] > 200 && v[0] < 255; }, 'px 38 50': 'ffffff', 'px 50 50': 'ff0000' });
  c('inset shadow', at(10, 10, 20, 20, 'box-shadow:inset 0 0 0 4px #ff0000'), { 'count ff0000 0 0 200 100': 400 - 144, 'px 9 9': 'ffffff' });
  c('first shadow on top', at(10, 10, 20, 20, 'box-shadow:0 0 0 2px #ff0000,0 0 0 4px #0000ff'), { 'px 9 20': 'ff0000', 'px 7 20': '0000ff' });
  same('shadow leaves the page beneath alone', d('background:#8ac;height:100px', at(40, 30, 60, 30, 'box-shadow:0 0 12px #000;border-radius:9px;background:#fff')), d('background:#8ac;height:100px', at(40, 30, 60, 30, 'box-shadow:0 0 12px #000;border-radius:9px') + at(40, 30, 60, 30, 'border-radius:9px;background:#fff')));
  c('outline', at(10, 10, 20, 20, 'outline:2px solid #ff0000;outline-offset:3px'), { 'px 5 20': 'ff0000', 'px 7 20': 'ffffff', 'px 4 4': 'ffffff', 'px 34 34': 'ff0000', 'count ff0000 0 0 200 100': 30 * 30 - 26 * 26 });

  // ---- layers
  c('later is on top', at(0, 0, 20, 20, 'background:#ff0000') + at(10, 0, 20, 20, 'background:#0000ff'), { 'px 15 5': '0000ff' });
  c('z-index', at(0, 0, 20, 20, 'background:#ff0000;z-index:2') + at(10, 0, 20, 20, 'background:#0000ff;z-index:1'), { 'px 15 5': 'ff0000' });
  c('negative z-index under the text flow', d('height:20px;background:#00ff00;width:10px') + at(0, 0, 20, 20, 'background:#ff0000;z-index:-1'), { 'px 5 5': '00ff00', 'px 15 5': 'ff0000' });
  c('stacking contexts keep their insides together', d(ab + 'z-index:1', at(0, 0, 20, 20, 'background:#ff0000;z-index:99')) + d(ab + 'z-index:2', at(0, 0, 10, 10, 'background:#0000ff')), { 'px 5 5': '0000ff', 'px 15 15': 'ff0000' });
  c('no context, no keeping', d(ab, at(0, 0, 20, 20, 'background:#ff0000;z-index:99')) + d(ab + 'z-index:2', at(0, 0, 10, 10, 'background:#0000ff')), { 'px 5 5': 'ff0000' });
  c('floats over blocks, text over floats', d('float:left;width:20px;height:20px;background:#ff0000') + d('height:20px;background:#0000ff'), { 'px 5 5': 'ff0000', 'px 30 5': '0000ff' });
  c('placed over later flow', d('position:relative;height:20px;background:#ff0000') + d('margin-top:-10px;height:20px;background:#0000ff'), { 'px 5 15': 'ff0000', 'px 5 25': '0000ff' });
  c('fixed over scrolled page', d('position:fixed;left:0;top:0;width:10px;height:10px;background:#ff0000') + d('height:500px;background:#0000ff'), { 'px 5 5': 'ff0000', 'px 15 5': '0000ff' }, { size: '200 100 150' });
  c('page scrolled', d('height:100px;background:#ff0000') + d('height:100px;background:#0000ff'), { 'px 5 49': 'ff0000', 'px 5 50': '0000ff' }, { size: '200 100 50' });

  // ---- clipping and scrolling
  c('overflow hidden', d('width:20px;height:20px;overflow:hidden', d('width:100px;height:100px;background:#ff0000')), { 'count ff0000 0 0 200 100': 400 });
  c('overflow cuts at the inner edge of the border', d('width:20px;height:20px;border:2px solid #0000ff;padding:3px;overflow:hidden', d('width:100px;height:100px;background:#ff0000')), { 'px 1 10': '0000ff', 'px 27 10': 'ff0000', 'px 28 10': '0000ff', 'px 3 3': 'ffffff' });
  c('scrolled box', '<div id=s style="width:50px;height:50px;overflow:hidden">' + d('height:100px;background:#ff0000') + d('height:100px;background:#0000ff') + '</div>', { 'px 5 19': 'ff0000', 'px 5 20': '0000ff' }, { set: 'scroll s 0 80' });
  c('fixed boxes escape', d('width:20px;height:20px;overflow:hidden', d('position:absolute;left:50px;top:0;width:10px;height:10px;background:#ff0000')), { 'count ff0000 0 0 200 100': 100 });
  c('scroll bar shows', d('width:50px;height:50px;overflow:auto', d('height:200px')), { 'count ffffff 0 0 50 50': function (n) { return n < 2480 && n > 1900; } });

  // ---- opacity and transforms
  c('opacity', d('opacity:.5;height:20px;background:#000'), { 'px 5 5': '808080' }, { off: 2 });
  c('opacity takes the box as a whole', d('opacity:.5;height:20px;background:#ff0000', d('height:10px;background:#0000ff')), { 'px 5 5': '8080ff', 'px 5 15': 'ff8080' }, { off: 2 });
  c('opacity 0', d('opacity:0;height:20px;background:#000'), { 'count ffffff 0 0 200 100': 20000 });
  same('translate', d('width:30px;height:20px;background:#f00;transform:translate(20px,10px)', 'ab'), at(20, 10, 30, 20, 'background:#f00', 'ab'));
  c('scale of plain boxes', at(20, 20, 20, 20, 'background:#ff0000;transform:scale(2)'), { 'px 11 11': 'ff0000', 'px 48 48': 'ff0000', 'px 8 30': 'ffffff', 'px 30 51': 'ffffff' }, { off: 2 });
  same('right angle', at(20, 30, 40, 20, 'background:linear-gradient(to right,#f00 50%,#00f 50%);transform:rotate(90deg)'), at(30, 20, 20, 40, 'background:linear-gradient(#f00 50%,#00f 50%)'), { off: 2 });
  c('rotated', at(30, 30, 40, 40, 'background:#ff0000;transform:rotate(45deg)'), { 'px 50 50': 'ff0000', 'px 31 31': 'ffffff', 'px 50 24': 'ff0000', 'px 24 50': 'ff0000', 'px 76 50': 'ff0000' });
  same('nested transforms', at(0, 0, 40, 40, 'transform:translate(10px,0)', at(0, 0, 20, 20, 'background:#0a0;transform:translate(5px,7px)')), at(15, 7, 20, 20, 'background:#0a0'));

  // ---- text
  c('text is there and has its colour', '<p style="color:#ff0000">llllllll</p>', { 'count ff0000 0 0 100 20': function (n) { return n > 40; }, 'count ffffff 100 0 100 100': 10000 });
  same('spaces collapse', '<p>a   b\n c</p>', '<p>a b c</p>');
  same('entities and bold', '<p>a<b>b</b></p>', '<p>a<span style="font-weight:bold">&#98;</span></p>');
  same('text-transform', '<p style="text-transform:uppercase">abc</p>', '<p>ABC</p>');
  same('small pieces of text join', '<p>one<span> two</span></p>', '<p>one two</p>');
  same('right', '<p style="text-align:right">abc</p>', d('float:right', 'abc'));
  same('underline by element', '<p><u>abc def</u></p>', '<p><span style="text-decoration:underline">abc def</span></p>');
  c('underline under everything', '<p><span style="color:#ff0000;text-decoration:underline">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></p>', { 'count ff0000 0 0 200 20': function (n) { return n >= 15; } });
  c('decoration colour', '<p><span style="text-decoration:underline #0000ff">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></p>', { 'count 0000ff 0 0 200 20': function (n) { return n >= 15; } });
  same('text shadow without blur', '<p style="text-shadow:0 30px #f00">abc</p>', '<p style="' + ab + 'left:0;top:30px;color:#f00">abc</p><p>abc</p>');
  c('ellipsis', d('width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#ff0000', 'a very long line of text'), { 'count ffffff 61 0 100 20': 2000 });
  c('selection', '<p id=a>hello world</p>', { 'px 2 1': function (v) { return v[2] > v[0]; }, 'px 150 1': 'ffffff' }, { set: 'select a 0 a 5' });
  c('list marker', '<ul style="margin:0;color:#ff0000"><li>x</ul>', { 'count ff0000 20 0 18 20': function (n) { return n > 8; } });

  // ---- replaced elements and controls
  c('picture', '<img src=30x20-ff0000-00ff00 style="display:block">', { 'count ff0000 0 0 200 100': 300, 'count 00ff00 0 0 200 100': 300 });
  c('picture made larger', '<img src=10x10-ff0000 width=50 height=40 style="display:block">', { 'count ff0000 0 0 200 100': 2000 });
  c('picture made smaller', '<img src=40x40-ff0000-0000ff width=20 height=20 style="display:block">', { 'px 5 5': 'ff0000', 'px 15 5': '0000ff' });
  c('object-fit: contain', '<img src=10x10-ff0000 style="display:block;width:60px;height:20px;object-fit:contain">', { 'px 10 10': 'ffffff', 'px 30 10': 'ff0000', 'count ff0000 0 0 200 100': 400 });
  c('object-fit: cover', '<img src=10x10-ff0000 style="display:block;width:60px;height:20px;object-fit:cover">', { 'count ff0000 0 0 200 100': 1200 });
  c('object-fit: none', '<img src=10x10-ff0000 style="display:block;width:60px;height:20px;object-fit:none">', { 'count ff0000 25 5 10 10': 100 });
  c('checkbox: checked is filled', '<input type=checkbox><input type=checkbox checked>', { 'count ffffff 4 0 14 20': function (n) { return n > 100; }, 'count ffffff 26 0 14 20': function (n) { return n < 160; } });
  same('disabled looks different', '<input type=checkbox checked disabled>', '<input type=checkbox checked disabled>');
  same('value from a script', '<input id=a value=x>', '<input value=hello>', { set: 'type a hello' });
  same('password hides', '<input type=password value=abc>', '<input type=password value=xyz>');
  same('submit is a button', '<input type=submit value=Go>', '<input type=button value=Go>');
  same('select shows the chosen one', '<select><option>one<option selected>two</select>', '<select><option selected>two<option>one</select>');
  c('progress', '<progress value=0.5 style="display:block;width:100px"></progress>', { 'px 20 8': function (v) { return v[2] > 150 && v[0] < 120; }, 'px 80 8': function (v) { return v[0] > 180; } });
  c('hr', '<hr style="margin:10px 0">', { 'px 50 10': function (v) { return v[0] < 230; }, 'px 50 14': 'ffffff' });
  c('svg', '<svg width=40 height=40 style="display:block"><rect x=10 y=10 width=20 height=20 fill="#ff0000"/></svg>', { 'count ff0000 0 0 200 100': 400, 'px 9 9': 'ffffff' });
  c('svg view box', '<svg width=40 height=40 viewBox="0 0 10 10" style="display:block"><rect width=5 height=5 fill="#ff0000"/><circle cx=7.5 cy=7.5 r=2.5 fill="#0000ff"/></svg>', { 'count ff0000 0 0 200 100': 400, 'px 30 30': '0000ff', 'px 21 21': 'ffffff' });

  // ---- found with the public layout tests and random pages
  c('order decides what is on top', '<div style="display:flex;width:50px"><div style="order:2;background:#00ff00;width:50px;height:20px;margin-left:-25px"></div><div style="order:1;background:#ff0000;width:25px;height:20px"></div></div>', { 'count ff0000 0 0 200 100': 0, 'count 00ff00 0 0 200 100': 1000 });
  c('see-through span with a block in it', '<span style="opacity:.5"><div style="width:20px;height:20px;background:#000"></div></span>', { 'px 5 5': function (v) { return v[0] > 120 && v[0] < 136; } });
  c('span above its neighbour takes its blocks along', '<div style="position:relative;z-index:1;background:#ff0000;width:20px;height:20px"></div><span style="position:relative;z-index:2;top:-20px"><div style="background:#00ff00;width:20px;height:20px"></div></span>', { 'count ff0000 0 0 200 100': 0, 'count 00ff00 0 0 200 100': 400 });
  same('blocks in a relative span are painted once', '<span style="position:relative"><div>some text</div></span>', '<div>some text</div>');
  c('table with round corners cuts its cells', '<table style="overflow:hidden;border-radius:10px;border-collapse:collapse"><tr><td style="background:#0000ff;padding:0;width:40px;height:40px"></table>', { 'px 0 0': 'ffffff', 'px 20 20': '0000ff', 'px 39 39': 'ffffff' });
  c('caption stands outside of the cut table', '<table style="overflow:hidden;border-spacing:0"><caption style="background:#00ff00;height:10px"></caption><tr><td style="padding:0"><div style="background:#ff0000;width:40px;height:20px;margin-top:-10px"></div></table>', { 'count 00ff00 0 0 200 100': 400, 'count ff0000 0 0 200 100': 400 });
  c('enormous round border', '<div style="width:90000000px;height:90000000px;border:20px double #ff0000;border-radius:50%"></div>', {});
  c('enormous see-through box', '<div style="opacity:.5;width:1e9px;height:1e9px;margin:-99999px;background:#000"></div>', { 'px 50 50': function (v) { return v[0] > 120 && v[0] < 136; } });
};
