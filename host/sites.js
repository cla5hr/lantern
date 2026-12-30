'use strict';
// The programs behind some sites of the built-in internet: search, shop, guest book, test card.
// Everything else is plain files in web/. programs[host](q, t) gets a request
//   q {method, path, target, query, args, form, headers, cookies, body, host}
// and the tools of net.js (t.text, t.fill, t.recall, t.keep, t.escape …); it returns an answer
//   {status, type, body, headers, …} or null, which means: look for a file.
// Old-fashioned JavaScript only: this runs in Moth too.
var programs = {};
var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function two(n) { return (n < 10 ? '0' : '') + n; }
function dateText(d) { return DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
function decoded(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
function go(to, headers) { return { status: 303, headers: [['Location', to]].concat(headers || []), body: 'See ' + to }; }

// What Moth's start page says about real web sites: whether they can be reached from here depends on what is around the page (net.js).
var OUTSIDE = 'Real web sites work here, too: type an address at the top. Nobody out there is asked for anything before you do.';
var INSIDE = 'Real web sites can\u2019t be reached from here, because browsers don\u2019t let a page open lines to them. <a href="http://almanac.example/network.html#outside">What reaches them</a>';

// Values every page may use as {{name}}.
function values(q, t) {
  var d = t.now(), key = 'visits', all, n, i, v = { today: dateText(d), year: String(d.getFullYear()), time: two(d.getHours()) + ':' + two(d.getMinutes()), host: q.host, outside: t.outside ? OUTSIDE : INSIDE };
  if (q.host === 'lodgings.example' && (/\/$/.test(q.path) ? t.files.isDir('/' + q.host + q.path.slice(0, -1)) : /\.html$/.test(q.path) && t.files.read('/' + q.host + q.path))) { // the visitor counters of the home pages
    all = t.recall(key, {}); all[q.path] = (all[q.path] || 0) + 1; t.keep(key, all);
    for (n = 0, i = 0; i < q.path.length; i++) n = (n * 31 + q.path.charCodeAt(i)) % 41000;
    v.visits = String(1000 + n + all[q.path]);
  }
  return v;
}

// ---- Wickfinder: search ---------------------------------------------------------------------------
var index = null;
function strip(html) {
  return html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|nav|header|footer)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?(p|h[1-6]|li|dt|dd|div|ul|ol|table|tr)\b[^>]*>/gi, '\u0001').replace(/<[^>]*>/g, ' ').replace(/(\w)\s*\u0001/g, '$1. ').replace(/\u0001/g, ' ')      // a headline has no full stop of its own
    .replace(/\{\{\w+\}\}/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&mdash;/g, '\u2014').replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&').replace(/\s+/g, ' ');
}
function words(s) { return s.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').split(' ').filter(function (w) { return w.length > 0; }); }
function stem(w) { return w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w; }
function addPage(url, title, about, body) {
  var p = { url: url, title: title, text: about + (about ? ' ' : '') + body, n: {} }, all = words(body + ' ' + about), i, w;
  function count(w, by) { w = 'w' + stem(w); p.n[w] = (p.n[w] || 0) + by; }
  for (i = 0; i < all.length; i++) count(all[i], 1);
  i = Math.max(title.lastIndexOf(' \u2014 '), title.lastIndexOf(' - ')); // the name of the site, on all its pages, says little about this one
  w = words(i > 0 ? title.slice(i) : ''); if (i > 0) title = title.slice(0, i);
  for (i = 0; i < w.length; i++) count(w[i], 1);
  w = words(title); for (i = 0; i < w.length; i++) count(w[i], 12);
  w = words(url.slice(7)); for (i = 0; i < w.length; i++) count(w[i], 6);
  p.size = Math.sqrt(all.length + 80); p.about = about; index.push(p);
}
function buildIndex(t) {
  var list = t.files.list(), i, m, html, title, about;
  function read(url, html) {
    title = /<title>([\s\S]*?)<\/title>/i.exec(html); about = /<meta name="?description"? content="([^"]*)"/i.exec(html);
    addPage(url, title ? strip(title[1]) : url, about ? strip(about[1]) : '', strip(html.replace(/<title>[\s\S]*?<\/title>/i, '')));
  }
  index = [];
  for (i = 0; i < list.length; i++) {
    m = /^\/([^\/]+)(\/.*)\.html$/.exec(list[i]);
    if (!m || /\/_/.test(m[2])) continue;
    html = t.text(list[i]);
    if (/<meta name="?robots"?[^>]*noindex/i.test(html)) continue;
    read('http://' + m[1] + (/\/index$/.test(m[2]) ? m[2].slice(0, -5) : m[2] + '.html'), t.fill(m[1], html, {}));
  }
  [['commonbook.example', '/'], ['longtable.example', '/'], ['longtable.example', '/talk', 1], ['longtable.example', '/talk', 2], ['longtable.example', '/talk', 3], ['longtable.example', '/talk', 4], ['oddlamp.example', '/']].forEach(function (p) { // pages that programs make
    var a = programs[p[0]]({ method: 'GET', path: p[1], args: p[2] ? { id: String(p[2]) } : {}, form: {}, cookies: {}, headers: {}, host: p[0] }, t);
    if (a && a.status !== 404) read('http://' + p[0] + p[1] + (p[2] ? '?id=' + p[2] : ''), a.body);
  });
  stock(t).forEach(function (s) { addPage('http://oddlamp.example/item?id=' + s.id, s.name + ' \u2014 Odd Lamp & Sundry', s.line + '.', s.text); });
}
function find(t, query) {
  if (!index) buildIndex(t);
  var want = words(query).map(stem), out = [], seen = {}, df = {}, i, k, s, hits, p;
  want = want.filter(function (w) { if (seen['w' + w]) return false; seen['w' + w] = true; return true; });
  for (k = 0; k < want.length; k++) { df[k] = 0; for (i = 0; i < index.length; i++) if (index[i].n['w' + want[k]]) df[k]++; }
  for (i = 0; i < index.length; i++) {
    p = index[i]; s = 0; hits = 0;
    for (k = 0; k < want.length; k++) if (p.n['w' + want[k]]) { hits++; s += (1 + Math.log(p.n['w' + want[k]])) * Math.log(1 + index.length / df[k]); }
    if (hits) out.push({ page: p, score: s * (hits / want.length) * (hits / want.length) * (10 / p.size + 0.5) });
  }
  out.sort(function (a, b) { return b.score - a.score; });
  return { list: out, want: want };
}
function snippet(t, text, want) { // some words around the first hit, hits in bold
  var parts = text.split(' '), at = -1, i, from, out = [];
  function hit(w) { w = words(w); for (var j = 0; j < w.length; j++) if (want.indexOf(stem(w[j])) >= 0) return true; return false; }
  for (i = 0; i < parts.length && at < 0; i++) if (hit(parts[i])) at = i;
  from = Math.max(0, at - 9);
  for (i = from; i < Math.min(parts.length, from + 34); i++) out.push(hit(parts[i]) ? '<b>' + t.escape(parts[i]) + '</b>' : t.escape(parts[i]));
  return (from > 0 ? '\u2026 ' : '') + out.join(' ') + (from + 34 < parts.length ? ' \u2026' : '');
}
programs['wickfinder.example'] = function (q, t) {
  var r, o = [], i, p, page, per = 8, query, from, n;
  if (q.path === '/lucky') { if (!index) buildIndex(t); return go(index[Math.floor(t.random() * index.length)].url); }
  if (q.path !== '/search') return null;
  query = (q.args.q || '').slice(0, 200);
  if (!words(query).length) return go('/');
  r = find(t, query); page = Math.max(1, parseInt(q.args.page || '1', 10) || 1); from = (page - 1) * per; n = r.list.length;
  o.push('<p class="count">' + (n ? n + (n === 1 ? ' page mentions' : ' pages mention') + ' this, out of ' + index.length + ' that Wickfinder has read.' : 'Wickfinder has read ' + index.length + ' pages and none of them mentions this.') + '</p>');
  if (/^(what is )?the answer/i.test(query)) o.push('<p class="tip">You may be thinking of 42. Wickfinder suggests a nap instead.</p>');
  for (i = from; i < Math.min(n, from + per); i++) {
    p = r.list[i].page;
    o.push('<div class="hit"><a href="' + t.escape(p.url) + '">' + t.escape(p.title) + '</a><div class="where">' + t.escape(p.url.slice(7)) + '</div><p>' + snippet(t, p.text, r.want) + '</p></div>');
  }
  if (!n) o.push('<div class="tip"><b>Things that have worked for others</b><ul><li>Use fewer words. Moths rarely need more than two.</li><li>Try <a href="/search?q=soup">soup</a>, <a href="/search?q=register">register</a> or <a href="/search?q=umbrella">umbrella</a>.</li><li>Take a <a href="/lucky">random page</a> and see where it leads.</li></ul></div>');
  if (n > per) {
    o.push('<p class="pages">');
    for (i = 1; i <= Math.ceil(n / per); i++) o.push(i === page ? '<b>' + i + '</b> ' : '<a href="/search?q=' + encodeURIComponent(query) + '&amp;page=' + i + '">' + i + '</a> ');
    o.push('</p>');
  }
  return { body: t.fill(q.host, t.text('/wickfinder.example/_results.html') || '{{results}}', { query: t.escape(query), results: o.join('\n'), year: String(t.now().getFullYear()) }) };
};

