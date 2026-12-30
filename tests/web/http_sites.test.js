'use strict';
// The built-in internet without the machine: every page answers, every link and picture inside it
// leads somewhere, and the programs (search, shop, guest book, test card) do their work.
const path = require('path'), net = require('../../host/net.js'), files = require('../../host/netsim.js').files(path.join(__dirname, '../../web'));
let good = 0; const bad = [];
function ok(c, what) { if (c) good++; else bad.push(what); }
const kept = {}, n = net.create({ files, storage: { getItem: k => k in kept ? kept[k] : null, setItem: (k, v) => { kept[k] = v; } }, log: l => bad.push(l) });
function open(host, bytes) { const c = n.open(host, 80, 0, () => { }); c.send(bytes); let out = Buffer.alloc(0), b; while ((b = c.recv(65536)).length) out = Buffer.concat([out, Buffer.from(b)]); return out; }
function get(url, o) {
  o = o || {}; const u = new URL(url), body = o.body || '';
  const r = open(u.hostname, Buffer.from((body ? 'POST ' : 'GET ') + u.pathname + u.search + ' HTTP/1.1\r\nHost: ' + u.host + '\r\n' + (o.cookie ? 'Cookie: ' + o.cookie + '\r\n' : '') + (body ? 'Content-Type: application/x-www-form-urlencoded\r\nContent-Length: ' + Buffer.byteLength(body) + '\r\n' : '') + '\r\n' + body));
  const at = r.indexOf('\r\n\r\n'), head = r.slice(0, at).toString(), h = k => (new RegExp('^' + k + ': (.*)$', 'mi').exec(head) || [])[1];
  let b = r.slice(at + 4); if (h('Transfer-Encoding')) { const p = []; let k = 0, z; while ((z = parseInt(b.slice(k, b.indexOf('\r\n', k)).toString(), 16))) { k = b.indexOf('\r\n', k) + 2; p.push(b.slice(k, k + z)); k += z + 2; } b = Buffer.concat(p); }
  return { status: +head.slice(9, 12), h, type: h('Content-Type') || '', body: b, text: b.toString(), to: h('Location') && new URL(h('Location'), url).href };
}
function follow(url) { let r = get(url), k = 0; while (r.to && k++ < 12) { url = r.to; r = get(url); } r.url = url; return r; }

