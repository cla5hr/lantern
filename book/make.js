#!/usr/bin/env node
'use strict';
// Makes the book: book/text/*.md -> build/book/book.html -> book/lantern-book.pdf, with a Chrome or Edge that is on this computer.
//   node book/make.js [--html]            the text is a small Markdown of its own, see convert()
// Two rounds: after the first, the page numbers are read from the links in the PDF and written into the contents.
var fs = require('fs'), path = require('path'), cp = require('child_process'), L = require('./letters.js'), art = require('./art.js');
var tight = {}, OUT = path.join(__dirname, '../build/book'), PDF = path.join(__dirname, 'lantern-book.pdf'), chapters = [], parts = [];
fs.mkdirSync(OUT, { recursive: true });
function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function file(p) { return 'file:///' + path.join(__dirname, p).replace(/\\/g, '/').replace(/ /g, '%20'); }
function inline(s) {
  var keep = [];
  s = s.replace(/`([^`]+)`/g, function (m, c) { keep.push('<code>' + esc(c) + '</code>'); return '\u0001' + (keep.length - 1) + '\u0002'; });
  function tag(t) { keep.push(t); return '\u0001' + (keep.length - 1) + '\u0002'; }
  s = esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(“"'—])\*([^*\s][^*]*?)\*(?=[\s.,;:!?)”"'—]|$)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\(#([\w-]+)\)/g, function (m, t, id) { return tag('<a class="ref" href="#' + id + '">') + t + tag('</a>'); }).replace(/\{page:([\w-]+)\}/g, function (m, id) { return tag('page <a class="ref pg" href="#' + id + '">000</a>'); })
    .replace(/ -- /g, ' – ').replace(/(\d)x(\d)/g, '$1×$2').replace(/'/g, '’').replace(/(^|[\s(\[])&quot;|(^|[\s(\[–])"/g, '$1$2“').replace(/"/g, '”');
  return s.replace(/\u0001(\d+)\u0002/g, function (m, i) { return keep[i]; });
}
var KEY = { python: 'for in while if elif else def return class from import and or not is None True False with as try except raise lambda yield pass break continue', c: 'int char void return for while if else static struct const unsigned', tallow: 'import struct enum impl fn let var const if else for in while loop return match defer new as null true false break continue self type asm embed', js: 'var let const function return if else for while do switch case break continue new class extends this null true false undefined typeof of in async await' };
function code(lang, lines) {
  var t = esc(lines.join('\n'));
  if (KEY[lang]) {
    var words = new RegExp('\\b(' + KEY[lang].split(' ').join('|') + ')\\b', 'g');
    t = t.split('\n').map(function (l) {
      var parts = l.split(/(\/\/.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/);
      return parts.map(function (p, i) { return i % 2 === 0 ? p.replace(words, '<b>$1</b>').replace(/(^|[^\w#&])(\d[\w.]*)/g, '$1<u>$2</u>') : /^\/\//.test(p) ? '<i>' + p + '</i>' : '<s>' + p + '</s>'; }).join('');
    }).join('\n');
  }
  return '<pre class="' + (lang || 'plain') + '">' + t + '</pre>';
}
var figures = 0;
function convert(src, ch) {
  var ls = src.replace(/\r/g, '').split('\n'), out = [], i = 0, m;
  function para() { var p = []; while (i < ls.length && ls[i].trim() && !/^(#|```|:::|!\[|\||- |\d+\. |@)/.test(ls[i])) p.push(ls[i++]); return p.join(' '); }
  while (i < ls.length) {
    var l = ls[i];
    if (!l.trim()) { i++; continue; }
    if ((m = /^(#{2,3}) (.*?)(?: \{#([\w-]+)\})?$/.exec(l))) { i++; var h = m[1].length; out.push('<h' + h + (m[3] ? ' id="' + m[3] + '"' : '') + '>' + inline(m[2]) + '</h' + h + '>'); continue; }
    if ((m = /^```(\w*)/.exec(l))) { var c = []; i++; while (!/^```/.test(ls[i])) c.push(ls[i++]); i++; out.push(code(m[1], c)); continue; }
    if ((m = /^::: ?(\w+) ?(.*)$/.exec(l))) { var b = [], deep = 1; i++; while (i < ls.length) { if (/^:::$/.test(ls[i]) && --deep === 0) break; b.push(ls[i++]); } i++; out.push('<aside class="' + m[1] + '">' + (m[2] ? '<div class="h4">' + inline(m[2]) + '</div>' : '') + convert(b.join('\n'), ch) + '</aside>'); continue; }
    if (/^!\[/.test(l)) { // one or more pictures in a row: ![name w=60](caption)
      var row = []; while (i < ls.length && (m = /^!\[([^\]]+)\]\((.*)\)$/.exec(ls[i]))) { row.push(m); i++; }
      out.push('<div class="figs">' + row.map(function (m) {
        var a = m[1].split(' '), o = {}; a.slice(1).forEach(function (x) { var y = x.split('='); o[y[0]] = y[1] === undefined ? true : y[1]; });
        var body = a[0].indexOf('art:') === 0 ? art.draw(a[0].slice(4), o) : '<img src="' + file('img/' + a[0] + '.png') + '">';
        return '<figure class="' + (a[0].indexOf('art:') === 0 ? 'art' : 'shot') + (o.wide ? ' wide' : '') + '" style="width:' + (o.w || (row.length > 1 ? Math.floor(100 / row.length) - 2 : 100)) + '%">' + body + (m[2] ? '<figcaption>' + inline(m[2]) + '</figcaption>' : '') + '</figure>';
      }).join('') + '</div>'); continue;
    }
    if (/^\|/.test(l)) {
      var t = []; while (i < ls.length && /^\|/.test(ls[i])) t.push(ls[i++]);
      var rows = t.map(function (r) { return r.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(function (c) { return c.trim().replace(/\\\|/g, '|'); }); }), head = /^[\s:|-]+$/.test(t[1] || '');
      out.push('<table' + ' class="' + (rows[0].length > 3 ? 'many ' : '') + (rows.length < 12 ? 'whole' : '') + '">' + (head ? '<thead>' : '') + rows.map(function (r, k) { if (head && k === 1) return '</thead>'; if (head && k === 0 && !r.join('')) return ''; var e = head && k === 0 ? 'th' : 'td'; return '<tr>' + r.map(function (c) { return '<' + e + '>' + inline(c) + '</' + e + '>'; }).join('') + '</tr>'; }).join('') + '</table>'); continue;
    }
    if (/^- /.test(l) || /^\d+\. /.test(l)) {
      var tag = /^- /.test(l) ? 'ul' : 'ol', it = [], re = tag === 'ul' ? /^- / : /^\d+\. /;
      while (i < ls.length && (re.test(ls[i]) || /^  \S/.test(ls[i]))) { if (re.test(ls[i])) it.push(ls[i].replace(re, '')); else it[it.length - 1] += ' ' + ls[i].trim(); i++; }
      out.push('<' + tag + '>' + it.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</' + tag + '>'); continue;
    }
    if (/^@break/.test(l)) { out.push('<div class="break"></div>'); i++; continue; }
    if (/^@html /.test(l)) { out.push(l.slice(6)); i++; continue; }
    var p = para(); if (!p) { throw new Error('what is this in ' + (ch && ch.id) + ': ' + l); } out.push('<p>' + inline(p) + '</p>');
  }
  return out.join('\n');
}
// ---- chapters ----
fs.readdirSync(path.join(__dirname, 'text')).filter(function (f) { return /\.md$/.test(f); }).sort().forEach(function (f) {
  fs.readFileSync(path.join(__dirname, 'text', f), 'utf8').replace(/\r/g, '').split(/^(?=@(?:part|chapter|plain) )/m).forEach(function (s) {
    var m = /^@(part|chapter|plain) (\S+) (.*)\n(?:> (.*)\n)?([\s\S]*)$/.exec(s); if (!m) { if (s.trim()) throw new Error('text before the first chapter in ' + f); return; }
    if (m[1] === 'part') { var a = m[2].split(':'); parts.push({ id: 'part-' + a[0], n: a[0], art: a[1], title: m[3], lead: m[4] || '', body: m[5] }); chapters.push(parts[parts.length - 1]); }
    else chapters.push({ id: m[2], title: m[3], lead: m[4] || '', body: m[5], n: m[1] === 'chapter' ? chapters.filter(function (c) { return c.chapter; }).length + 1 : 0, chapter: m[1] === 'chapter', plain: m[1] === 'plain' });
  });
});
function title(s, size, w, color, bold) { // in the machine's own letters, and as invisible text for searching and the outline
  var rows = L.wrap(s, size, w), lh = size * 1.16, h = rows.length * lh;
  return '<span class="said">' + esc(s) + '</span><svg class="own" viewBox="0 0 ' + w + ' ' + (h + size * 0.12) + '" style="width:' + w / 10 + 'mm;height:' + (h + size * 0.12) / 10 + 'mm" aria-hidden="true">' + rows.map(function (r, i) { return L.text(r, { size: size, color: color, bold: bold, y: size * 0.82 + i * lh }); }).join('') + '</svg>';
}
function chapter(c) {
  if (!c.chapter && !c.plain) return '<section class="part" id="' + c.id + '" style="background-image:url(' + file('art/' + c.art + '.jpg') + ')"><div class="veil"></div><div class="no">' + title('Part ' + c.n, 60, 1000, '#ffd98a', false) + '</div><h1>' + title(c.title, 150, c.n === '4' ? 1200 : 1500, '#fff6e2', true) + '</h1><p>' + inline(c.lead) + '</p></section>';
  return '<section class="chapter ' + (c.plain ? 'plain ' : '') + (/^app-/.test(c.id) ? 'app ' : '') + 'tight' + (tight[c.id] || 0) + '" id="' + c.id + '" style="page:p-' + c.id + '"><header>' + (c.n ? '<div class="no">' + title(String(c.n), 190, 300, '#d9782d', false) + '</div>' : '') + '<h1>' + title(c.title, 92, 1540, '#1d1930', true) + '</h1>' + (c.lead ? '<p class="lead">' + inline(c.lead) + '</p>' : '') + '</header>\n' + convert(c.body, c) + '</section>';
}
function contents() {
  var h = '<section class="chapter plain" id="contents" style="page:p-contents"><header><h1>' + title('Contents', 92, 1540, '#1d1930', true) + '</h1></header><div class="toc">';
  var back = false;
  chapters.forEach(function (c) {
    if (c.id === 'before') return;
    if (c.plain && !back) { back = true; h += '<a class="tpart" href="#' + c.id + '"><span>At the back</span><b>Lists to look things up</b><em class="pg">000</em></a>'; }
    if (!c.chapter && !c.plain) h += '<a class="tpart" href="#' + c.id + '"><span>Part ' + c.n + '</span><b>' + esc(c.title) + '</b><em class="pg">000</em></a>';
    else h += '<a class="tch" href="#' + c.id + '"><span>' + (c.n || '') + '</span><b>' + esc(c.title) + '</b><i></i><em class="pg">000</em></a>';
  });
  return h + '</div></section>';
}
function css(c) { return '@page p-' + c.id + ' { @bottom-center { content: "' + (c.n ? c.n + '  ·  ' : '') + c.title.replace(/"/g, '\\"') + '"; } }'; }
function build(pages) {
  var cover = '<section class="cover" style="background-image:url(' + file('art/dusk.jpg') + ')"><div class="t">' + title('Lantern', 330, 1900, '#fff6e2', true) + '</div><div class="s">' + title('How to build a whole computer from nothing', 84, 1250, '#ffd98a', false) + '</div><div class="f">' + title('and how this one was built, from A to Z, for people who have never written a line of code', 46, 1000, '#e9d7f2', false) + '</div></section>';
  var before = chapters.filter(function (c) { return c.id === 'before'; })[0], html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Lantern: how to build a whole computer from nothing</title><style>' + fs.readFileSync(path.join(__dirname, 'book.css'), 'utf8') + chapters.concat([{ id: 'contents', title: 'Contents' }]).filter(function (c) { return !c.art; }).map(css).join('\n') + '</style></head><body>' + cover + (before ? chapter(before) : '') + contents() + chapters.filter(function (c) { return c !== before; }).map(chapter).join('\n') + '<section class="back" style="background-image:url(' + file('art/night.jpg') + ')"><div>' + title('The lamp is still on.', 80, 1500, '#ffd98a', false) + '</div></section></body></html>';
  if (pages) html = html.replace(/(<a class="(?:tpart|tch|ref pg)" href="#([\w-]+)"[^>]*>)([\s\S]*?)000/g, function (m, a, id, mid) { if (!pages[id]) { if (process.env.DRAFT) return m; throw new Error('no page for ' + id); } return a + mid + pages[id]; });
  fs.writeFileSync(path.join(OUT, 'book.html'), html); return html;
}
function browser() { return [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(function (f) { return f && fs.existsSync(f); })[0]; }
function nap(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
// Chrome sometimes needs minutes to leave after its work is done, and sometimes it never begins. So it is the file that counts: whole, and no longer growing.
// If there is none after a minute, another Chrome gets the task, each with a profile of its own.
function print(to) {
  for (var go = 0; go < 6; go++) {
    var dir = path.join(OUT, 'profile-' + process.pid + '-' + (print.n = (print.n || 0) + 1)), size = 0, end = Date.now() + 60000 + go * 30000, b; fs.rmSync(to, { force: true });
    var p = cp.spawn(browser(), ['--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--disable-sync', '--disable-component-update', '--disable-background-networking', '--user-data-dir=' + dir, '--no-pdf-header-footer', '--generate-pdf-document-outline', '--virtual-time-budget=20000', '--print-to-pdf=' + to, 'file:///' + path.join(OUT, 'book.html').replace(/\\/g, '/')], { stdio: 'ignore' }), done = false;
    while (!done && Date.now() < end) { nap(400); b = fs.existsSync(to) ? fs.readFileSync(to) : Buffer.alloc(0); done = b.length > 0 && b.length === size && b.slice(-16).toString('latin1').indexOf('%%EOF') >= 0; size = b.length; }
    p.kill(); nap(1000); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { }          // what is still in use goes with the next build
    if (done) return;
  }
  throw new Error('the browser made no PDF');
}
fs.readdirSync(OUT).forEach(function (n) { if (/^profile/.test(n)) try { fs.rmSync(path.join(OUT, n), { recursive: true, force: true }); } catch (e) { } });
build(null); if (process.argv[2] === '--html') process.exit();
var first = path.join(OUT, 'first.pdf'), pages, round, order = chapters.map(function (c) { return c.id; }), given = {}, MEMO = path.join(OUT, 'tight.json'), memo = {};
try { memo = JSON.parse(fs.readFileSync(MEMO, 'utf8')); } catch (e) { }
function sum(c) { return require('crypto').createHash('md5').update(c.body).digest('hex'); }
chapters.forEach(function (c) { var o = memo[c.id]; if (o && o[0] === sum(c)) { tight[c.id] = o[1]; if (o[2]) given[c.id] = 1; } }); build(null);
for (round = 0; round < 8; round++) { // a chapter that ends with a few lines on a page of their own is set a little tighter, until it fits; if it never does, it stays as it was
  print(first); pages = JSON.parse(cp.execFileSync('python', [path.join(__dirname, 'pages.py'), first], { encoding: 'utf8' }));
  var again = [];
  chapters.forEach(function (c, i) {
    if (c.art || given[c.id]) return; var next = order[i + 1], last = (c.id === 'before' ? pages.contents : next ? pages[next] : pages._count) - 1, fill = pages._fill[last - 1];
    if (last === pages[c.id] || fill >= 0.36) return;
    if ((tight[c.id] || 0) < 5) tight[c.id] = (tight[c.id] || 0) + 1; else { tight[c.id] = 0; given[c.id] = 1; }
    again.push(c.id);
  });
  if (!again.length) break; build(null);
}
chapters.forEach(function (c) { if (!c.art) memo[c.id] = [sum(c), tight[c.id] || 0, given[c.id] || 0]; }); fs.writeFileSync(MEMO, JSON.stringify(memo));
build(pages); print(PDF);
console.log(pages._count + ' pages, ' + Math.round(fs.statSync(PDF).size / 1024 / 102.4) / 10 + ' MB, ' + (round + 2) + ' rounds, tighter: ' + JSON.stringify(tight));