// ---- Odd Lamp & Sundry: a shop ----------------------------------------------------------------------
// The basket lives in a cookie: "id.count_id.count".
var goods = null;
function stock(t) { if (!goods) goods = JSON.parse(t.text('/oddlamp.example/_stock.json') || '[]'); return goods; }
function money(n) { return Math.floor(n / 100) + '.' + two(n % 100) + ' lm'; }
function basket(q) {
  var out = [], parts = (q.cookies.basket || '').split('_'), i, m;
  for (i = 0; i < parts.length; i++) { m = /^([a-z0-9-]+)\.(\d{1,3})$/.exec(parts[i]); if (m && +m[2] > 0) out.push([m[1], +m[2]]); }
  return out;
}
function basketCookie(b) { return ['Set-Cookie', b.length ? 'basket=' + b.map(function (x) { return x[0] + '.' + x[1]; }).join('_') + '; Path=/; Max-Age=604800; HttpOnly' : 'basket=; Path=/; Max-Age=0']; }
programs['oddlamp.example'] = function (q, t) {
  var all = stock(t), b = basket(q), o = [], i, k, s, sum = 0, count = 0, id, n, f, miss, name;
  function item(id) { for (var j = 0; j < all.length; j++) if (all[j].id === id) return all[j]; return null; }
  function page(title, html, more) {
    var a = { title: title, body: html, count: String(count), items: count === 1 ? 'thing' : 'things', year: String(t.now().getFullYear()), q: t.escape(q.args.find || '') }, x;
    x = { body: t.fill(q.host, t.text('/oddlamp.example/_frame.html') || '{{body}}', a) }; for (var j in more || {}) x[j] = more[j]; return x;
  }
  function card(s) { return '<div class="card"><a href="/item?id=' + s.id + '"><img src="/pic/' + s.id + '.png" width="120" height="120" alt=""><span class="name">' + t.escape(s.name) + '</span></a><span class="line">' + t.escape(s.line) + '</span><span class="price">' + money(s.price) + '</span></div>'; }
  for (i = 0; i < b.length; i++) { s = item(b[i][0]); if (s) { sum += s.price * b[i][1]; count += b[i][1]; } }
  if (q.path === '/') {
    k = q.args.kind || ''; f = words(q.args.find || '').map(stem); n = 0;
    if (!k && !f.length) o.push('<div class="hero"><h1>Lamps with opinions.</h1><p>And everything else a night might need. Delivered by hand, by someone who knows the way in the dark.</p></div>');
    for (i = 0; i < all.length; i++) {
      s = all[i]; if (k && s.kind !== k) continue;
      if (f.length) { miss = words(s.name + ' ' + s.line + ' ' + s.text).map(stem); if (f.some(function (w) { return miss.indexOf(w) < 0; })) continue; }
      if (!n) o.push('<div class="shelf">'); n++; o.push(card(s));
    }
    o.push(n ? '</div>' : '<h1>Nothing like that on the shelves.</h1><p>We looked behind the curtain too. <a href="/">See everything we have</a>.');
    return page(k ? k.charAt(0).toUpperCase() + k.slice(1).replace(/[^a-z]/g, '') : 'Lamps with opinions', o.join('\n'));
  }
  if (q.path === '/item') {
    s = item(q.args.id || ''); if (!s) return page('Sold, lost or imaginary', '<h1>We have never had that.</h1><p>Or we have, and it wandered off. <a href="/">Back to the shelves</a>.', { status: 404 });
    o.push('<div class="item"><img src="/pic/' + s.id + '.png" width="240" height="240" alt=""><div><h1>' + t.escape(s.name) + '</h1><p class="line">' + t.escape(s.line) + '</p><p>' + t.escape(s.text) + '</p><table class="facts">');
    for (k in s.facts) o.push('<tr><th>' + t.escape(k) + '<td>' + t.escape(s.facts[k]));
    o.push('</table><form action="/basket" method="post"><input type="hidden" name="add" value="' + s.id + '"><span class="price big">' + money(s.price) + '</span> <label>How many? <select name="n"><option>1<option>2<option>3<option>4<option>5</select></label> <button>Into the basket</button></form></div></div><h2>People who could not sleep also bought</h2><div class="shelf">');
    k = all.indexOf(s); for (i = 1; i <= 3; i++) o.push(card(all[(k + i * 3) % all.length]));
    return page(t.escape(s.name), o.join('') + '</div>');
  }
  if (q.path === '/basket' && q.method === 'POST') {
    f = q.form;
    if (f.add && item(f.add)) { n = Math.max(1, Math.min(20, parseInt(f.n, 10) || 1)); for (i = 0; i < b.length && b[i][0] !== f.add; i++); if (i < b.length) b[i][1] = Math.min(99, b[i][1] + n); else b.push([f.add, n]); }
    else for (i = 0; i < b.length; i++) { k = f['n-' + b[i][0]]; if (k !== undefined) b[i][1] = Math.max(0, Math.min(99, parseInt(k, 10) || 0)); if (f['drop-' + b[i][0]] !== undefined) b[i][1] = 0; }
    return go('/basket', [basketCookie(b.filter(function (x) { return x[1] > 0; }))]);
  }
  if (q.path === '/basket') {
    if (!count) return page('Your basket', '<h1>Your basket is empty.</h1><p>It is a good basket, though. Wicker, slightly squeaky. <a href="/">Put something in it</a>.');
    o.push('<h1>Your basket</h1><form action="/basket" method="post"><table class="basket"><tr><th>Thing<th>Each<th>How many<th>Together<th>');
    for (i = 0; i < b.length; i++) { s = item(b[i][0]); if (s) o.push('<tr><td><a href="/item?id=' + s.id + '">' + t.escape(s.name) + '</a><td>' + money(s.price) + '<td><input name="n-' + s.id + '" value="' + b[i][1] + '" size="3"><td>' + money(s.price * b[i][1]) + '<td><button name="drop-' + s.id + '" value="1">Put back</button>'); }
    o.push('<tr class="sum"><td colspan="3">Everything<td>' + money(sum) + '<td></table><p><button>Count again</button> <a class="strong" href="/checkout">Take it to the counter</a></form>');
    return page('Your basket', o.join(''));
  }
  if (q.path === '/checkout') {
    if (!count) return go('/basket');
    f = q.form; miss = [];
    if (q.method === 'POST') {
      if (!(f.name || '').replace(/\s/g, '')) miss.push('Tell us what to call out in the dark: a name, any name.');
      if (!(f.where || '').replace(/\s/g, '')) miss.push('We need to know which window to knock on.');
      if (f.owl !== 'yes') miss.push('Please agree to be looked at by the owl. The owl insists.');
      if (!miss.length) {
        name = t.recall('orders', 0) + 1; t.keep('orders', name);
        return page('Thank you', '<h1>Thank you, ' + t.escape(f.name.slice(0, 60)) + '.</h1><p>Order number <b>' + (7000 + name) + '</b>: ' + count + ' ' + (count === 1 ? 'thing' : 'things') + ' for ' + money(sum) + ', coming ' + ({ foot: 'on foot', owl: 'by owl', raft: 'by raft' }[f.how] || 'somehow') + '.</p><p>No money has changed hands, because this shop, the owl and the raft exist only inside your computer. The lamps are sorry about that. They would have liked you.</p>' + (f.note ? '<p>We will also remember this: <i>' + t.escape(f.note.slice(0, 300)) + '</i></p>' : '') + '<p><a href="/">Back to the shelves</a>', { headers: [basketCookie([])] });
      }
    }
    if (miss.length) { o.push('<div class="oops"><b>Almost.</b><ul>'); for (i = 0; i < miss.length; i++) o.push('<li>' + miss[i]); o.push('</ul></div>'); }
    o.push('<h1>At the counter</h1><p>' + count + ' ' + (count === 1 ? 'thing' : 'things') + ', together ' + money(sum) + '. Nothing here is real: invent whatever you like.</p><form class="counter" action="/checkout" method="post"><p><label>Name<br><input name="name" size="30" value="' + t.escape(f.name || '') + '"></label><p><label>Which window should we knock on?<br><input name="where" size="40" placeholder="third from the left, above the bakery" value="' + t.escape(f.where || '') + '"></label><fieldset><legend>How should it come?</legend>');
    [['foot', 'On foot, whistling'], ['owl', 'By owl (nothing heavier than a kettle)'], ['raft', 'By raft, where there is a canal']].forEach(function (h) { o.push('<label><input type="radio" name="how" value="' + h[0] + '"' + ((f.how || 'foot') === h[0] ? ' checked' : '') + '> ' + h[1] + '</label><br>'); });
    o.push('</fieldset><p><label>Anything we should know?<br><textarea name="note" rows="3" cols="44">' + t.escape(f.note || '') + '</textarea></label><p><label><input type="checkbox" name="owl" value="yes"' + (f.owl === 'yes' ? ' checked' : '') + '> I agree to be looked at by the owl</label><p><button class="strong">Ring the bell</button> <a href="/basket">Back to the basket</a></form>');
    return page('At the counter', o.join(''));
  }
  return null;
};

