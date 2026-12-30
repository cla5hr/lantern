'use strict';
// A visit: the page was opened with a file in its address ("#p=…", host/link.js). All programs of the machine share one memory, so
// a program from a stranger could take the whole machine over. Therefore the machine of a visit owns nothing: an empty disk that is
// never saved, no way to the visitor's own files, to the helper, to other people or to the computer around us. What must hold
// whatever that machine does is done here, outside of it, where it can't reach:
//   * a strip above the screen says that this is a visit, and leads to one's own Lantern;
//   * "Keep" hands over the file of the link and nothing else: the text of the link itself, checked again on the other side. The machine
//     can only ask for the question to be shown; a real click on the strip answers it.
// Runs in Moth, too: old-fashioned JavaScript only.
var link = require('./link.js');
var KEPT = 'lantern-kept', POST = 'lantern-post';     // where a link waits while the page loads again; the channel to an open Lantern in another tab

function style(e, s) { e.style.cssText = s; return e; }
function button(label, strong) {
  var b = document.createElement('button');
  b.type = 'button'; b.textContent = label;
  return style(b, 'flex: none; height: 26px; margin: 0 0 0 8px; padding: 0 12px; border-radius: 7px; cursor: pointer; font: 600 13px system-ui, sans-serif; border: 1px solid #241c3c; ' + (strong ? 'background: #241c3c; color: #fff3dc' : 'background: transparent; color: #241c3c'));
}
// Asks a Lantern in another tab to take a file (what: 'keep') or an invitation ('meet', host/wire.js). then(true) if it did.
function hand(what, text, then) {
  var ch = null, id = Math.random(), over = false;
  function end(got) { if (over) return; over = true; if (ch) ch.close(); then(got); }
  if (typeof BroadcastChannel === 'undefined') { end(false); return; }
  try { ch = new BroadcastChannel(POST); } catch (e) { end(false); return; }
  ch.onmessage = function (e) { if (e.data && e.data.got === id) end(true); };
  id = { id: id }; id[what] = text; ch.postMessage(id); id = id.id;
  setTimeout(function () { end(false); }, 700);
}
// The other side: one's own Lantern, the one that saves. take(file) and meet(text) return true if the machine could take it.
function listen(take, meet) {
  var ch, last = 0, met = 0, room = 20;                         // not too fast and not too many, whoever is talking there
  if (typeof BroadcastChannel === 'undefined') return;
  try { ch = new BroadcastChannel(POST); } catch (e) { return; }
  ch.onmessage = function (e) {
    var d = e.data || {}, t = Date.now(), p;
    if (typeof d.meet === 'string') { if (d.meet.length < 2000 && t - met > 1000 && meet(d.meet)) { met = t; ch.postMessage({ got: d.id }); } return; }
    p = typeof d.keep === 'string' && room > 0 && t - last > 1000 ? link.parse(d.keep) : null;
    if (p && p.state === 1 && take(p)) { room--; last = t; ch.postMessage({ got: d.id }); }
  };
}
function waiting() { // the file that was kept just before the page was loaded again, or null
  var t = null; try { t = window.sessionStorage.getItem(KEPT); } catch (e) { }
  t = t ? link.parse(t) : null; return t && t.state === 1 ? t : null;
}
function forget() { try { window.sessionStorage.removeItem(KEPT); } catch (e) { } }
function store(text) { try { window.sessionStorage.setItem(KEPT, text); return window.sessionStorage.getItem(KEPT) === text; } catch (e) { return false; } }
function leave() { // the same page without the link: one's own Lantern
  try { window.history.replaceState(null, '', window.location.href.split('#')[0]); } catch (e) { window.location.hash = ''; }
  window.location.reload();
}

var BAR = 'box-sizing: border-box; display: flex; align-items: center; height: 36px; padding: 0 8px 0 14px; background: #f6c177; color: #241c3c; font: 14px system-ui, sans-serif; cursor: default; user-select: none; -webkit-user-select: none', WORDS = 'flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis';
function real(f) { return function (e) { if (!e || e.isTrusted !== false) f(); }; }
// file: from link.parse. Gives {file, height(), ask(what)}; ask(1): a program would like the user to keep the file.
function begin(file) {
  var bar = document.createElement('div'), words = document.createElement('div'), keep = button('Keep the file', true), home = button('To my own Lantern', false), no = button('Not now', false), good = file.state === link.STATE.GOOD, done = false, quiet = 0, noes = 0, since = 0, said = ['', ''], name = '“' + file.name + '”';
  style(bar, BAR); style(words, WORDS);
  bar.id = 'visit'; bar.setAttribute('role', 'status');
  bar.appendChild(words); bar.appendChild(keep); bar.appendChild(no); bar.appendChild(home);
  function say(long, short) { said = [long, short]; fit(); }
  function fit() { var small = window.innerWidth < 900; words.textContent = said[small ? 1 : 0]; bar.title = said[0]; keep.textContent = small ? 'Keep' : 'Keep the file'; home.textContent = small ? 'My Lantern' : 'To my own Lantern'; }
  function show(asking) {
    since = Date.now();
    keep.style.display = good && !done ? '' : 'none'; no.style.display = asking ? '' : 'none'; home.style.display = asking ? 'none' : '';
    bar.asking = asking; bar.style.background = asking ? '#ffe3b0' : '#f6c177';
    if (asking) say('Keep ' + name + '? It goes to Downloads in your own Lantern, is not started there, and this visit ends.', 'Keep ' + name + '?');
    else if (good) say('You are visiting: somebody sent you ' + name + '. Nothing here can reach your own Lantern.', 'A visit: ' + name);
    else say('You are visiting, but what should be here did not arrive whole.', 'A visit');
  }
  keep.addEventListener('click', real(function () {
    if (done || !good || Date.now() - since < 500) return; // the buttons just moved: that click was meant for something else
    done = true; show(false);
    hand('keep', file.text, function (got) {
      if (got) { say(name + ' is in your own Lantern now, in the other tab. This visit goes on as long as you like.', name + ' is in your other tab'); return; }
      if (!store(file.text)) { say('This browser keeps nothing for this page, so ' + name + ' can’t be kept either.', 'It can’t be kept'); return; }
      leave();
    });
  }));
  no.addEventListener('click', real(function () { quiet = ++noes > 1 ? Infinity : Date.now() + 5000; show(false); }));
  home.addEventListener('click', real(leave));
  document.body.insertBefore(bar, document.body.firstChild);
  show(false);
  window.addEventListener('resize', fit);
  return { file: file, height: function () { return bar.offsetHeight || 36; }, ask: function (what) { if (what === 1 && good && !done && !bar.asking && Date.now() > quiet) show(true); } };
}
module.exports = { style: style, button: button, real: real, BAR: BAR, WORDS: WORDS, begin: begin, hand: hand, listen: listen, waiting: waiting, forget: forget, leave: leave, KEPT: KEPT, POST: POST };
