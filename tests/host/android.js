'use strict';
// A stand-in for Android, around the program of the app: tests/host/dex_check.js runs its steps, and whatever it calls of Android ends up here.
// It has the habits of the real one that matter: whoever reads, connects or looks up a name waits; whoever does it in the thread of the window is
// punished; errors come as exceptions with their real names and causes; and all threads run mixed up, one step here, some steps there, by a random
// number that can be repeated.
//
// The network. The app connects to public addresses only, and nothing here loosens that: the stand-in is the internet. phone.names says who has which
// address, phone.routes leads "93.184.216.34:443" to a port of a small server of the test on 127.0.0.1 (or to 'refused', 'silent', 'away'), and an address
// without a route leads nowhere. phone.calls has every address the app tried, phone.lookups every name. Nothing leaves this computer.
//
//   var p = new Phone(dex, 35, {'index.html': bytes});  p.start(intent);  p.load(js)  the page is there;  p.on(object, 'method()V', [arguments])
//   p.pass(ms)  time goes by for the app (p.live = true: real time instead);  p.seed  the order of the threads;  p.hook(name, object)  hears of every
//   call into Android just before it happens, in whatever thread
var fs = require('fs'), path = require('path'), net = require('net'), tls = require('tls'), D = require('./dex_check.js'), APP = require('../../host/app.js'), ADR = require('../../relay/addresses.js');
var table = D.api(fs.readFileSync(path.join(__dirname, 'android_api.txt'), 'utf8'));
function need(ok, what) { if (!ok) throw new Error(what); }