// ---- The Common Book: a guest book --------------------------------------------------------------------
programs['commonbook.example'] = function (q, t) {
  var list = t.recall('book', null), o = [], i, e, d, per = 6, page, pages, f, miss = '', name, text;
  if (!list) list = JSON.parse(t.text('/commonbook.example/_first.json') || '[]');
  if (q.path === '/sign' && q.method === 'POST') {
    name = (q.form.name || '').replace(/\s+/g, ' ').replace(/^ | $/g, '').slice(0, 40); text = (q.form.text || '').replace(/\r/g, '').replace(/^\s+|\s+$/g, '').slice(0, 1000);
    if (q.form.website) return go('/'); // a trap for robots: people never see this field
    if (!text) miss = 'An empty page is a fine thing, but the book has plenty of those already.';
    else {
      d = t.now(); list = list.slice(); list.push({ name: name || 'Somebody', from: (q.form.from || '').slice(0, 40), ink: /^(black|blue|green|plum|rust)$/.test(q.form.ink) ? q.form.ink : 'black', text: text, when: d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ', ' + two(d.getHours()) + ':' + two(d.getMinutes()) });
      if (list.length > 200) list = list.slice(list.length - 200);
      t.keep('book', list);
      return go('/?thanks=1', [['Set-Cookie', 'penname=' + encodeURIComponent(name) + '; Path=/; Max-Age=31536000']]);
    }
  } else if (q.path !== '/' && q.path !== '/index.html') return null;
  pages = Math.max(1, Math.ceil(list.length / per)); page = Math.max(1, Math.min(pages, parseInt(q.args.page || '1', 10) || 1)); f = q.form;
  for (i = list.length - 1 - (page - 1) * per; i >= 0 && i > list.length - 1 - page * per; i--) {
    e = list[i];
    o.push('<div class="entry ' + e.ink + '"><p>' + t.escape(e.text).replace(/\n/g, '<br>') + '</p><div class="by">' + t.escape(e.name) + (e.from ? ', ' + t.escape(e.from) : '') + ' <span>' + t.escape(e.when) + '</span></div></div>');
  }
  if (pages > 1) { o.push('<p class="pages">Leaves of the book: '); for (i = 1; i <= pages; i++) o.push(i === page ? '<b>' + i + '</b> ' : '<a href="/?page=' + i + '">' + i + '</a> '); o.push('</p>'); }
  try { name = decodeURIComponent(q.cookies.penname || ''); } catch (x) { name = ''; }
  return { body: t.fill(q.host, t.text('/commonbook.example/_book.html') || '{{entries}}', {
    entries: o.join('\n'), number: String(list.length), name: t.escape(f.name || name), from: t.escape(f.from || ''), text: t.escape(f.text || ''),
    notice: miss ? '<div class="notice bad">' + miss + '</div>' : q.args.thanks ? '<div class="notice">Thank you. The ink is still wet: mind your sleeve.</div>' : '' }) };
};