// A walk through everything that is linked.
const hosts = files.list().filter(f => /^\/[^/]+$/.test(f)).map(f => 'http:/' + f + '/'), seen = {}, todo = ['http://wickfinder.example/'];
files.list().forEach(f => { if (/\.html$/.test(f) && !/\/_/.test(f)) todo.push('http:/' + f); });
let pages = 0, links = 0;
const meant = /testcard\.example\/(status|loop|badlocation|broken|nonsense|no\/such|not-there)|nobody\.example/;
while (todo.length) {
  const url = todo.pop().replace(/#.*/, ''); if (seen[url] || meant.test(url)) continue; seen[url] = 1;
  if (!/^http:\/\/[a-z]+\.example\//.test(url)) { ok(/^(file|data|about):/.test(url), 'a link leaves the built-in internet: ' + url); continue; }
  if (/lantern\.example\/computer/.test(url)) continue;
  const r = follow(url); ok(r.status === 200, r.status + ' for ' + url); links++;
  if (!/^text\/html/.test(r.type)) continue;
  pages++;
  ok(/<title>[^<]+<\/title>/.test(r.text), 'no title: ' + url); ok(!/\{\{|<!--#/.test(r.text.replace(/<pre[\s\S]*?<\/pre>/g, '')), 'a template hole is left in ' + url);
  const html = r.text.replace(/<script[\s\S]*?<\/script>/g, ''); let m; const re = /(?:href|src|action|background)="([^"]*)"|url\(([^)]*)\)/g;
  while ((m = re.exec(html))) { const ref = (m[1] || m[2] || '').replace(/&amp;/g, '&'); if (/^(javascript|data):/.test(ref)) continue; const t = new URL(ref, r.url); if (t.hash && t.href.split('#')[0] === r.url) ok(new RegExp('(id|name)="?' + t.hash.slice(1) + '\\b').test(html) || /long\.html/.test(url), 'no target ' + t.hash + ' in ' + url); if (/sign$|checkout$|\/basket$/.test(t.pathname)) continue; todo.push(t.href); }
}
ok(hosts.length >= 14, 'hosts: ' + hosts.length); ok(pages >= 75, 'pages: ' + pages);

// Scripts in pages must at least parse, in the old-fashioned and the modern reading.
files.list().filter(f => /\.html$/.test(f)).forEach(f => { const t = Buffer.from(files.read(f)).toString(); (t.match(/<script[^>]*>[\s\S]*?<\/script>/g) || []).forEach(s => { if (/type="importmap"/.test(s)) { try { JSON.parse(s.replace(/<[^>]*>/g, '')); good++; } catch (e) { bad.push('import map in ' + f); } return; } try { new Function(s.replace(/<\/?script[^>]*>/g, '')); good++; } catch (e) { bad.push(f + ': ' + e.message); } }); });

// Search
let r = get('http://wickfinder.example/search?q=lighthouse');
ok(/<div class="hit"><a href="http:\/\/duskcourier\.example\/lighthouse\.html"/.test(r.text.slice(0, r.text.indexOf('</a>', r.text.indexOf('class="hit"')) + 4)), 'the lighthouse is not the first hit');
ok(/<b>lighthouse/i.test(r.text), 'hits are not marked'); r = get('http://wickfinder.example/search?q=register'); ok(/almanac\.example\/(wick|glossary)\.html/.test(r.text), 'registers');
r = get('http://wickfinder.example/search?q=lamp'); ok(/class="pages"/.test(r.text) && /oddlamp\.example\/item\?id=/.test(r.text + get('http://wickfinder.example/search?q=lamp&page=2').text), 'lamps: pages and shop articles');
ok(/none of them/.test(get('http://wickfinder.example/search?q=zyzzyva').text), 'nothing found'); ok(get('http://wickfinder.example/search?q=+').status === 303, 'empty question');
r = get('http://wickfinder.example/search?q=' + encodeURIComponent('"><script>x')); ok(!/<script>x/.test(r.text) && /&lt;script&gt;x|&quot;&gt;/.test(r.text), 'a question is not escaped');
ok(/^http:\/\/\w+\.example\//.test(get('http://wickfinder.example/lucky').to), 'lucky'); ok(/almanac\.example\/\w+\.html$/.test(get('http://almanac.example/random').to), 'random article');

[['guest book', 'commonbook.example/'], ['long table', 'longtable.example/'], ['wickfinder', 'wickfinder.example/'], ['odd lamp', 'oddlamp.example/']].forEach(function (s) { const t = get('http://wickfinder.example/search?q=' + encodeURIComponent(s[0])).text, k = t.indexOf('<a href="http://' + s[1]); ok(k > 0, 'pages made by programs are not found: ' + s[0]); });

// Shop
r = get('http://oddlamp.example/basket', { body: 'add=kettle&n=2' }); let c = r.h('Set-Cookie').split(';')[0]; ok(r.status === 303 && c === 'basket=kettle.2', 'into the basket: ' + c);
r = get('http://oddlamp.example/basket', { body: 'add=moon&n=1', cookie: c }); c = r.h('Set-Cookie').split(';')[0]; ok(c === 'basket=kettle.2_moon.1', 'second thing: ' + c);
r = get('http://oddlamp.example/basket', { cookie: c }); ok(/115\.00/.test(r.text) && /Basket: 3/.test(r.text), 'sum of the basket');
r = get('http://oddlamp.example/basket', { body: 'n-kettle=1&n-moon=1', cookie: c }); ok(/kettle\.1_moon\.1/.test(r.h('Set-Cookie')), 'count again');
r = get('http://oddlamp.example/basket', { body: 'n-kettle=1&n-moon=1&drop-moon=1', cookie: c }); ok(/basket=kettle\.1;/.test(r.h('Set-Cookie')), 'put back');
r = get('http://oddlamp.example/checkout', { cookie: c, body: 'name=&where=x' }); ok(/Almost/.test(r.text) && /owl insists/.test(r.text), 'incomplete order');
r = get('http://oddlamp.example/checkout', { cookie: c, body: 'name=A+Moth&where=third&how=owl&owl=yes&note=%3Cb%3E' }); ok(/Thank you, A Moth/.test(r.text) && /by owl/.test(r.text) && /&lt;b&gt;/.test(r.text) && /Max-Age=0/.test(r.h('Set-Cookie')), 'order');
ok(get('http://oddlamp.example/item?id=nothing').status === 404, 'unknown article'); ok(/Kettle in F/.test(get('http://oddlamp.example/?find=kettle').text), 'search in the shop'); ok((get('http://oddlamp.example/?kind=lamps').text.match(/class="card"/g) || []).length === 4, 'four lamps');

// Guest book
r = get('http://commonbook.example/sign', { body: 'name=Test+moth&from=&ink=plum&text=Hello%0D%0A%3Cworld%3E' }); ok(r.status === 303, 'signing');
r = get(r.to, { cookie: r.h('Set-Cookie').split(';')[0] }); ok(/class="entry plum"><p>Hello<br>&lt;world&gt;/.test(r.text) && /value="Test moth"/.test(r.text) && /still wet/.test(r.text), 'the entry is in the book');
ok(/empty page/.test(get('http://commonbook.example/sign', { body: 'text=' }).text), 'empty entry'); const before = kept['lantern-net-book']; get('http://commonbook.example/sign', { body: 'text=buy&website=x' }); ok(kept['lantern-net-book'] === before, 'robots are not written down');
const again = net.create({ files, storage: { getItem: k => kept[k] || null, setItem() { } } }); { const k = again.open('commonbook.example', 80, 0, () => { }); k.send(Buffer.from('GET / HTTP/1.1\r\nHost: commonbook.example\r\n\r\n')); ok(/Test moth/.test(Buffer.from(k.recv(1e6)).toString()), 'the book survives a restart'); }

// The Long Table: threads that stay, regulars who answer, nods, and nothing that gets out of its text
{
  const T = 'http://longtable.example', p = o => new URLSearchParams(o).toString(), posts = t => (t.match(/<article /g) || []).length;
  r = get(T + '/'); ok((r.text.match(/class="talk"/g) || []).length === 4 && /What is the best soup/.test(r.text), 'the first conversations');
  r = get(T + '/start', { body: p({ title: 'Hello <b>all', who: '"Q" & A', text: 'First *line*\r\n> quoted <i>\r\nsee http://almanac.example/bugs.html, or not\n<script>x</script>' }) }); const mine = r.to; ok(r.status === 303 && /\/talk\?id=5$/.test(mine), 'a new conversation: ' + mine);
  r = get(mine); ok(posts(r.text) === 1 && /<title>Hello &lt;b&gt;all/.test(r.text) && /<b>&quot;Q&quot; &amp; A<\/b>/.test(r.text), 'its title and name'); ok(/<em>line<\/em>/.test(r.text) && /<blockquote>quoted &lt;i&gt;<\/blockquote>/.test(r.text) && /href="http:\/\/almanac\.example\/bugs\.html">/.test(r.text) && /&lt;script&gt;x/.test(r.text) && !/<script>x/.test(r.text), 'its text');
  r = get(T + '/say', { body: p({ id: 5, who: 'Moth', text: 'soup' }) }); ok(r.status === 303 && posts(get(mine).text) === 2, 'an answer'); ok(/nothing came out/.test(get(T + '/say', { body: p({ id: 5, text: '  ' }) }).text) && posts(get(mine).text) === 2, 'an empty answer'); ok(get(T + '/say', { body: p({ id: 5, text: 'buy', website: 'x' }) }).to === T + '/' && posts(get(mine).text) === 2, 'the trap');
  ok(/A headline alone/.test(get(T + '/start', { body: p({ title: 'x', text: '' }) }).text) && /It needs a headline/.test(get(T + '/start', { body: p({ title: '', text: 'x' }) }).text), 'half a conversation');
  r = get(T + '/nod', { body: p({ id: 5, n: 0 }) }); let k = r.h('Set-Cookie').split(';')[0]; ok(JSON.parse(r.text).nods === 1, 'a nod'); ok(JSON.parse(get(T + '/nod', { body: p({ id: 5, n: 0 }), cookie: k }).text).nods === 1, 'one nod each'); ok(get(T + '/nod', { body: p({ id: 5, n: 99 }) }).status === 404 && get(T + '/nod', { body: p({ id: 'x', n: 'constructor' }) }).status === 404, 'a nod to nobody');
  const later = net.create({ files, now: () => new Date(Date.now() + 60000), storage: { getItem: k => kept[k] || null, setItem: (k, v) => { kept[k] = v; } } }), ask = u => { const c = later.open('longtable.example', 80, 0, () => { }); c.send(Buffer.from('GET ' + u + ' HTTP/1.1\r\nHost: longtable.example\r\nConnection: close\r\n\r\n')); let o = '', b; while ((b = c.recv(65536)).length) o += Buffer.from(b).toString(); return o; };
  ok(posts(ask('/talk?id=5')) === 3 && posts(ask('/since?id=5&n=2')) === 1 && posts(ask('/since?id=5&n=3')) === 0, 'somebody answers after a while, and only once'); ok(get(T + '/talk?id=77').status === 404, 'a conversation that is not there');
  for (let i = 0; i < 70; i++) get(T + '/start', { body: p({ title: 'n' + i, text: 'x'.repeat(9000) }) }); r = get(T + '/'); ok((r.text.match(/class="talk"/g) || []).length === 60 && kept['lantern-net-longtable'].length < 60 * 4400, 'sixty conversations, none too long: ' + (kept['lantern-net-longtable'] || '').length);
}

// Counters, templates, the hook for this computer's own page, hidden files, names
get('http://lodgings.example/nobody/lives/here.html'); get('http://lodgings.example/~nobody/'); ok(!/nobody/.test(kept['lantern-net-visits'] || ''), 'invented addresses fill the visitor book');
{ const a = get('http://lodgings.example/~dustwing/').text.match(/\b\d{4,5}\b/g) || [], b = get('http://lodgings.example/~nightbus/').text.match(/\b\d{4,5}\b/g) || []; ok(a.length && b.length && !a.some(x => +x > 2100 && b.indexOf(x) >= 0), 'two counters show the same number: ' + a + ' / ' + b); }
ok(/flavour">100%</.test(get('http://testcard.example/cookies', { cookie: 'flavour=100%' }).text), 'a cookie with a lonely % upsets the server');
const v = [1, 2].map(() => +/drinker number[^\d]*?(\d+)<\/font>/.exec(get('http://lodgings.example/~kettle/').text.replace(/size="5" color="#c8381a"/, ''))[1]); ok(v[1] === v[0] + 1, 'visitor counter ' + v);
ok(get('http://lantern.example/computer.html').status === 503, 'no computer in this copy'); n.computerPage = () => '<title>me</title>'; ok(get('http://lantern.example/computer.html').text === '<title>me</title>', 'computer page');
ok(get('http://oddlamp.example/_stock.json').status === 404 && get('http://almanac.example/_top.html').status === 404, 'files with _ are not for visitors');
ok(get('http://lodgings.example/~kettle').status === 301, 'folder without a slash'); ok(get('http://almanac.example/wick').status === 200, 'page without .html'); ok(get('http://www.almanac.example/').status === 301, 'www');

// The system disk of a frozen computer comes from anybody: entries that aren't there, parents that come later, names without end; and a page that takes in another one very often.
function disk(ents, names, data) { // ents: [parent, name at, its length, kind, data at, its length]
  const at = 16 + ents.length * 32, b = Buffer.alloc(at + names.length + data.length); [0x5359534C, ents.length, names.length, 0].forEach((v, i) => b.writeUInt32LE(v, i * 4));
  ents.forEach((e, i) => { e = e.slice(); if (e[3] === 1) e[4] += at + names.length; e.forEach((v, k) => b.writeInt32LE(v | 0, 16 + i * 32 + k * 4)); }); b.write(names, at, 'latin1'); data.copy(b, at + names.length); return b;
}
function odd(d) { try { const m = net.create({ system: d }); return m.answer({ host: 'x.example', path: '/', target: '/', method: 'GET', headers: {}, query: {} }); } catch (e) { return null; } }
const many = Buffer.alloc(4096), chain = [], part = Buffer.alloc(1048576, 97), takes = Buffer.from('<!--#include b-->'.repeat(300)); many.writeUInt32LE(100000, 4); for (let i = 0; i < 20000; i++) chain.push([i - 1, 0, 200, 2, 0, 0]);
ok(odd(Buffer.alloc(3)) && odd(many), 'a system disk with more entries than bytes'); ok(odd(disk([[1, 0, 3, 2, 0, 0], [0, 0, 3, 2, 0, 0], [-1, 0, 0x7fffffff, 2, 0, 0]], 'web', Buffer.alloc(0))), 'entries inside of each other, a name of two gigabytes');
let since = Date.now(); ok(odd(disk(chain, 'web' + 'a'.repeat(300), Buffer.alloc(0))) && Date.now() - since < 5000, 'folders without end: ' + (Date.now() - since) + ' ms');
const full = odd(disk([[-1, 0, 3, 2, 0, 0], [0, 3, 9, 2, 0, 0], [1, 12, 10, 1, 0, takes.length], [1, 22, 1, 1, takes.length, part.length]], 'webx.exampleindex.htmlb', Buffer.concat([takes, part])));
ok(full && Buffer.from(full.subarray(0, 15)).toString() === 'HTTP/1.1 200 OK' && full.length > 1048576 && full.length < 8388608, 'a page that takes in another one 300 times: ' + (full && full.length));

bad.slice(0, 30).forEach(b => console.log('  FAILED ' + b));
console.log('sites: ' + pages + ' pages on ' + hosts.length + ' hosts, ' + links + ' links followed; ' + good + ' checks passed, ' + bad.length + ' failed');
process.exit(bad.length ? 1 : 0);