function Phone(dex, sdk, assets, seed) { // assets: {name: bytes}
  var self = this; this.seed = seed === undefined ? 1 : seed; this.may = false; this.wants = []; this.cards = { lo: [{ address: '127.0.0.1', cidr: '127.0.0.1/8' }, { address: '::1', cidr: '::1/128' }], wlan0: [{ address: '192.168.1.23', cidr: '192.168.1.23/24' }, { address: 'fe80::1', cidr: 'fe80::1/64' }] };
  this.names = {}; this.routes = {}; this.calls = []; this.lookups = []; this.trust = null; this.forgetful = false; this.live = false; this.crashed = null; this.threads = []; this.queue = []; this.naps = []; this.started = 0; this.socks = new Set();
  this.log = []; this.sdk = sdk; this.now = 100000n; this.sent = []; this.views = []; this.noWeb = false; this.disk = {}; this.toasts = []; this.asked = []; this.flags = null; this.back = 0; this.outside = []; this.deleted = []; this.fail = {};
  function thrown(t, message, cause) { return new D.Thrown({ type: t, message: message || null, cause: cause || null }); }
  var CALLS = {
    'Object.<init>': function () { }, 'Activity.<init>': function () { }, 'Activity.getIntent': function () { return self.intent; }, 'Activity.setContentView': function (o, a) { self.content = a[0]; }, 'Activity.getWindow': function () { return { a: 'window' }; }, 'Activity.moveTaskToBack': function (o, a) { need(a[0] === true, 'nonRoot'); self.back++; return true; },
    'Activity.startActivityForResult': function (o, a) { if (self.fail.picker) throw thrown('Ljava/lang/RuntimeException;'); self.asked.push([a[1], a[0]]); }, 'Activity.startActivity': function (o, a) { if (self.fail.view) throw thrown('Ljava/lang/RuntimeException;'); self.outside.push([a[0].action, a[0].data.text]); },
    'Context.getAssets': function () { return { a: 'assets' }; }, 'Context.getContentResolver': function () { return { a: 'resolver' }; }, 'AssetManager.open': function (o, a) { if (!assets[a[0]]) throw thrown('Ljava/io/IOException;'); return { bytes: assets[a[0]] }; },
    'FrameLayout.<init>': function (o) { o.kids = []; }, 'View.setBackgroundColor': function (o, a) { o.color = a[0] >>> 0; }, 'View.setOnApplyWindowInsetsListener': function (o, a) { o.edges = a[0]; }, 'View.setPadding': function (o, a) { o.pad = a; }, 'View.requestFocus': function () { return true; }, 'View.setSystemUiVisibility': function (o, a) { self.flags = a[0]; },
    'ViewGroup.removeAllViews': function (o) { o.kids = []; }, 'ViewGroup.addView': function (o, a) { need(a[0] && !a[0].dead, 'view'); o.kids.push(a[0]); }, 'ViewGroup.removeView': function (o, a) { o.kids = o.kids.filter(function (k) { return k !== a[0]; }); },
    'TextView.<init>': function () { }, 'TextView.setText': function (o, a) { o.text = a[0]; }, 'TextView.setTextColor': function () { }, 'TextView.setTextSize': function (o, a) { var f = new DataView(new ArrayBuffer(4)); f.setInt32(0, a[0]); o.size = f.getFloat32(0); }, 'TextView.setGravity': function () { }, 'TextView.setPadding': function () { },
    'WebView.<init>': function (o) { if (self.noWeb) throw thrown('Ljava/lang/RuntimeException;'); o.set = {}; self.views.push(o); }, 'WebView.setBackgroundColor': function (o, a) { o.color = a[0] >>> 0; }, 'WebView.getSettings': function (o) { return { set: o.set }; }, 'WebView.setWebViewClient': function (o, a) { o.client = a[0]; }, 'WebView.setWebChromeClient': function (o, a) { o.chrome = a[0]; },
    'WebView.loadUrl': function (o, a) { o.url = a[0]; self.log.push('load ' + a[0]); }, 'WebView.onPause': function (o) { o.asleep = true; }, 'WebView.onResume': function (o) { o.asleep = false; }, 'WebView.destroy': function (o) { need(self.content.kids.indexOf(o) < 0, 'destroyed while it can be seen'); o.dead = true; },
    'WebView.createWebMessageChannel': function () { var a = { a: 'port' }, b = { a: 'port', other: a }; a.other = b; return [a, b]; }, 'WebView.postWebMessage': function (o, a) { self.sent.push([a[1].text, a[0].text, a[0].ports]); },
    'WebMessage.<init>': function (o, a) { o.text = a[0]; o.ports = a[1]; }, 'WebMessage.getData': function (o) { return o.text; }, 'WebMessagePort.setWebMessageCallback': function (o, a) { o.ear = a[0]; }, 'WebMessagePort.postMessage': function (o, a) { if (o.closed) throw thrown('Ljava/lang/RuntimeException;'); var t = a[0].text; self.log.push('app says ' + t); if (o.other.js) setTimeout(function () { o.other.js(t); }, 0); },
    'WebMessagePort$WebMessageCallback.<init>': function () { }, 'WebViewClient.<init>': function () { }, 'WebChromeClient.<init>': function () { },
    'Uri.parse': function (o, a) { return uri(a[0]); }, 'Uri.getScheme': function (o) { return o.u.protocol.slice(0, -1); }, 'Uri.getHost': function (o) { return o.u.hostname || null; }, 'Uri.getPath': function (o) { return o.u.pathname; }, 'WebResourceRequest.getUrl': function (o) { return uri(o.url); }, 'WebResourceRequest.hasGesture': function (o) { return !!o.gesture; },
    'WebResourceResponse.<init>': function (o, a) { need(a[0] && a[1] && a[3] && (a[2] >= 100 && a[2] < 300 || a[2] >= 400 && a[2] < 600), 'answer'); o.kind = a[0]; o.code = a[2]; o.head = a[4].map; o.body = a[5].bytes; }, 'ByteArrayInputStream.<init>': function (o, a) { o.bytes = Buffer.from(a[0]); }, 'HashMap.<init>': function (o) { o.map = {}; }, 'HashMap.put': function (o, a) { o.map[a[0]] = a[1]; return null; }, 'HashMap.get': function (o, a) { return o.map[a[0]] || null; }, 'HashMap.remove': function (o, a) { var v = o.map[a[0]] || null; delete o.map[a[0]]; return v; }, 'HashMap.size': function (o) { return Object.keys(o.map).length; }, 'HashMap.clear': function (o) { o.map = {}; }, 'HashMap.values': function (o) { return { of: o }; }, 'Collection.toArray': function (o) { return Object.values(o.of.map); },
    'Intent.<init>': function (o, a) { o.action = a[0]; o.data = a[1]; o.extra = {}; o.cats = []; }, 'Intent.addCategory': function (o, a) { o.cats.push(a[0]); return o; }, 'Intent.setType': function (o, a) { o.type = a[0]; return o; }, 'Intent.putExtra': function (o, a) { o.extra[a[0]] = a[1]; return o; }, 'Intent.getAction': function (o) { return o.action || null; }, 'Intent.getData': function (o) { return o.data || null; }, 'Intent.getDataString': function (o) { return o.data ? o.data.text : null; }, 'Intent.getFlags': function (o) { return o.flags || 0; }, 'Intent.getStringExtra': function (o, a) { if (o.broken) throw thrown('Ljava/lang/RuntimeException;'); return o.extra && o.extra[a[0]] || null; }, 'Intent.getClipData': function (o) { return o.clip || null; },
    'ClipData.getItemCount': function (o) { return o.length; }, 'ClipData.getItemAt': function (o, a) { return { item: o[a[0]] }; }, 'ClipData$Item.getUri': function (o) { return o.item; }, 'ValueCallback.onReceiveValue': function (o, a) { need(!o.done, 'answered twice'); o.done = true; o.got = a[0]; }, 'WebChromeClient$FileChooserParams.getMode': function (o) { return o.mode; },
    'ContentResolver.openOutputStream': function (o, a) { if (self.fail.open || a[1] === 'wt' && self.fail.t) throw thrown('Ljava/lang/Exception;'); if (self.fail.nothing) return null; self.log.push('open ' + a[1]); return { file: a[0].text, d: [] }; }, 'OutputStream.write': function (o, a) { if (self.fail.write) throw thrown('Ljava/io/IOException;'); need(!o.closed, 'written after its end'); o.d.push(a[0]); }, 'OutputStream.close': function (o) { o.closed = true; if (self.fail.close) throw thrown('Ljava/io/IOException;'); self.disk[o.file] = Buffer.concat(o.d); }, 'ContentResolver.openInputStream': function (o, a) { return { bytes: self.disk[a[0].text] || Buffer.alloc(0) }; }, 'InputStream.read': function (o) { return o.bytes.length ? o.bytes[0] : -1; }, 'InputStream.close': function () { }, 'DocumentsContract.deleteDocument': function (o, a) { self.deleted.push(a[1].text); return true; },
    'Base64.decode': function (o, a) { if (/[^A-Za-z0-9+\/=]/.test(a[0])) throw thrown('Ljava/lang/RuntimeException;'); return Buffer.from(a[0], 'base64'); }, 'Toast.makeText': function (o, a) { return { text: a[1] }; }, 'Toast.show': function (o) { self.toasts.push(o.text); }, 'SystemClock.elapsedRealtime': function () { return self.time(); },
    'Window.getDecorView': function () { return {}; }, 'Window.setDecorFitsSystemWindows': function (o, a) { self.fits = a[0]; }, 'Window.getInsetsController': function () { return self.fail.bars ? null : { a: 'bars' }; }, 'WindowInsetsController.hide': function (o, a) { self.hidden = a[0]; }, 'WindowInsetsController.setSystemBarsBehavior': function (o, a) { self.behave = a[0]; },
    'WindowInsets$Type.systemBars': function () { return 7; }, 'WindowInsets$Type.ime': function () { return 8; }, 'WindowInsets$Type.displayCutout': function () { return 128; }, 'WindowInsets.getInsets': function (o, a) { need(a[0] === 143, 'kinds of edges'); return o.edges; }, 'WindowInsets.getSystemWindowInsetLeft': function (o) { return o.edges.left; }, 'WindowInsets.getSystemWindowInsetTop': function (o) { return o.edges.top; }, 'WindowInsets.getSystemWindowInsetRight': function (o) { return o.edges.right; }, 'WindowInsets.getSystemWindowInsetBottom': function (o) { return o.edges.bottom; }, 'WindowInsets.consumeSystemWindowInsets': function () { return 'consumed'; },
    'String.concat': function (o, a) { need(a[0] !== null, 'null'); return o + a[0]; }, 'String.equals': function (o, a) { return o === a[0]; }, 'String.indexOf': function (o, a) { return o.indexOf(typeof a[0] === 'number' ? String.fromCharCode(a[0]) : a[0]); }, 'String.length': function (o) { return o.length; }, 'String.startsWith': function (o, a) { return o.slice(0, a[0].length) === a[0]; }, 'String.substring': function (o, a) { var e = a.length > 1 ? a[1] : o.length; need(a[0] >= 0 && a[0] <= e && e <= o.length, 'behind the end'); return o.slice(a[0], e); },
    'String.charAt': function (o, a) { need(a[0] >= 0 && a[0] < o.length, 'no such letter'); return o.charCodeAt(a[0]); }, 'String.matches': function (o, a) { return new RegExp('^(?:' + a[0] + ')$').test(o); }, 'String.valueOf': function (o, a) { return String(a[0]); },
    'String.getBytes': function (o, a) { need(a[0] === 'ISO_8859_1', 'letters'); var b = new Int8Array(o.length), i; for (i = 0; i < b.length; i++) b[i] = o.charCodeAt(i) > 255 ? 63 : o.charCodeAt(i); return b; }, 'String.<init>': function (o, a) { need(a[1] === 0 && a[2] >= 0 && a[2] + a[3] <= a[0].length, 'bytes'); return view(a[0], a[2], a[3]).toString('latin1'); },
    'Integer.parseInt': function (o, a) { if (!/^[+-]?\d{1,10}$/.test(a[0]) || Math.abs(+a[0]) > 2147483647) throw thrown('Ljava/lang/NumberFormatException;'); return +a[0]; }
  };
  ['onCreate', 'onStart', 'onStop', 'onDestroy', 'onNewIntent', 'onActivityResult', 'onWindowFocusChanged'].forEach(function (n) { CALLS['Activity.' + n] = function (o, a, kind) { need(kind === 'super', 'called itself'); self.up = n; }; });
  ['setJavaScriptEnabled', 'setDomStorageEnabled', 'setMediaPlaybackRequiresUserGesture', 'setAllowFileAccess', 'setTextZoom'].forEach(function (n) { CALLS['WebSettings.' + n] = function (o, a) { o.set[n] = a[0]; }; });
  function view(b, at, n) { return Buffer.from(b.buffer, b.byteOffset + at, n); }
  // ---- permissions, and the new way to go back
  CALLS['Activity.onRequestPermissionsResult'] = CALLS['Activity.onStart'];
  CALLS['Context.checkSelfPermission'] = function (o, a) { need(a[0] === 'android.permission.RECORD_AUDIO', a[0]); return self.may ? 0 : -1; };
  CALLS['Activity.requestPermissions'] = function (o, a) { need(a[0].join() === 'android.permission.RECORD_AUDIO', 'asks for ' + a[0]); if (self.asking) { self.on(self.main, RESULT, [a[1], [], new Int32Array(0)]); return; } self.asking = true; self.wants.push(a[1]); };
  CALLS['PermissionRequest.getOrigin'] = function (o) { return uri(o.origin); }; CALLS['PermissionRequest.getResources'] = function (o) { return o.things; };
  CALLS['PermissionRequest.grant'] = function (o, a) { if (o.said) throw thrown('Ljava/lang/RuntimeException;', 'answered twice'); o.said = o.things.every(function (t) { return a[0].indexOf(t) >= 0; }) ? 'yes' : 'no'; }; CALLS['PermissionRequest.deny'] = function (o) { if (o.said) throw thrown('Ljava/lang/RuntimeException;', 'answered twice'); o.said = 'no'; };
  CALLS['Activity.getOnBackInvokedDispatcher'] = function () { return { a: 'dispatcher' }; }; CALLS['OnBackInvokedDispatcher.registerOnBackInvokedCallback'] = function (o, a) { need(a[0] === 0 && !self.gesture, 'rank'); self.gesture = a[1]; };
  var RESULT = 'onRequestPermissionsResult(I[Ljava/lang/String;[I)V';
  this.answer = function (yes) { need(self.asking, 'nobody has asked'); self.asking = false; self.may = yes; self.on(self.main, RESULT, [self.wants[self.wants.length - 1], ['android.permission.RECORD_AUDIO'], new Int32Array([yes ? 0 : -1])]); };

  // ---- time: what the app waits for with a limit
  this.time = function () { return self.live ? BigInt(Math.floor(performance.now())) : self.now; };
  function nap(ms, wake) { var n = { at: self.time() + BigInt(ms), wake: wake }; if (self.live) n.t = setTimeout(wake, ms); else { self.naps.push(n); } return function () { clearTimeout(n.t); self.naps = self.naps.filter(function (x) { return x !== n; }); }; }
  // Waits for test() to give something else than undefined (it may throw); poke() makes it look again. After ms: late(), 0: never.
  function waiting(o, what, test, ms, late) {
    if (!o.pokes) { o.pokes = []; o.poke = function () { o.pokes.slice().forEach(function (p) { p(); }); }; }
    return new D.Wait(what, new Promise(function (yes, no) {
      var stop = ms ? nap(ms, function () { end(late); }) : null;
      function end(f) { var v; try { v = f(); } catch (e) { done(); no(e); return; } if (v !== undefined) { done(); yes(v); } }
      function done() { o.pokes = o.pokes.filter(function (p) { return p !== look; }); if (stop) stop(); }
      function look() { end(test); }
      o.pokes.push(look); look();
    }));
  }
  function notHere() { if (self.m.thread === null) throw thrown('Landroid/os/NetworkOnMainThreadException;'); }

  // ---- threads, and the queue of the window's thread
  function random() { var t = self.seed = self.seed + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function few(n) { return Math.floor(random() * n); }
  function steps(t, n) { // some steps of a thread, until it waits
    var was = self.m.thread, r, e; self.m.thread = t; t.runs = true;
    try { while (n-- > 0 && t.ready) { e = t.err; t.err = null; r = e ? t.gen.throw(e) : t.gen.next(t.give); t.give = undefined; if (r.done) { t.ready = false; over(t); } else if (r.value instanceof D.Wait) { t.ready = false; t.waits = r.value.what; r.value.promise.then(function (v) { t.give = v; t.ready = true; kick(); }, function (e) { t.err = e; t.ready = true; kick(); }); } } }
    catch (e) { t.ready = false; over(t); self.crashed = self.crashed || (e.e ? 'uncaught ' + e.e.type + ' ' + e.e.message : e.stack); }
    self.m.thread = was; t.runs = false;
  }
  function over(t) { self.threads = self.threads.filter(function (x) { return x !== t; }); }
  function ready() { return self.threads.filter(function (t) { return t.ready && !t.runs; }); }
  function due() { return self.queue.length && self.queue[0].at <= self.time() ? self.queue[0] : null; }
  this.between = function () { if (self.deep || !self.threads.length || few(12)) return; var l = ready(); if (l.length) { self.deep = true; steps(l[few(l.length)], 1 + few(30)); self.deep = false; } };
  function kick() { if (!self.pumping) { self.pumping = true; setImmediate(pump); } }
  function pump() { // what a phone does between two moments of the test
    var n, l, q; self.pumping = false;
    for (n = 0; n < 400; n++) { l = ready(); q = due(); if (!l.length && !q) return; if (q && (!l.length || few(3) === 0)) { self.queue.shift(); try { self.on(q.r, 'run()V', []); } catch (e) { self.crashed = self.crashed || (e.e ? 'uncaught in the window: ' + e.e.type + ' ' + e.e.message : e.stack); } } else steps(l[few(l.length)], 1 + few(60)); }
    kick();
  }
  this.pass = async function (ms) { // so much time goes by, and everything that was waiting for it wakes up in its order
    var end = self.now + BigInt(ms), n, i; await wait(1); for (i = 0; i < 6; i++) await tick();
    for (; ;) { n = self.naps.map(function (x) { return x.at; }).concat(self.queue.map(function (x) { return x.at; })).reduce(function (a, b) { return a < b ? a : b; }, end); if (n > end) n = end; if (n > self.now) self.now = n; self.naps.filter(function (x) { return x.at <= self.now; }).forEach(function (x) { x.wake(); }); kick(); await wait(1); for (i = 0; i < 6; i++) await tick(); if (self.now >= end && !self.naps.some(function (x) { return x.at <= end; })) return; }
  };
  function later(r, ms) { var q = { at: self.time() + BigInt(ms), r: r }, i = self.queue.length; while (i && self.queue[i - 1].at > q.at) i--; self.queue.splice(i, 0, q); if (ms && self.live) setTimeout(kick, ms + 1); kick(); return true; }
  CALLS['Handler.<init>'] = function (o, a) { need(a[0] === 'window', 'whose queue'); }; CALLS['Looper.getMainLooper'] = function () { return 'window'; }; CALLS['Handler.post'] = function (o, a) { return later(a[0], 0); }; CALLS['Handler.postDelayed'] = function (o, a) { return later(a[0], Number(a[1])); };
  CALLS['Thread.<init>'] = function (o, a) { o.r = a[0]; }; CALLS['Thread.start'] = function (o) { if (self.fail.threads) throw thrown('Ljava/lang/OutOfMemoryError;', 'pthread_create failed'); need(!o.begun, 'begun twice'); o.begun = true; self.started++; var t = { ready: true, name: o.r.cls }; t.gen = self.m.exec(self.m.method(o.r.cls, 'run()V'), [o.r]); self.threads.push(t); kick(); };
  CALLS['Semaphore.<init>'] = function (o, a) { o.n = a[0]; }; CALLS['Semaphore.release'] = function (o, a) { need(a[0] >= 0 && o.n + a[0] < 2147483648, 'too much given back'); o.n += a[0]; if (o.poke) o.poke(); };
  CALLS['Semaphore.tryAcquire'] = function (o, a) { need(a[2] === 'MILLISECONDS', 'unit'); return waiting(o, 'room', function () { if (o.n >= a[0]) { o.n -= a[0]; return true; } }, Number(a[1]), function () { return false; }); };
  CALLS['LinkedBlockingQueue.<init>'] = function (o) { o.q = []; }; CALLS['LinkedBlockingQueue.offer'] = function (o, a) { need(a[0] !== null, 'null'); o.q.push(a[0]); if (o.poke) o.poke(); return true; }; CALLS['LinkedBlockingQueue.take'] = function (o) { return waiting(o, 'mail', function () { if (o.q.length) return o.q.shift(); }); };
  CALLS['ArrayList.<init>'] = function (o) { o.l = []; }; CALLS['ArrayList.add'] = function (o, a) { o.l.push(a[0]); return true; }; CALLS['ArrayList.addAll'] = function (o, a) { o.l = o.l.concat(a[0].l); return true; }; CALLS['ArrayList.get'] = function (o, a) { need(a[0] >= 0 && a[0] < o.l.length, 'outside'); return o.l[a[0]]; }; CALLS['ArrayList.size'] = function (o) { return o.l.length; };
  CALLS['Throwable.getMessage'] = function (o) { return o.message || null; }; CALLS['Throwable.getCause'] = function (o) { return o.cause || null; };
  ['SocketException', 'SSLPeerUnverifiedException'].forEach(function (n) { CALLS[n + '.<init>'] = function (o, a) { o.message = a[0]; }; });

  // ---- names and addresses
  function bytes(t) { var a = ADR.parse4(t), b = a ? null : ADR.parse6(t); if (b) { a = []; b.forEach(function (g) { a.push(g >> 8, g & 255); }); } need(a, 'an address of the test: ' + t); return new Int8Array(a); }
  function address(b) { b = new Int8Array(b); need(b.length === 4 || b.length === 16, 'length'); if (b.length === 16 && b.slice(0, 10).every(function (v) { return v === 0; }) && b[10] === -1 && b[11] === -1) b = b.slice(12); return { made: 'java.net.InetAddress', b: b }; } // Java makes the old kind out of ::ffff:1.2.3.4
  function shown(b) { var g = [], i; if (b.length === 4) return Array.from(b, function (v) { return v & 255; }).join('.'); for (i = 0; i < 16; i += 2) g.push(((b[i] & 255) << 8 | b[i + 1] & 255).toString(16)); return g.join(':'); }
  this.address = function (t) { return address(bytes(t)); }; this.bytes = bytes; this.shown = shown;
  CALLS['InetAddress.getAllByName'] = function (o, a) {
    notHere(); self.lookups.push(a[0]); var l = self.names[a[0]], n = { };
    if (self.fail.net) throw thrown('Ljava/lang/SecurityException;', 'Permission denied (missing INTERNET permission?)');
    return waiting(n, 'the name ' + a[0], function () { if (l === 'silent') return undefined; if (!l) throw thrown('Ljava/net/UnknownHostException;', 'Unable to resolve host "' + a[0] + '": No address associated with hostname'); return l.map(function (t) { return address(bytes(t)); }); });
  };
  CALLS['InetAddress.getByAddress'] = function (o, a) { return address(a[0]); }; CALLS['InetAddress.getAddress'] = function (o) { return new Int8Array(o.b); };
  CALLS['InetAddress.isLoopbackAddress'] = function (o) { return o.b.length === 4 ? o.b[0] === 127 : shown(o.b) === '0:0:0:0:0:0:0:1'; }; CALLS['InetAddress.isLinkLocalAddress'] = function (o) { return o.b.length === 4 ? shown(o.b).indexOf('169.254.') === 0 : (o.b[0] & 255) === 0xfe && (o.b[1] & 0xc0) === 0x80; };
  CALLS['NetworkInterface.getNetworkInterfaces'] = function () { if (self.fail.cards) throw thrown('Ljava/net/SocketException;', 'cards'); return self.cards ? { l: Object.keys(self.cards).map(function (k) { return { made: 'java.net.NetworkInterface', l: self.cards[k] }; }) } : null; };
  CALLS['Enumeration.hasMoreElements'] = function (o) { return o.l.length > 0; }; CALLS['Enumeration.nextElement'] = function (o) { return o.l.shift(); };
  CALLS['NetworkInterface.getInterfaceAddresses'] = function (o) { return { l: o.l.map(function (c) { return c && { made: 'java.net.InterfaceAddress', c: c }; }) }; };
  CALLS['InterfaceAddress.getAddress'] = function (o) { return address(bytes(o.c.address.split('%')[0])); }; CALLS['InterfaceAddress.getNetworkPrefixLength'] = function (o) { return o.c.cidr ? +o.c.cidr.split('/')[1] : -1; };
  CALLS['InetSocketAddress.<init>'] = function (o, a) { need(a[0].b, 'an address, not a name'); o.ip = shown(a[0].b); o.port = a[1]; };

  // ---- sockets
  function broken(m) { return thrown('Ljava/net/SocketException;', m); }
  function watch(o, node) { o.node = node; o.ended = false; o.bad = null; node.on('readable', function () { o.poke && o.poke(); }); node.on('end', function () { o.ended = true; o.poke && o.poke(); }); node.on('error', function (e) { o.bad = e; o.poke && o.poke(); }); node.on('close', function () { o.ended = true; o.poke && o.poke(); }); }
  CALLS['Socket.<init>'] = function (o, a) { need(a[0] === 'NO_PROXY', 'a detour'); o.timeout = 0; self.socks.add(o); };
  CALLS['Socket.connect'] = function (o, a) {
    notHere(); if (o.closed) throw broken('Socket is closed'); var k = a[0].ip + ':' + a[0].port, to = self.routes[k], up = false; self.calls.push(k);
    if (to === undefined) throw thrown('Ljava/net/ConnectException;', 'failed to connect to /' + a[0].ip + ' (port ' + a[0].port + ') after ' + a[1] + 'ms: connect failed: ENETUNREACH (Network is unreachable)');
    if (to === 'refused') throw thrown('Ljava/net/ConnectException;', 'failed to connect to /' + a[0].ip + ' (port ' + a[0].port + ') after ' + a[1] + 'ms: isConnected failed: ECONNREFUSED (Connection refused)'); if (to === 'away') throw thrown('Ljava/net/NoRouteToHostException;', 'Host unreachable');
    if (to !== 'silent') { need(typeof to === 'number', 'route'); watch(o, net.connect({ host: '127.0.0.1', port: to, allowHalfOpen: true })); o.node.on('connect', function () { up = true; o.poke && o.poke(); }); }
    return waiting(o, 'a connection', function () { if (o.closed) throw broken('Socket closed'); if (o.bad) throw thrown('Ljava/net/ConnectException;', String(o.bad.message)); return up || undefined; }, a[1], function () { throw thrown('Ljava/net/SocketTimeoutException;', 'failed to connect after ' + a[1] + 'ms'); });
  };
  CALLS['Socket.setTcpNoDelay'] = function (o) { if (o.closed) throw broken('Socket is closed'); }; CALLS['Socket.setSoTimeout'] = function (o, a) { if (o.closed) throw broken('Socket is closed'); (o.top || o).timeout = o.timeout = a[0]; };
  CALLS['Socket.getInputStream'] = function (o) { if (o.closed) throw broken('Socket is closed'); return { of: o }; }; CALLS['Socket.getOutputStream'] = function (o) { if (o.closed) throw broken('Socket is closed'); return { of: o }; };
  CALLS['Socket.close'] = function (o) { // with TLS it says goodbye over the net
    if (o.raw && !o.closed) notHere(); if (o.closed) return; o.closed = true; self.socks.delete(o); if (o.raw) { o.raw.closed = true; self.socks.delete(o.raw); if (o.node) o.node.end(); } var n = o.node; if (n) setImmediate(function () { n.destroy(); }); if (o.poke) o.poke(); if (o.top && o.top.poke) o.top.poke();
  };
  var read1 = CALLS['InputStream.read'], write1 = CALLS['OutputStream.write'];
  CALLS['InputStream.read'] = function (o, a) {
    if (!o.of) return read1(o); var s = o.of, b = a[0]; notHere();
    return waiting(s, 'bytes', function () { if (s.closed || s.raw && s.raw.closed) throw broken('Socket closed'); var n = Math.min(b.length, s.node.readableLength, s.raw ? 16384 : b.length), d; if (n) { d = s.node.read(n); view(b, 0, n).set(d); return n; } if (s.bad) throw broken('Software caused connection abort'); if (!s.ended) s.node.read(0); return s.ended ? -1 : undefined; }, s.timeout, function () { throw thrown('Ljava/net/SocketTimeoutException;', 'Read timed out'); });
  };
  CALLS['OutputStream.write'] = function (o, a) {
    if (!o.of) return write1(o, a); var s = o.of, done = false, bad = null; notHere(); if (s.closed) throw broken('Socket closed'); need(a[1] >= 0 && a[1] + a[2] <= a[0].length, 'bytes outside');
    s.node.write(Buffer.from(view(a[0], a[1], a[2])), function (e) { done = true; bad = e; s.poke && s.poke(); });
    return waiting(s, 'the other side', function () { if (s.closed) throw broken('Socket closed'); if (bad || s.bad) throw broken('Broken pipe'); return done ? null : undefined; });
  };
  // ---- TLS. Like the real one it does not look at the name in the certificate unless it is told to; forgetful: not even then.
  CALLS['SSLSocketFactory.getDefault'] = function () { return { made: 'javax.net.ssl.SSLSocketFactory' }; };
  CALLS['SSLSocketFactory.createSocket'] = function (o, a) { need(a[0].node && a[3] === true, 'over an open one, and both close together'); if (a[0].closed) throw broken('Socket is closed'); var s = { made: 'javax.net.ssl.SSLSocket', raw: a[0], host: a[1], timeout: a[0].timeout, set: { protocols: ['TLSv1', 'TLSv1.1', 'TLSv1.2'], names: null } }; a[0].top = s; self.socks.add(s); return s; };
  CALLS['SSLSocket.getSSLParameters'] = function (o) { return { set: Object.assign({}, o.set) }; }; CALLS['SSLParameters.setProtocols'] = function (o, a) { o.set.protocols = a[0]; }; CALLS['SSLParameters.setEndpointIdentificationAlgorithm'] = function (o, a) { o.set.names = a[0]; };
  CALLS['SSLSocket.setSSLParameters'] = function (o, a) { if (a[0].set.protocols.some(function (p) { return !p || p === 'TLSv1.3' && self.sdk < 29; })) throw thrown('Ljava/lang/IllegalArgumentException;', 'protocol is not supported'); o.set = a[0].set; };
  function badCertificate(c) { var P = 'Ljava/security/cert/', deep = c === 'CERT_HAS_EXPIRED' ? thrown(P + 'CertificateExpiredException;').e : c === 'CERT_NOT_YET_VALID' ? thrown(P + 'CertificateNotYetValidException;').e : null; return thrown('Ljavax/net/ssl/SSLHandshakeException;', c, c === 'name' ? thrown(P + 'CertificateException;', 'names').e : thrown(P + 'CertificateException;', c, thrown(P + 'CertPathValidatorException;', c, deep).e).e); }
  CALLS['SSLSocket.startHandshake'] = function (o) {
    notHere(); if (o.closed) throw broken('Socket is closed'); var up = false, l = o.set.protocols.slice().sort(), t = tls.connect({ socket: o.raw.node, servername: net.isIP(o.host) ? undefined : o.host, ca: self.trust || [], rejectUnauthorized: false, checkServerIdentity: function () { }, minVersion: l[0], maxVersion: l[l.length - 1] });
    watch(o, t); t.on('secureConnect', function () { up = true; o.poke && o.poke(); }); self.shook = { host: o.host, protocols: l, names: o.set.names };
    return waiting(o, 'a handshake', function () { if (o.closed) throw broken('Socket closed'); if (up) { if (!t.authorized) throw badCertificate(String(t.authorizationError && t.authorizationError.code || t.authorizationError)); if (o.set.names === 'HTTPS' && !self.forgetful && tls.checkServerIdentity(o.host, t.getPeerCertificate())) throw badCertificate('name'); return null; } if (o.bad || o.ended) throw thrown('Ljavax/net/ssl/SSLHandshakeException;', 'Connection closed by peer'); }, o.timeout, function () { throw thrown('Ljava/net/SocketTimeoutException;', 'Read timed out'); });
  };
  CALLS['SSLSocket.getSession'] = function (o) { return { of: o }; }; CALLS['HttpsURLConnection.getDefaultHostnameVerifier'] = function () { return { a: 'verifier' }; }; CALLS['HostnameVerifier.verify'] = function (o, a) { return !tls.checkServerIdentity(a[0], a[1].of.node.getPeerCertificate()); };
  this.close = function () { self.socks.forEach(function (o) { if (o.node) o.node.destroy(); }); };

  function uri(t) { return { text: t, u: new URL(t) }; } this.uri = uri;
  var world = { between: this.between, make: function (n) { var t = 'L' + n.replace(/\./g, '/') + ';'; return self.m.is(t, 'Ljava/lang/Throwable;') ? { type: t } : { made: n }; }, call: function (n, on, a, kind) { var s = n.replace(/^.*\.(?=[^.]+\.[^.]+$)/, ''); if (!CALLS[s]) throw new Error('stand-in without ' + s); if (self.hook) self.hook(s, on); return CALLS[s](on, a, kind); }, get: function (n, on) { return /SDK_INT/.test(n) ? self.sdk : /\.(NO_PROXY|MILLISECONDS|ISO_8859_1|CONSUMED)$/.test(n) ? (/CONSUMED/.test(n) ? 'consumed' : n.replace(/^.*\./, '')) : on[n.replace(/^.*\./, '')]; } };
  this.m = new D.Machine(dex, table, world); var P = 'Lio/github/cla5hr/lantern/';
  this.main = this.m.create(P + 'Main;'); this.on(this.main, '<init>()V', []);
}
Phone.prototype.on = function (o, s, args) { return this.m.invoke(o.cls, s, [o].concat(args || [])); };
Phone.prototype.start = function (intent, old) { this.intent = intent || null; this.on(this.main, 'onCreate(Landroid/os/Bundle;)V', [old ? {} : null]); this.on(this.main, 'onStart()V'); need(this.up === 'onStart', 'super'); return this.web(); };
Phone.prototype.web = function () { return this.main.f.web; };
Phone.prototype.load = function (js) { // the page is there: js, host/app.js, gets what a page would get
  var w = this.web(), n = this.sent.length, m; this.on(w.client, 'onPageStarted(Landroid/webkit/WebView;Ljava/lang/String;Landroid/graphics/Bitmap;)V', [w, w.url, null]); this.on(w.client, 'onPageFinished(Landroid/webkit/WebView;Ljava/lang/String;)V', [w, w.url]); this.on(w.client, 'onPageFinished(Landroid/webkit/WebView;Ljava/lang/String;)V', [w, w.url + '#x']);
  need(this.sent.length === n + 1, 'one channel for a page'); m = this.sent[n]; need(m[0] === 'https://lantern.localhost' && m[2].length === 1, 'only for our own page');
  var self = this, port = { postMessage: function (t) { setTimeout(function () { self.log.push('page says ' + t.slice(0, 40)); var ear = m[2][0].other.ear; self.on(ear, 'onMessage(Landroid/webkit/WebMessagePort;Landroid/webkit/WebMessage;)V', [{}, { text: t }]); }, 0); } }; m[2][0].js = function (t) { if (port.onmessage) port.onmessage({ data: t }); }; if (js) js({ data: m[1], ports: [port] }); return port;
};
Phone.prototype.ask = function (url, more) { var w = this.web(); return this.on(w.client, 'shouldInterceptRequest(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Landroid/webkit/WebResourceResponse;', [w, Object.assign({ url: url }, more)]); };
Phone.prototype.go = function (url, gesture) { var w = this.web(); return !!this.on(w.client, 'shouldOverrideUrlLoading(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Z', [w, { url: url, gesture: gesture }]); };
Phone.prototype.result = function (q, r, i) { this.on(this.main, 'onActivityResult(IILandroid/content/Intent;)V', [q, r, i || null]); };
Phone.prototype.choose = function (mode) { var w = this.web(), c = { mode: mode }, r = this.on(w.chrome, 'onShowFileChooser(Landroid/webkit/WebView;Landroid/webkit/ValueCallback;Landroid/webkit/WebChromeClient$FileChooserParams;)Z', [w, c, { mode: mode }]); c.shown = !!r; return c; };
function page() { var on = {}, w = { location: { protocol: 'https:', hostname: APP.HOST, search: '' }, navigator: {}, addEventListener: function (n, f) { on[n] = f; } }, a = APP.create(w); a.ear = function (e) { on.message(e); }; return a; }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function tick() { return new Promise(function (r) { setImmediate(r); }); }
async function until(f) { for (var i = 0, end = Date.now() + 3000 * (+process.env.LANTERN_PATIENCE || 1); Date.now() < end && !f(); i++) await (i % 50 < 40 ? tick() : wait(1)); return f(); }
if (typeof FileReader === 'undefined') { global.FileReader = function () { }; FileReader.prototype.readAsDataURL = function (b) { var s = this; b.arrayBuffer().then(function (d) { if (FileReader.left-- === 0) { s.onerror(); return; } s.result = 'data:;base64,' + Buffer.from(d).toString('base64'); s.onload(); }); }; }

module.exports = { Phone: Phone, page: page, wait: wait, until: until, table: table };
