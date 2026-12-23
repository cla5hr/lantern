'use strict';
// Random pages with random styles, the same for the same number: page(n); styles(n): n style attributes.
var seed = 1;
function rnd(n) { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 1) % n; }
function pick(a) { return a[rnd(a.length)]; }
function len() { return pick(['0', '1px', '7px', '20px', '50px', '120px', '-10px', '33.3px', '10%', '50%', '100%', '200%', '1em', '2em', 'auto', 'auto', '30vw', '1e9px', 'calc(50% - 20px)', '.4px', 'min-content', 'max-content']); }
function pos() { return len().replace('-', '').replace('auto', '3px').replace(/m(in|ax)content/, '40px'); }
function colour() { return pick(['red', '#08c', '#0f08', 'transparent', 'rgba(20,40,60,.5)', '#fff', 'black', 'gold']); }
var props = [
  function () { return 'display:' + pick(['block', 'inline', 'inline-block', 'flex', 'inline-flex', 'grid', 'inline-grid', 'table', 'inline-table', 'table-row', 'table-cell', 'table-row-group', 'table-caption', 'table-column', 'list-item', 'contents', 'flow-root', 'none', '-webkit-box']); },
  function () { return 'position:' + pick(['relative', 'absolute', 'fixed', 'sticky', 'static']) + ';' + pick(['left', 'right', 'top', 'bottom', 'inset']) + ':' + len(); },
  function () { return 'float:' + pick(['left', 'right', 'none']); }, function () { return 'clear:' + pick(['left', 'right', 'both']); },
  function () { return pick(['width', 'height', 'min-width', 'max-width', 'min-height', 'max-height']) + ':' + len(); },
  function () { return pick(['margin', 'margin-top', 'margin-bottom', 'margin-left']) + ':' + len(); }, function () { return pick(['padding', 'padding-top', 'padding-left']) + ':' + pos(); },
  function () { return 'border:' + pick(['1px', '3px', '8px', '.5px', '40px']) + ' ' + pick(['solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'inset', 'outset']) + ' ' + colour(); },
  function () { return 'border-radius:' + pos() + pick(['', ' 3px', ' 0 50%', '/9px']); }, function () { return 'border-left:' + pos().replace('%', 'px') + ' solid ' + colour(); },
  function () { return 'background:' + pick([colour(), 'linear-gradient(' + pick(['', '45deg,', 'to top left,']) + colour() + ',' + colour() + ')', 'radial-gradient(' + colour() + ',' + colour() + ' 30%,' + colour() + ')', 'url(9x7-ff0000-00ff0080)' + pick(['', ' no-repeat', ' center/cover', ' right bottom/50% auto repeat-x'])]); },
  function () { return 'box-shadow:' + pick(['', 'inset ']) + pick(['0 0 ', '3px 5px ', '-20px 9px ']) + pick(['0 ', '4px ', '30px ', '200px ']) + pick(['', '5px ', '-8px ']) + colour(); },
  function () { return 'overflow:' + pick(['hidden', 'auto', 'scroll', 'visible', 'hidden visible', 'clip']); },
  function () { return 'opacity:' + pick(['0', '.5', '.9', '1']); }, function () { return 'z-index:' + pick(['-1', '0', '1', '5', 'auto']); },
  function () { return 'transform:' + pick(['rotate(30deg)', 'scale(.5)', 'scale(3)', 'translate(20px,-50%)', 'rotate(90deg) scale(.7)', 'scale(0)', 'translateX(1e6px)', 'none']); },
  function () { return 'white-space:' + pick(['pre', 'nowrap', 'pre-wrap', 'pre-line', 'normal']); }, function () { return 'text-align:' + pick(['left', 'right', 'center', 'justify', 'start', 'end']); },
  function () { return 'vertical-align:' + pick(['top', 'bottom', 'middle', 'super', 'sub', '10px', '-50%', 'baseline', 'text-top', 'text-bottom']); },
  function () { return 'font:' + pick(['italic ', 'bold ', '']) + pick(['5px', '12px', '16px', '40px', '0', '1px', '90px']) + pick(['', '/1', '/0', '/3', '/200%']) + ' ' + pick(['serif', 'monospace']); },
  function () { return pick(['letter-spacing', 'text-indent', 'word-spacing']) + ':' + len(); }, function () { return pick(['overflow-wrap:anywhere', 'word-break:break-all', 'text-overflow:ellipsis', 'line-clamp:2', '-webkit-line-clamp:1']); },
  function () { return 'flex:' + pick(['1', '0 0 auto', '2 1 0', 'none', '1 1 30%', '0 1 200px']); }, function () { return 'flex-flow:' + pick(['row', 'column', 'row-reverse', 'column-reverse']) + ' ' + pick(['wrap', 'nowrap', 'wrap-reverse']); },
  function () { return pick(['justify-content', 'align-items', 'align-content', 'align-self', 'justify-items', 'justify-self', 'place-items']) + ':' + pick(['center', 'start', 'end', 'stretch', 'space-between', 'space-around', 'space-evenly', 'baseline', 'flex-end']); },
  function () { return 'gap:' + pos(); }, function () { return 'order:' + (rnd(5) - 2); },
  function () { return 'grid-template-' + pick(['columns', 'rows']) + ':' + pick(['1fr 2fr', '50px auto', 'repeat(3,1fr)', 'repeat(auto-fill,minmax(40px,1fr))', 'repeat(auto-fit,60px)', 'minmax(0,1fr) min-content', '10% 90%', '1e9fr 1px', 'none', 'repeat(200,1px)']); },
  function () { return 'grid-' + pick(['column', 'row']) + ':' + pick(['1', '2 / 4', 'span 3', '-1', '1 / -1', '5 / 2', 'span 900', '300']); }, function () { return 'grid-auto-flow:' + pick(['row', 'column', 'dense', 'column dense']); },
  function () { return 'grid-auto-' + pick(['rows', 'columns']) + ':' + pick(['40px', '1fr', 'minmax(10px,auto)', 'min-content']); }, function () { return 'aspect-ratio:' + pick(['1', '16/9', '.01', '100']); },
  function () { return 'box-sizing:' + pick(['border-box', 'content-box']); }, function () { return 'table-layout:fixed;border-collapse:' + pick(['collapse', 'separate']) + ';border-spacing:' + pos().replace('%', 'px'); },
  function () { return 'list-style:' + pick(['disc', 'decimal', 'lower-roman', 'upper-alpha inside', 'square inside', 'none']); }, function () { return 'text-decoration:' + pick(['underline', 'line-through', 'overline red']); },
  function () { return 'outline:' + pick(['1px', '5px']) + ' solid ' + colour() + ';outline-offset:' + pick(['0', '4px', '-9px']); }, function () { return 'visibility:' + pick(['hidden', 'visible', 'collapse']); }, function () { return 'text-shadow:1px 2px ' + pick(['0', '3px']) + ' ' + colour(); },
  function () { return 'object-fit:' + pick(['cover', 'contain', 'none', 'scale-down']); }, function () { return 'text-transform:' + pick(['uppercase', 'capitalize', 'lowercase']); },
  function () { return pick(['columns:2', 'columns:3', 'columns:40px', 'columns:50px 2;column-rule:2px solid red', 'columns:2;height:60px', 'columns:3;column-fill:auto;height:50px', 'column-span:all', 'break-before:column', 'break-inside:avoid', 'column-gap:0']); },
  function () { return pick(['columns:2', 'columns:3 30px', 'direction:rtl', 'direction:ltr', 'unicode-bidi:isolate', 'unicode-bidi:bidi-override;direction:rtl', 'unicode-bidi:plaintext']); },
  function () { return 'display:grid;' + pick(['grid-template-columns:subgrid;grid-column:span 2', 'grid-template-rows:subgrid;grid-row:span 3', 'grid-template:subgrid/subgrid;grid-area:span 2/span 2', 'grid-template-columns:20px 30px 1fr', 'grid-template-columns:1fr 1fr;align-items:baseline', 'grid-column:-5']); },
  function () { return pick(['writing-mode:vertical-rl', 'writing-mode:vertical-lr', 'writing-mode:horizontal-tb', 'writing-mode:sideways-lr', 'writing-mode:sideways-rl', 'color:#333', 'color:#335']); },
  function () { return pick(['text-wrap:balance', 'text-align-last:justify', 'text-align-last:right', 'hyphens:none', 'tab-size:3', 'box-decoration-break:clone', 'contain:size', 'contain:size;contain-intrinsic-size:30px 20px', 'contain:layout paint', 'flex-wrap:balance']); }
];
var tags = ['div', 'div', 'div', 'span', 'span', 'p', 'b', 'a', 'ul', 'ol', 'li', 'table', 'tr', 'td', 'th', 'tbody', 'caption', 'button', 'fieldset', 'legend', 'details', 'summary', 'h2', 'pre', 'blockquote', 'center', 'label', 'sup', 'q', 'i'];
var voids = ['<br>', '<wbr>', '<hr>', '<img src=20x10-0000ff-ffff00>', '<img src=none alt="no picture">', '<img>', '<input value=text>', '<input type=checkbox checked>', '<input type=radio>', '<input type=range value=70>', '<input type=color>', '<input type=file>', '<progress value=.3></progress>', '<meter value=.6></meter>',
  '<select><option>one<option selected>two</select>', '<select multiple size=3><option>a<option selected>b<option>c<option>d</select>', '<textarea>some\nlines of text that go on</textarea>', '<canvas width=20 height=20></canvas>', '<svg width=30 height=20 viewBox="0 0 3 2"><path d="M0 0l3 2h-3z" fill="green"/></svg>', '<iframe></iframe>'];
var words = ['a', 'lamp', 'under', 'the', 'harbour', 'extraordinarilylongwordwithoutanyspace', '\u00e9t\u00e9', '\u65e5\u672c\u8a9e', '\u00ad', '\u00a0', '-', '...', '&lt;x&gt;', '\t', '\n', '\u200b', '\ud83d\ude42', '\u05d0\u05d1\u05d2', '\u0628\u064a\u062a', '(\u05d3 12)'];
function style() { var s = []; for (var i = rnd(5); i > 0; i--) s.push(pick(props)()); return s.join(';'); }
function tree(depth) {
  var o = '';
  for (var i = 1 + rnd(5); i > 0; i--) {
    var k = rnd(10);
    if (k < 3 || depth > 7) { for (var j = rnd(9); j >= 0; j--) o += pick(words) + pick([' ', ' ', ' ', '']); }
    else if (k === 3) o += pick(voids).replace(/^<(\w+)/, function (m) { return m + ' style="' + style().replace(/"/g, '') + '"'; });
    else { var t = pick(tags); o += '<' + t + (rnd(9) ? '' : ' class=c') + (rnd(12) ? '' : pick([' colspan=3', ' rowspan=2', ' open', ' dir=rtl'])) + ' style="' + style() + '">' + tree(depth + 1) + '</' + t + '>'; }
  }
  return o;
}
function page(s) { seed = s * 7919 + 13; for (var i = 0; i < 9; i++) rnd(2); return '<!doctype html><style>' + (rnd(3) ? '' : 'p::first-letter,td::first-letter{' + style() + '}') + (rnd(3) ? '' : 'div::first-line{' + style() + '}') + '.c::before{content:"x' + pick(['', '\\a y']) + '";' + style() + '}.c::after{content:"";' + style() + '}</style><body style="' + style() + '">' + tree(0); }
function styles(n) { seed = n * 31 + 7; var o = []; while (n--) o.push(style() || 'color:red'); return o; }
module.exports = { page: page, styles: styles };