// ---- the Long Table: a forum whose regulars answer --------------------------------------------------------
programs['longtable.example'] = function (q, t) {
  var all = t.recall('longtable', null), now = t.now().getTime(), first, i, j, talk = null, f = q.form, miss = '', o, p, changed = false, r;
  var FACES = ['#7a2747', '#2f7d5b', '#a5734c', '#3d5a94', '#8a6a1f', '#6a4c93', '#b8405f', '#40798c'];
  if (q.path === '/house.html' || /\.(css|js)$/.test(q.path)) return null;
  first = JSON.parse(t.text('/longtable.example/_first.json') || '{"talks":[],"rules":[]}');
  if (!all) { all = first.talks; for (i = 0; i < all.length; i++) for (j = 0; j < all[i].posts.length; j++) { p = all[i].posts[j]; p.at = now - p.ago * 3600000 - j * 7e4; delete p.ago; } changed = true; }
  function last(a) { return a.posts[a.posts.length - 1].at; }
  for (i = 0; i < all.length; i++) if (all[i].due && all[i].due.at <= now) { all[i].posts.push({ who: all[i].due.who, text: all[i].due.text, at: all[i].due.at }); delete all[i].due; changed = true; }
  function when(ms) {
    var d = new Date(ms), n = t.now(), clock = two(d.getHours()) + ':' + two(d.getMinutes()), ago = now - ms;
    if (ago < 90000) return 'just now'; if (ago < 3600000) return Math.round(ago / 60000) + ' minutes ago';
    if (d.toDateString() === n.toDateString()) return 'today at ' + clock; if (new Date(now - 86400000).toDateString() === d.toDateString()) return 'yesterday at ' + clock;
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + clock;
  }
  function words_(s) {
    return s.split('\n').map(function (l) {
      var quote = /^\s*>\s?/.test(l), h = t.escape(quote ? l.replace(/^\s*>\s?/, '') : l);
      h = h.replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\bhttp:\/\/[a-z0-9.\/~_-]*[a-z0-9\/]/gi, function (u) { return '<a href="' + u + '">' + u.slice(7) + '</a>'; });
      return h && (quote ? '<blockquote>' + h + '</blockquote>' : '<p>' + h + '</p>');
    }).join('');
  }
  function face(who) { var n = 0, k; for (k = 0; k < who.length; k++) n = (n * 19 + who.charCodeAt(k)) % 9973; return '<div class="face" style="background:' + FACES[n % 8] + '">' + t.escape(who.charAt(0).toUpperCase()) + '</div>'; }
  function nods(p) { return p.nods ? p.nods + (p.nods === 1 ? ' nod' : ' nods') : 'Nod'; }
  function post(p, n) { return '<article class="post" data-n="' + n + '" data-at="' + p.at + '">' + face(p.who) + '<div><div class="who"><b>' + t.escape(p.who) + '</b>' + when(p.at) + '</div><div class="words">' + words_(p.text) + '</div><div class="under"><button name="nod">' + nods(p) + '</button><button name="quote">Quote</button></div></div></article>'; }
  function clean(s, n) { return (s || '').replace(/\r/g, '').replace(/^\s+|\s+$/g, '').slice(0, n); }
  function say(a, who, text) { // a word he knows decides who answers
    var k, m, rule, low = text.toLowerCase(), fit = []; a.posts.push({ who: who, text: text, at: now }); if (a.posts.length > 200) a.posts.splice(1, 1);
    for (k = 0; k < first.rules.length; k++) { rule = first.rules[k]; if (rule[0] ? new RegExp(/\w/.test(rule[0]) ? '\\b(' + rule[0] + ')' : rule[0]).test(low) : !fit.length || fit[0][0] === '') { if (rule[1] !== who) fit.push(rule); } }
    rule = fit[rule = Math.floor(t.random() * fit.length)]; if (!rule) return;
    m = rule[2].filter(function (s) { return !a.posts.some(function (p) { return p.text === s; }); }); if (m.length) a.due = { at: now + 15000 + Math.floor(t.random() * 20000), who: rule[1], text: m[Math.floor(t.random() * m.length)] };
  }
  function keep() { all.sort(function (a, b) { return last(b) - last(a); }); if (all.length > 60) all.length = 60; t.keep('longtable', all); }
  function whole(title, under, button, body) {
    var names = {}, n = 0; all.forEach(function (a) { a.posts.forEach(function (p) { if (!names['n' + p.who]) { names['n' + p.who] = 1; n++; } }); });
    return { body: t.fill(q.host, t.text('/longtable.example/_frame.html') || '{{body}}', { title: title, under: under, button: button, body: body, people: n + ' people, more or less,' }) };
  }
  function form(action, hidden, title, text, label, more) { return '<form action="' + action + '" method="post">' + hidden + title + '<label>Your name<input name="who" maxlength="30" value="' + t.escape(f.who || '') + '"></label><label>' + label + '<textarea name="text" rows="5" required>' + t.escape(text) + '</textarea></label><p class="trap">Leave this empty: <input name="website"></p><button>Say it</button>' + more + '</form>'; }
  i = parseInt(q.args.id || f.id, 10); for (j = 0; j < all.length; j++) if (all[j].id === i) talk = all[j];
  if (q.method === 'POST') {
    if (f.website) return go('/');
    if (q.path === '/nod') { p = talk && talk.posts[parseInt(f.n, 10)]; if (!p) return { status: 404, type: 'application/json', body: '{}' }; o = ',' + (q.cookies.nods || '') + ','; i = talk.id + '.' + f.n; if (o.indexOf(',' + i + ',') < 0) { p.nods = (p.nods || 0) + 1; keep(); } return { type: 'application/json', body: JSON.stringify({ nods: p.nods, text: nods(p) + ', yours too' }), headers: [['Set-Cookie', 'nods=' + ((q.cookies.nods || '') + ',' + i).slice(-900).replace(/^\d[^,]*,/, ',') + '; Path=/; Max-Age=31536000']] }; }
    o = clean(f.who, 30) || 'Somebody'; p = clean(f.text, 4000);
    if (q.path === '/say' && talk) { if (p) { say(talk, o, p); keep(); return go('/talk?id=' + talk.id + '#p' + talk.posts.length); } miss = 'You moved your lips, but nothing came out.'; q.path = '/talk'; }
    else if (q.path === '/start') {
      r = clean(f.title, 90).replace(/\s+/g, ' ');
      if (r && p) { i = 0; all.forEach(function (a) { i = Math.max(i, a.id); }); talk = { id: i + 1, title: r, posts: [] }; say(talk, o, p); all.push(talk); keep(); return go('/talk?id=' + talk.id); }
      miss = r ? 'A headline alone is only a hat.' : 'It needs a headline, so that people know where to sit.'; q.path = '/';
    }
  }
  if (changed) keep();
  if (q.path === '/since') return { body: talk ? talk.posts.slice(Math.max(0, parseInt(q.args.n, 10) || 0)).map(function (p, k) { return post(p, k + (parseInt(q.args.n, 10) || 0)); }).join('') : '' };
  if (q.path === '/talk') {
    if (!talk) return { status: 404, body: whole('Swept up - ', '', '', '<div class="wood"><p style="padding:10px 24px">This conversation is not on the table any more. <a href="/">Back</a></p></div>').body };
    return whole(t.escape(talk.title) + ' - ', '', '', '<h2 style="margin:4px 4px 12px">' + t.escape(talk.title) + '</h2><div class="wood"><div id="posts" data-id="' + talk.id + '">' + talk.posts.map(post).join('') + '</div>' + (miss ? '<div class="miss">' + miss + '</div>' : '') + form('/say', '<input type="hidden" name="id" value="' + talk.id + '">', '', f.text || '', 'What would you like to say?', '') + '</div>');
  }
  if (q.path === '/say' || q.path === '/start') return go('/'); // somebody pressed Return in the address bar
  if (q.path !== '/' && q.path !== '/index.html') return null;
  o = all.map(function (a) { var l = a.posts[a.posts.length - 1]; return '<a class="talk" href="/talk?id=' + a.id + '" data-id="' + a.id + '" data-last="' + l.at + '"><span><b>' + t.escape(a.title) + '</b><small>' + t.escape(a.posts[0].who) + ': ' + t.escape(a.posts[0].text.slice(0, 120)) + '</small></span><span class="n">' + (a.posts.length - 1) + '<small>' + (a.posts.length === 2 ? 'answer' : 'answers') + '</small></span><span class="last">' + t.escape(l.who) + '<br>' + when(l.at) + '</span></a>'; }).join('');
  o = '<div class="wood">' + o + '</div>'; p = form('/start', '', '<label>Headline<input name="title" maxlength="90" required value="' + t.escape(f.title || '') + '"></label>', f.text || '', 'And what about it?', ' <button class="plain" type="button">Never mind</button>');
  return whole('', 'Sit down, say something, somebody will pass the bread.', '<button id="new">Start a conversation</button>', (miss ? '<div class="miss">' + miss + '</div><div class="wood">' + p + '</div>' : '<dialog><h2>Start a conversation</h2>' + p + '</dialog>') + o);
};

