'use strict';
// The browser's window on the real desktop, with the built-in internet: address bar, back and forward,
// bookmarks, history, find, zoom, source, menus, files, several windows. What Moth shows is asked for as a person
// would: Ctrl+L Ctrl+C copies the address, Ctrl+A Ctrl+C the text of the page.
//   node tests/web/page_window.test.js [--check] [-v] [--shots DIR]
var fs = require('fs'), path = require('path'), mount = require('../os/fs_format.js').mount, headless = require('../../host/headless.js');
var ROOT = path.join(__dirname, '../..'), args = process.argv.slice(2), verbose = args.indexOf('-v') >= 0, dir = args.indexOf('--shots') >= 0 ? args[args.indexOf('--shots') + 1] : null, good = 0, bad = 0, shots = 0;
process.chdir(ROOT);
require('../../tools/build.js').build({ programs: true, quiet: true, tolerant: true }, function (err, img) {
  if (err) { console.log(err.message); process.exit(1); }
  var user = new headless.Store(131072), h;
  // trap.example: a site of this test, with pages that would like to do more than they may
  var LINE = 'A line of a story that goes on and on for a while. ', trap = {
    '/again': '<title>Trap</title><p>caught<script>alert("once more");location.reload()</script>', '/ever': '<title>Trap</title><p>caught<script>onload=function(){while(true)alert("for ever")}</script>',
    '/links': '<title>Links</title><body style="margin:0"><a href="about:bookmarks?drop=0" style="display:block;font-size:60px">take one away</a><p>links',
    '/story': '<title>Story</title><article><h1>Story</h1><p>' + LINE.repeat(20) + '<img src="about:bookmarks?drop=0"><a href="about:bookmarks?drop=0">more</a><p>' + LINE.repeat(20) + '</article>',
    '/files': '<title>Files</title><p>files<script>var n=0;setInterval(function(){var a=document.createElement("a");a.href="data:text/plain,"+n;a.download="many"+n+++".txt";a.click()},20)</script>',
    '/choose': '<title>Choose</title><body style="margin:0"><button id=b style="display:block;font-size:60px">choose</button><p id=o>nothing yet</p><script>b.onclick=function(){var i=document.createElement("input");i.type="file";i.onchange=function(){i.files[0].text().then(function(t){o.textContent="chosen "+i.files[0].name+" "+(t.length>99)})};i.click()}</script>',
    '/leaves': '<title>Leaves</title><body style="margin:0"><a href="/a-long-address-of-some-page" style="display:block;font-size:60px">link</a><script>oncontextmenu=function(){setTimeout(function(){location="/story"},400)}</script>'
  };
  function net() {
    var real = require('../../host/net.js').create({ system: img.system, log: function () { } }), n = Object.create(real);
    n.open = function (host) {
      if (host !== 'trap.example') return real.open.apply(real, arguments);
      var out = null; return { status: function () { return 2; }, close: function () { }, recv: function (max) { if (!out) return -11; var b = out.subarray(0, max); out = out.length > b.length ? out.subarray(b.length) : null; return new Uint8Array(b); },
        send: function (b) { var body = Buffer.from(trap[Buffer.from(b).toString('latin1').split(' ')[1]] || 'nothing'); out = Buffer.concat([Buffer.from('HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: ' + body.length + '\r\n\r\n'), body]); return b.length; } };
    };
    return n;
  }
  function boot() {
    h = new headless.Headless(img, { net: net(), user: user, check: args.indexOf('--check') >= 0, limit: 50000 });
    h.wait(2500); h.key('Escape'); wait(300); h.click(58, 678); wait(400); h.type('moth'); h.key('Enter'); wait(2500);
  }
  // The machine's clock includes real time: let it finish, let time pass, let it finish what came of that.
  function settle() { var end = Date.now() + 40000, r; do { r = h.m.run(20); if (Date.now() > end) throw new Error('the machine does not come to rest'); } while (r === 0 && h.m.on); }
  function wait(ms) { settle(); h.wait(ms || 250); settle(); }
  function key(k, m) { h.key(k, m); wait(120); }
  function type(s) { h.type(s); wait(150); }
  function click(x, y, b, m) { h.click(x, y, b, m); wait(700); }        // long enough never to be half of a double click
  function drag(x, y, x2, y2) { h.drag(x, y, x2, y2); wait(300); }
  function go(u) { key('l', 2); type(u); key('Enter'); wait(1500); }
  function copied(f) { h.clip = null; f(); key('c', 2); return h.clip; }
  function address() { var s = copied(function () { key('l', 2); }); key('Escape'); return s; }
  function text() { click(990, 640); return copied(function () { key('a', 2); }) || ''; }      // 990, 640: a corner of the page without anything in it
  function files() { var b = Buffer.alloc(user.sectors * 512); user.chunks.forEach(function (c, i) { if (c) Buffer.from(c).copy(b, i * 65536); }); return mount(b, user.sectors / 8); }
  function file(p) { var f = files().files[p]; return f === undefined ? '' : f.toString(); }
  function shot(n) { if (dir) h.shot(path.join(dir, 'window-' + String(++shots).padStart(2, '0') + '-' + n + '.png')); }
  function check(what, got, want) {
    var ok = want instanceof RegExp ? want.test(got) : JSON.stringify(got) === JSON.stringify(want); if (ok) good++; else bad++;
    if (!ok || verbose) console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok ? '' : '\n  got  ' + JSON.stringify(got === undefined ? null : got).slice(0, 500) + '\n  want ' + want));
  }
  try {
    boot();
    check('starts at home', address(), 'http://wickfinder.example/');
    go('soup recipe'); check('words are searched for', address(), 'http://wickfinder.example/search?q=soup+recipe'); check('and found', text(), /Soup/); shot('search');
    go('almanac.example/wick.html'); check('an address is opened', address(), 'http://almanac.example/wick.html'); check('its text can be copied', text(), /Wick[\s\S]*32 bits/);
    key('ArrowLeft', 4); wait(1200); check('back', address(), 'http://wickfinder.example/search?q=soup+recipe');
    click(78, 62); wait(800); check('the forward button', address(), 'http://almanac.example/wick.html');
    click(44, 62); wait(800); click(44, 62); wait(800); check('twice back with the button', address(), 'http://wickfinder.example/'); click(44, 62); check('and no further', address(), 'http://wickfinder.example/');
    key('l', 2); type('dusk'); key('ArrowDown'); shot('hints'); key('Enter'); wait(1500); check('a suggestion from the bookmarks', address(), 'http://duskcourier.example/');
    key('l', 2); type('nonsense'); key('Escape'); check('Escape brings the address back', address(), 'http://duskcourier.example/');
    click(140, 97); wait(1200); check('the bookmarks bar', address(), 'http://almanac.example/');
    go('testcard.example/long.html'); key('d', 2); wait(300); check('Ctrl+D keeps a bookmark', file('/home/.moth/bookmarks'), /testcard\.example\/long\.html/); key('d', 2); wait(300); check('and lets it go', /testcard\.example\/long/.test(file('/home/.moth/bookmarks')), false);
    check('the other bookmarks stay', file('/home/.moth/bookmarks').split('\n').length - 1, 6);
    key('f', 2); type('door'); key('Enter'); shot('find'); key('Escape'); check('what was found stays selected', copied(function () { }), /^door$/i);
    key('=', 2); key('=', 2); wait(300); shot('zoom'); key('0', 2);
    key('u', 2); wait(1200); check('the source', address(), 'about:source'); check('is all there', text(), /<!DOCTYPE html>/); shot('source'); key('ArrowLeft', 4); wait(1200);
    check('and back', address(), 'http://testcard.example/long.html');
    go('about:history'); check('history', text(), /Today[\s\S]*Wick/i); check('is on the disk', file('/home/.moth/history'), /http:\/\/almanac\.example\/wick\.html/); check('searches too', file('/home/.moth/history'), /soup/);
    go('nowhere.example/x'); check('no such host', text(), /called nowhere\.example/); check('is not a visit', /nowhere/.test(file('/home/.moth/history')), false); shot('trouble');
    go('oddlamp.example/item?id=modest'); click(634, 465); wait(1200); check('a form is sent', address(), 'http://oddlamp.example/basket'); check('and its cookie remembered', text(), /The Modest[\s\S]*34\.00/); shot('basket');
    key('r', 2); wait(1200); check('reloading', text(), /The Modest/);
    go('almanac.example/'); key('s', 2); wait(600); key('a', 2); type('/home/Documents/almanac.html'); key('Enter'); wait(800); check('a page is saved', file('/home/Documents/almanac.html'), /^<!DOCTYPE html>[\s\S]*Welcome to the Almanac/);
    key('o', 2); wait(600); type('/home/Documents/almanac.html'); key('Enter'); wait(1200); check('and opened', address(), 'file:///home/Documents/almanac.html'); check('and shown', text(), /Welcome to the Almanac/); shot('file');
    go('almanac.example/'); click(280, 419, 0, 2); wait(2500); shot('second'); check('Ctrl and a click: a tab behind this one', address(), 'http://almanac.example/');
    click(340, 61); check('a click on it', address(), 'http://almanac.example/lantern.html'); key('1', 4); check('Alt+1', address(), 'http://almanac.example/'); key('PageDown', 4); check('Alt+PageDown', address(), 'http://almanac.example/lantern.html');
    key('ArrowLeft', 4); wait(800); check('each has a way of its own', address(), 'http://almanac.example/lantern.html');
    drag(340, 61, 100, 61); shot('dragged'); key('1', 4); check('dragged to the front', address(), 'http://almanac.example/lantern.html'); key('2', 4); check('the other one is second now', address(), 'http://almanac.example/');
    key('t', 4); wait(800); shot('newtab'); type('soup'); key('Enter'); wait(1500); check('a new tab is ready for typing', address(), 'http://wickfinder.example/search?q=soup'); key('w', 4); wait(500); check('Alt+W closes it', address(), 'http://almanac.example/');
    key('T', 5); wait(1500); check('and it can be brought back', address(), 'http://wickfinder.example/search?q=soup'); click(340, 61, 1); wait(400); check('the middle button closes one', address(), 'http://wickfinder.example/search?q=soup');
    click(130, 61); wait(500); check('one is left beside it', address(), 'http://almanac.example/lantern.html'); click(221, 61); wait(500); check('the cross closes too', address(), 'http://wickfinder.example/search?q=soup');
    go('almanac.example/tallow.html'); key('r', 4); wait(1200); shot('reader'); check('the reader', address(), 'about:reader'); check('has the text', text(), /Tallow[\s\S]*words, about/); check('and nothing around it', /ITS WINDOW ON THE WORLD/i.test(text()), false); key('r', 4); wait(1000); check('and goes back', address(), 'http://almanac.example/tallow.html');
    go("data:text/html,<body><script>document.write('<p>Hello '+prompt('Who are you?','nobody')+confirm('Sure?')+'</p>');alert('Good.')</script>"); shot('prompt'); key('a', 2); type('Lamp'); key('Enter'); wait(400); shot('confirm'); key('Escape'); wait(400); key('Enter'); wait(600); check('prompt, confirm, alert', text(), /Hello Lampfalse/);
    go("data:text/html,<body><p>still here</p><script>window.open('http://almanac.example/')</script>"); shot('popup'); check('no windows without being asked', text(), /still here/);
    go("data:text/html,<body><a id=a download='notes.txt' href='data:text/plain,kept'>x</a><p>saved</p><script>document.getElementById('a').click()</script>"); wait(600); shot('download'); check('a download', file('/home/Downloads/notes.txt'), 'kept'); check('leaves the page alone', text(), /saved/);
    go('data:application/x-odd,abc'); wait(500); check('what cannot be shown is kept', file('/home/Downloads/file'), 'abc'); go('about:downloads'); shot('downloads'); check('the list', text(), /notes\.txt[\s\S]*4 bytes/);
    go('about:bookmarks'); shot('bookmarks'); check('the bookmarks', text(), /Wickfinder[\s\S]*Almanac/); go('about:bookmarks?set=6&name=Mine&url=mine.example'); check('one more', file('/home/.moth/bookmarks'), /http:\/\/mine\.example\tMine/); go('about:bookmarks?up=6'); check('further up', /mine\.example[\s\S]*lodgings/.test(file('/home/.moth/bookmarks')), true); go('about:bookmarks?drop=5'); check('and gone', /mine/.test(file('/home/.moth/bookmarks')), false);
    go('testcard.example/'); key('=', 2); wait(300); go('almanac.example/'); go('testcard.example/long.html'); shot('zoomed'); check('a site keeps its size', file('/home/.moth/zoom'), /testcard\.example 125/); key('0', 2); check('or loses it', file('/home/.moth/zoom'), ''); go('almanac.example/');
    click(991, 62); wait(300); shot('menu'); key('Escape'); wait(200); check('the menu goes away', address(), 'http://almanac.example/');
    key('t', 4); wait(800); type('cabinet.example/motion.html'); key('Enter'); wait(1800); shot('motion'); key('Tab', 2); wait(400); check('Ctrl+Tab goes round', address(), 'http://almanac.example/'); key('Tab', 3); wait(400); check('and with Shift the other way', address(), 'http://cabinet.example/motion.html'); key('w', 4); wait(600);
    go('lantern.example/switch-on.html'); wait(800); check('the switch leads to the small computer', address(), 'http://lantern.example/computer.html'); key('ArrowLeft', 4); wait(1000); check('and the way back leaves out the waiting', address(), 'http://almanac.example/');
    key('N', 5); wait(3500); shot('private'); go('insideout.example/here.html'); wait(800); check('a private window', address(), 'http://insideout.example/here.html'); go('oddlamp.example/basket'); shot('private-basket');
    check('leaves no trace', [file('/home/.moth/history'), Object.keys(files().files).join()].some(function (s) { return /insideout/.test(s); }), false); key('w', 4); wait(1200); check('closing it leaves the other', address(), 'http://almanac.example/');
    go('insideout.example/here.html'); wait(300); check('what a page stores is on the disk', Object.keys(files().files).some(function (s) { return /storage\/.*insideout/.test(s); }), true); go('almanac.example/');
    go('testcard.example/pictures.html'); shot('pictures'); go('about:moth'); check('about itself', text(), /The web browser of the Lantern computer/);
    var kept = function () { return file('/home/.moth/bookmarks').split('\n').length - 1; }, had = kept();
    go('trap.example/links'); click(500, 150, 2); wait(300); shot('links'); key('Escape'); wait(200); check('no menu for a link the page may not follow', [address(), kept()], ['http://trap.example/links', had]);
    go('trap.example/story'); key('r', 4); wait(1200); check('the reader takes no such things along', [address(), kept()], ['about:reader', had]); go('almanac.example/');
    go('trap.example/leaves'); click(60, 150, 2); wait(1500); [1, 2, 3, 4, 5].forEach(function () { key('ArrowDown'); }); h.clip = null; key('Enter'); wait(300); check('a page that goes while its menu is open', h.clip, 'http://trap.example/a-long-address-of-some-page');
    go('trap.example/choose'); click(60, 150); wait(600); shot('choose'); type('/home/Documents/almanac.html'); key('Enter'); wait(1000); check('a button of the page asks for a file', text(), /chosen almanac\.html true/);
    go('trap.example/files'); wait(1500); shot('files'); key('Escape'); wait(800); check('a flood of files is stopped', Object.keys(files().files).filter(function (f) { return /Downloads\/many/.test(f); }).length, 5); go('almanac.example/');
    go('trap.example/again'); for (var i = 0; i < 4; i++) { key('Enter'); wait(500); } shot('again'); check('questions in a row can be refused', address() === 'http://trap.example/again', false); key('Escape'); wait(300);
    wait(500); boot(); go('trap.example/ever'); shot('ever'); key('F4', 4); wait(2500); shot('shut'); check('a window can be closed whatever its page does', h.halted, null); check('and it is gone', copied(function () { key('l', 2); }), null);
    wait(500); boot(); go('about:history'); check('after switching off and on', text(), /Wick/); click(140, 97); wait(1200); check('the bookmarks bar too', address(), 'http://almanac.example/'); go('oddlamp.example/basket'); shot('again');
  } catch (e) { bad++; console.log('FAIL ' + e.stack); }
  var p = files().problems; check('the disk is in order', p.slice(0, 5), []);
  if (h.halted || h.output.some(function (l) { return /^crash|MEMORY CHECK|HALTED/.test(l); })) { bad++; console.log(h.output.slice(-30).join('\n')); }
  console.log('browser window: ' + good + ' of ' + (good + bad) + ' checks passed'); process.exit(bad ? 1 : 0);
});
