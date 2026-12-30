'use strict';
// The signs of the page itself, outside of the machine and on top of its screen, where no program and nobody at the other end of the wire can cover them, change them or press them:
//   that the microphone is open (host/voice.js): a small red button; one press closes it
//   that others see the screen (host/show.js): a strip along the upper edge that says who, with "Stop"
//   the question whether one of them may use mouse and keys; that somebody does; and where that hand is, with the name
// Only real clicks and keys count here, and only these open anything. Runs in Moth, too: old-fashioned JavaScript only.
var MIC = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="display: block"><rect x="5.8" y="1.6" width="4.4" height="8" rx="2.2"/><path d="M3.4 7.4a4.6 4.6 0 0 0 9.2 0M8 12v2.4M5.6 14.4h4.8"/>', LINE = '<path d="M2.4 2.4l11.2 11.2"/>', END = '</svg>';
var ARROW = '<svg viewBox="0 0 16 20" width="18" height="22" style="display: block"><path d="M1.5 1.5v14.2l3.6-3.3 2.3 5.4 2.9-1.2-2.3-5.3h5z" fill="#c23a2b" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
var HIGH = 38;                                         // of the strip
function style(e, s) { e.style.cssText = s; return e; }

// win: the window. Gives {pressed(): ms since somebody here pressed something, watch(wire), height(): of the strip, escape(): Escape or the back button of a phone; was it for us?}. The page sets `changed` (the height is another one) and `canvas`.
function create(win) {
  var doc = win.document || document, A = { changed: null, canvas: null }, wire = null, last = -1e9, held = false, moved = [0, 0, 0];
  var pill = null, icon = null, words = null, was = '', since = 0, timer = null;                    // the microphone
  var bar = null, text = null, help = null, stop = null, card = null, asks = '', begun = 0, hand = null, label = null, shown = '';      // the screen
  function now() { return Date.now(); }
  function real(e) { return !e || e.isTrusted !== false; }
  function show() { return wire && wire.show; }
  function button(t, strong) { var b = doc.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = t; style(b, 'flex: none; height: 30px; margin-left: 6px; padding: 0 12px; border-radius: 6px; cursor: pointer; touch-action: manipulation; font: 600 13px system-ui, sans-serif; ' + (strong ? 'border: 0; background: #fff; color: #7c2318' : 'border: 1px solid rgba(255, 255, 255, 0.7); background: transparent; color: #fff')); return b; }
  // What is pressed on our own signs is not for the machine, and the keyboard stays with it.
  function ours(e) { ['mousedown', 'mouseup', 'touchstart', 'touchend', 'wheel'].forEach(function (n) { e.addEventListener(n, function (x) { if (x.stopPropagation) x.stopPropagation(); if (n === 'mousedown') x.preventDefault(); }); }); return e; }

  // What browsers count as "somebody did something". It comes to us before anybody else sees it.
  ['mousedown', 'mouseup', 'keydown', 'touchend'].forEach(function (n) { win.addEventListener(n, function (e) { if (!real(e)) return; last = now(); if (wire && wire.voice) wire.voice.unlock(); }, true); });
  A.pressed = function () { return now() - last; };
  // One's own hands always win against those of somebody who helps, and Escape ends it.
  ['mousedown', 'wheel', 'touchstart', 'touchmove', 'keydown'].forEach(function (n) { win.addEventListener(n, function (e) {
    if (!show() || !real(e)) return; if (n === 'keydown' && e.key === 'Escape' && !e.ctrlKey && !e.altKey && !e.metaKey && A.escape()) { held = true; e.preventDefault(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); return; }
    if (show().helped()) show().own();
  }, true); });
  win.addEventListener('keyup', function (e) { if (held && e.key === 'Escape') { held = false; e.preventDefault(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } }, true);
  win.addEventListener('mousemove', function (e) { // not every tremble of the table
    var t = now(); if (!show() || !real(e) || !show().helped()) return; if (t - moved[2] > 400) moved = [e.clientX, e.clientY, t]; if (Math.abs(e.clientX - moved[0]) + Math.abs(e.clientY - moved[1]) > 4) { moved = [e.clientX, e.clientY, t]; show().own(); }
  }, true);
  A.escape = function () { if (!show()) return false; if (show().helped()) { show().takeBack(); return true; } if (card) { no(); return true; } return false; };

  // ---- the microphone ----
  // As long as it is open or muted; one press closes and opens it. After some seconds only its picture stays.
  function mic() {
    var v = wire && wire.voice, m = v ? v.me() : [0, 0, 0, 0], open = v && v.open(), ask = (m[0] & 128) !== 0, how = !open && !ask ? '' : ask ? 'asks' : m[2] ? 'muted' : 'open', small, place = bar || doc.body;
    if (!how) { if (pill) { pill.parentNode.removeChild(pill); pill = null; was = ''; } return; }
    if (!pill) {
      pill = ours(doc.createElement('button')); icon = doc.createElement('div'); words = doc.createElement('div'); pill.type = 'button'; pill.id = 'microphone'; pill.tabIndex = -1; pill.appendChild(icon); pill.appendChild(words);
      pill.addEventListener('click', function (e) { if (real(e)) { wire.voice.mute(!wire.voice.me()[2]); since = now(); mic(); } });
    }
    if (pill.parentNode !== place) { if (bar) bar.insertBefore(pill, text); else doc.body.appendChild(pill); }
    if (how !== was) { was = how; since = now(); icon.innerHTML = MIC + (how === 'muted' ? LINE : '') + END; }
    small = !!bar || how !== 'asks' && now() - since > 4000;
    words.textContent = small ? '' : how === 'asks' ? 'The browser asks for the microphone' : how === 'muted' ? 'Muted' : 'Microphone open';
    pill.title = how === 'muted' ? 'Nobody hears you. Press to speak again.' : how === 'open' ? 'Others hear you. Press to mute.' : ''; pill.setAttribute('aria-label', pill.title);
    style(words, 'display: ' + (small ? 'none' : 'block') + '; margin-left: 6px');
    style(pill, (bar ? 'flex: none; margin-right: 8px' : 'position: fixed; z-index: 5; top: 3px; left: 50%; transform: translateX(-50%)') + '; display: flex; align-items: center; height: 28px; padding: 0 ' + (small ? '6px' : '12px 0 9px') + '; border-radius: 14px; border: 0; cursor: pointer; touch-action: manipulation; font: 600 13px system-ui, sans-serif; color: #fff; background: ' + (how === 'open' ? '#c23a2b' : '#4a4356') + '; box-shadow: 0 0 0 ' + (m[0] & 4 ? '4px rgba(255, 190, 90, 0.9)' : '2px rgba(255, 255, 255, 0.55)') + ', 0 2px 8px rgba(0, 0, 0, 0.4)');
    if (!small && !timer) timer = setTimeout(function () { timer = null; mic(); }, 1000);
  }

  // ---- the screen ----
  function names(l) { var i, s = ''; for (i = 0; i < l.length; i++) s += (i ? i === l.length - 1 ? ' and ' : ', ' : '') + wire.nameOf(l[i]); return s; }
  function middle(l) { for (var i = 0; i < l.length; i++) if (wire.through(l[i])) return wire.nameOf(0); return ''; }
  function strip() {
    var s = show() ? show().state() : null, small = win.innerWidth < 760, on = s && s.to.length > 0, who, m;
    if (!on) { if (card) close(); if (bar) { if (pill && pill.parentNode === bar) bar.removeChild(pill); doc.body.removeChild(bar); bar = null; shown = ''; if (A.changed) A.changed(); } point(null); return; }
    if (!bar) {
      bar = ours(doc.createElement('div')); text = doc.createElement('div'); help = button('', false); stop = button('Stop', true); bar.id = 'shown'; bar.setAttribute('role', 'status');
      style(text, 'flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis'); bar.appendChild(text); bar.appendChild(help); bar.appendChild(stop); doc.body.insertBefore(bar, doc.body.firstChild);
      stop.addEventListener('click', function (e) { if (real(e)) show().stop(); });
      help.addEventListener('click', function (e) { var s = show().state(); if (!real(e)) return; if (s.helper >= 0) show().takeBack(); else if (s.seen.length) { asks = ''; ask(s.seen, false); } });
      if (A.changed) A.changed();
    }
    m = [s.to, s.seen, s.helper, s.asks, small, names(s.to), wire.nameOf(0), !!card].join(); if (m === shown) { point(s); return; } shown = m;
    style(bar, 'box-sizing: border-box; position: relative; z-index: 5; display: flex; align-items: center; height: ' + HIGH + 'px; padding: 0 6px 0 12px; background: ' + (s.helper >= 0 ? '#8a2a6b' : '#a8301f') + '; color: #fff; font: 600 14px system-ui, sans-serif; cursor: default; user-select: none; -webkit-user-select: none');
    m = middle(s.to);
    if (s.helper >= 0) { who = wire.nameOf(s.helper); text.textContent = small ? who + ' has your mouse. Esc ends it.' : who + ' uses your mouse and keys. Your own always win, and Esc ends it.'; }
    else if (s.seen.length) text.textContent = names(s.seen) + (s.seen.length > 1 ? ' see' : ' sees') + (small ? ' your screen' : ' your whole Lantern screen' + (m ? ', through ' + m + '’s Lantern.' : '.'));
    else text.textContent = small ? 'Shown to ' + names(s.to) : 'You show your screen to ' + names(s.to) + '. Nobody is looking yet.';
    bar.title = text.textContent; help.textContent = s.helper >= 0 ? small ? 'Take back' : 'Take it back' : small ? 'Let help' : 'Let them use mouse and keys'; help.style.display = s.helper >= 0 || s.seen.length ? '' : 'none';
    if (s.asks >= 0) { if (asks !== 'a' + s.asks) { asks = 'a' + s.asks; ask([s.asks], true); } } else if (asks || card && (s.helper >= 0 || !card.who.every(function (i) { return s.seen.indexOf(i) >= 0; }))) { asks = ''; close(); }
    point(s);
  }
  function close() { if (card) { doc.body.removeChild(card.e); card = null; } }
  function no() { close(); if (asks) { asks = ''; show().refuse(); } }
  // The question. l: who could be meant; asked: that one has asked for it
  function ask(l, asked) {
    var e = ours(doc.createElement('div')), h = doc.createElement('div'), p = doc.createElement('div'), row = doc.createElement('div'), one = wire.nameOf(l[0]), m = middle(l), b; close();
    e.id = 'help'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Mouse and keys');
    style(e, 'box-sizing: border-box; position: fixed; z-index: 6; top: ' + (HIGH + 10) + 'px; left: 50%; transform: translateX(-50%); width: min(460px, calc(100vw - 20px)); max-height: calc(100vh - ' + (HIGH + 20) + 'px); overflow: auto; padding: 16px; border-radius: 10px; background: #fffaf2; color: #2a2236; font: 14px/1.45 system-ui, sans-serif; box-shadow: 0 8px 40px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(0, 0, 0, 0.2); cursor: default; user-select: none; -webkit-user-select: none');
    h.textContent = asked ? one + ' would like to use your mouse and keys.' : l.length > 1 ? 'Who may use your mouse and keys?' : 'Let ' + one + ' use your mouse and keys?'; style(h, 'font-weight: 700; font-size: 16px; margin-bottom: 8px');
    p.textContent = 'They can do everything in this Lantern then, as if they sat here: read, change and delete your files, and send them to themselves. Nothing outside of it: not the files of your computer, not its clipboard, not your microphone, not the internet. Your own mouse always wins; Esc or the strip above ends it at once.' + (m ? ' All of it goes through ' + m + '’s Lantern, so you have to trust ' + m + ', too.' : '');
    style(row, 'display: flex; flex-wrap: wrap; justify-content: flex-end; margin-top: 10px');
    function yes(i, t) { b = button(t, true); b.style.background = '#a8301f'; b.style.color = '#fff'; b.style.marginTop = '6px'; b.addEventListener('click', function (x) { if (!real(x) || now() - begun < 700) return; close(); asks = ''; show().allow(i); }); row.appendChild(b); }      // not a click that was meant for something else a moment ago
    l.forEach(function (i) { yes(i, l.length > 1 ? wire.nameOf(i) : 'Yes, let ' + one); });
    b = button('No', true); b.style.background = '#e8dfd2'; b.style.color = '#2a2236'; b.style.marginTop = '6px'; b.addEventListener('click', function (x) { if (real(x)) no(); }); row.appendChild(b);
    e.appendChild(h); e.appendChild(p); e.appendChild(row); doc.body.appendChild(e); card = { e: e, who: l }; begun = now();
  }
  function point(s) { // where the hand of the one who helps is
    var c = A.canvas, r; if (!s || s.helper < 0 || s.x < 0 || !c) { if (hand) { doc.body.removeChild(hand); hand = null; } return; }
    if (!hand) { hand = doc.createElement('div'); hand.id = 'hand'; hand.innerHTML = ARROW; label = doc.createElement('div'); hand.appendChild(label); hand.setAttribute('aria-hidden', 'true'); doc.body.appendChild(hand); style(label, 'position: absolute; left: 14px; top: 18px; max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 1px 7px; border-radius: 9px; background: #c23a2b; color: #fff; font: 600 12px/17px system-ui, sans-serif'); }
    label.textContent = wire.nameOf(s.helper); r = c.getBoundingClientRect(); style(hand, 'position: fixed; z-index: 4; pointer-events: none; left: ' + (r.left + s.x * r.width / c.width - 1) + 'px; top: ' + (r.top + s.y * r.height / c.height - 1) + 'px');
  }
  function sign() { strip(); mic(); }
  win.addEventListener('resize', function () { if (bar) strip(); });
  A.height = function () { return bar ? HIGH : 0; };
  A.watch = function (w) { wire = w; if (w) w.onSign = sign; };
  return A;
}
module.exports = { create: create, HIGH: HIGH };