// ---- the almanac: a random article -----------------------------------------------------------------------
programs['almanac.example'] = function (q, t) {
  if (q.path !== '/random') return null;
  var list = t.files.list().filter(function (p) { return /^\/almanac\.example\/[a-z][\w-]*\.html$/.test(p) && !/index/.test(p); });
  return go(list[Math.floor(t.random() * list.length)].slice('/almanac.example'.length));
};

// ---- this computer's own page -----------------------------------------------------------------------------
programs['lantern.example'] = function (q, t) {
  if (q.path !== '/computer.html') return null;
  var html = t.computerPage();
  return html ? { body: html } : { status: 503, body: t.fill(q.host, t.text('/lantern.example/_absent.html') || 'Not in this copy.', {}) };
};

// ---- test card: every way a server can answer ----------------------------------------------------------------
function bytesOf(list) { return new Uint8Array(list); }
var GZIP = [31, 139, 8, 0, 0, 0, 0, 0, 0, 3]; // head of a gzip file
function crc32(b) { var c = -1, i, k; for (i = 0; i < b.length; i++) { c ^= b[i]; for (k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; }
function stored(b) { var out = [], at = 0, n; do { n = Math.min(65535, b.length - at); out.push(at + n >= b.length ? 1 : 0, n & 255, n >> 8, ~n & 255, ~n >> 8 & 255); for (var i = 0; i < n; i++) out.push(b[at + i]); at += n; } while (at < b.length); return out; }
function le32(n) { return [n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24]; }
function adler(b) { var x = 1, y = 0, i; for (i = 0; i < b.length; i++) { x = (x + b[i]) % 65521; y = (y + x) % 65521; } return [y >> 8, y & 255, x >> 8, x & 255]; }
programs['testcard.example'] = function (q, t) {
  var n, m, b, k, rows;
  function page(title, body, more) { var a = { body: t.fill(q.host, t.text('/testcard.example/_frame.html') || '{{body}}', { title: title, body: body }) }; for (var j in more || {}) a[j] = more[j]; return a; }
  if ((m = /^\/status\/(\d{3})$/.exec(q.path))) return page('Status ' + m[1], '<h1>' + m[1] + '</h1><p>The server answered with status ' + m[1] + ', as requested.' + (m[1] === '418' ? ' Please stop asking it for coffee.' : '') + '</p>', { status: +m[1] });
  switch (q.path) {
    case '/redirect': n = Math.min(50, parseInt(q.args.n || '3', 10) || 0); return n > 0 ? { status: +q.args.code || 302, headers: [['Location', n % 2 ? '/redirect?n=' + (n - 1) : 'http://testcard.example/redirect?n=' + (n - 1)]], body: 'On.' } : page('Arrived', '<h1>Here you are.</h1><p>That was a long corridor.</p>');
    case '/loop': return { status: 302, headers: [['Location', '/loop']], body: 'Round and round.' };
    case '/badlocation': return { status: 302, headers: [['Location', 'javascript:alert(1)']], body: 'No.' };
    case '/chunked': return page('Chunked', '<h1>In small pieces</h1><p>' + new Array(120).join('This paragraph arrived in chunks of growing size. ') + '</p><p id="end">That was the last piece.</p>', { chunked: true });
    case '/nolength': return page('No length', '<h1>Until the line goes dead</h1><p>The server never said how long this page is. It just hung up at the end.</p>', { close: true, noLength: true });
    case '/gzip': case '/deflate':
      b = page('Packed', '<h1>Packed</h1><p>This page travelled as ' + q.path.slice(1) + '.</p>').body; b = t.toUtf8(b);
      return { body: bytesOf(q.path === '/gzip' ? GZIP.concat(stored(b), le32(crc32(b)), le32(b.length)) : [120, 1].concat(stored(b), adler(b))), headers: [['Content-Encoding', q.path.slice(1)]] };
    case '/cookies':
      if (q.args.set) return go('/cookies', [['Set-Cookie', 'flavour=' + encodeURIComponent(q.args.set) + '; Path=/']]);
      if (q.args.clear) return go('/cookies', [['Set-Cookie', 'flavour=; Path=/; Max-Age=0']]);
      n = parseInt(q.cookies.visits || '0', 10) + 1; k = q.cookies.flavour;
      return page('Cookies', '<h1>Cookies</h1><p>You have been here <b id="visits">' + n + '</b> ' + (n === 1 ? 'time' : 'times') + '.</p><p>' + (k ? 'Your flavour is <b id="flavour">' + t.escape(decoded(k)) + '</b>. <a href="/cookies?clear=1">Forget it</a>' : 'You have not chosen a flavour yet.') + '</p><form action="/cookies"><input name="set" placeholder="ginger, perhaps"> <button>Choose</button></form><p>What the browser sent: <code>' + t.escape(q.headers.cookie || '(nothing)') + '</code>', { headers: [['Set-Cookie', 'visits=' + n + '; Path=/cookies; Max-Age=86400']] });
    case '/echo':
      rows = ''; m = q.method === 'POST' ? q.form : q.args; for (k in m) rows += '<tr><th>' + t.escape(k) + '<td><pre>' + t.escape(m[k]) + '</pre>';
      return page('What you sent', '<h1>What you sent</h1><p>By ' + q.method + ', as <code>' + t.escape(q.headers['content-type'] || 'part of the address') + '</code>:</p><table>' + rows + '</table><h2>Untouched</h2><pre id="raw">' + t.escape(q.method === 'POST' ? q.body : q.query) + '</pre><p><a href="/form.html">Back to the form</a>');
    case '/headers': rows = ''; for (k in q.headers) rows += '<tr><th>' + t.escape(k) + '<td>' + t.escape(q.headers[k]); return page('Headers', '<h1>What your browser says about itself</h1><table>' + rows + '</table>');
    case '/latin1': return { type: 'text/html; charset=iso-8859-1', body: bytesOf(('<title>Old letters</title><h1>Na\u00efve caf\u00e9 cr\u00e8me br\u00fbl\u00e9e</h1><p>One byte each: \u00e4 \u00f6 \u00fc \u00df \u00e5 \u00f1 \u00a3 \u00bd').split('').map(function (c) { return c.charCodeAt(0) & 255; })) };
    case '/json': return { type: 'application/json', headers: [['Access-Control-Allow-Origin', '*']], body: JSON.stringify({ lamp: 'on', moths: [1, 2, 3], time: t.now().toISOString(), agent: q.headers['user-agent'] || '' }) };
    case '/private.json': return { type: 'application/json', body: '{"secret":"the owl is not real"}' };
    case '/etag': return { body: '<title>Tagged</title><h1>Tagged</h1><p>This page only travels when it has changed.', tag: true, headers: [['Cache-Control', 'no-cache']] };
    case '/broken': return { raw: t.toUtf8('HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nTransfer-Encoding: chunked\r\n\r\nzzz\r\nthis is no chunk\r\n') };
    case '/nonsense': return { raw: t.toUtf8('Hello? Is this the bakery?\r\n\r\n') };
  }
  return null;
};
module.exports = { programs: programs, values: values, find: find, strip: strip };
