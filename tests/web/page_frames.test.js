'use strict';
// Pages in pages: what frames show, what the scripts of two pages may do with each other, and what they may not.
// Pages of three hosts are served from this file; tests/web/page_run.tlw plays the steps.
//   node tests/web/page_frames.test.js [-v] [--plain | --check] [part of a name]
var path = require('path'), fs = require('fs'), U = require('../../host/usermode.js'), C = require('../../toolchain/compile.js');
var ROOT = path.join(__dirname, '../..'), dir = path.join(ROOT, 'build/tmp-net/frames-' + process.pid), args = process.argv.slice(2), verbose = args.indexOf('-v') >= 0, only = args.filter(function (a) { return a[0] !== '-'; })[0];
process.on('exit', function () { fs.rmSync(dir, { recursive: true, force: true }); }); // a folder of its own: several of these may run at once
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, 'home'), { recursive: true }); fs.mkdirSync(path.join(dir, 'tmp'));
fs.writeFileSync(path.join(dir, 'home/secret.txt'), 'a secret of this machine'); fs.mkdirSync(path.join(dir, 'home/Downloads'));
fs.writeFileSync(path.join(dir, 'home/Downloads/beside.txt'), 'beside'); fs.writeFileSync(path.join(dir, 'home/Downloads/saved.html'), '<script>["beside.txt","../secret.txt","x%2F..%2F..%2Fsecret.txt","/home/secret.txt","http://a.example/two"].forEach(function(u){fetch(u).then(function(r){return r.text()}).then(function(t){console.log(u+": "+t)},function(e){console.log(u+": "+e.name)})});localStorage.a=1;console.log(localStorage.a)</script>');
var H = 'text/html', B = '<!DOCTYPE html><body style="margin:0">';
// say(what, function): prints the result or the name of the error
var SAY = '<script>function say(w,f){var r;try{r=f()}catch(e){r="!"+e.name}console.log(w+" "+r)}</script>';
var pages = {
  '/two': [H, '<title>Two</title><p>two'],
  '/outer': [H, '<title>Outer</title>' + B + '<p style="margin:0;height:20px">top</p><iframe id=f name=inner src=/inner width=300 height=200 style="border:0"></iframe><iframe id=g srcdoc="<title>doc</title><p>from the attribute"></iframe>'],
  '/inner': [H, '<title>Inner</title>' + B.replace('margin:0', 'margin:0;background:#fc0') + '<a id=a href=/inner2 style="display:block;height:30px">next</a><input id=i style="display:block"><a href=/two target=_blank style="display:block;height:30px;margin-top:20px" id=b title="a hint">new</a><a href=/two target=_top style="display:block;height:30px" id=c>top</a><p style="height:900px">long</p>'],
  '/inner2': [H, '<title>Inner two</title><p>second'],
  '/lazy': [H, '<title>Lazy</title><p style="height:5000px">x</p><iframe id=f loading=lazy src=/inner2></iframe>'],
  '/self': [H, '<title>Self</title><iframe src=/self></iframe>'],
  '/names': [H, '<title>Names</title>' + B + '<a id=a href=/two target=one style="display:block;height:30px">a</a><form action=/two target=two><button id=b>b</button></form><iframe name=one src=/inner2></iframe><iframe name=two src=/inner2></iframe>'],
  '/near': [H, '<title>Near</title>' + SAY + '<iframe id=f name=kid src=/kid></iframe><script>var here=5;function add(a,b){return a+b}document.getElementById("f").onload=function(){var w=this.contentWindow,d=this.contentDocument;' +
    'say("same", function(){return [w===frames[0], w===kid, w===window.kid, w.parent===window, w.top===window, w.document===d, w.self===w, frames.length, w.closed]});' +
    'say("text", function(){return d.getElementById("p").textContent+" "+d.title+" "+d.querySelectorAll("p").length});' +
    'say("change", function(){d.getElementById("p").textContent="changed";d.body.appendChild(d.createElement("p")).id="q";d.body.style.color="red";return d.body.innerHTML.replace(/<script.*/,"")});' +
    'say("values", function(){return [w.num, w.obj.a.b, w.obj.list.length, w.obj.list[1], Array.isArray(w.obj.list), typeof w.twice, w.twice(21), w.big===12n, Object.keys(w.obj), "a" in w.obj, "z" in w.obj]});' +
    'say("set", function(){w.obj.z=here;w.num=8;delete w.obj.a;w.fromHere=function(x){return x*here};return w.look()});' +
    'say("back", function(){return w.askUp()});' +
    'say("throws", function(){return w.fails()});' +
    'say("their classes", function(){return [w.obj instanceof Object, w.obj instanceof w.Object, new w.Thing(3).n, new w.Date(5).getTime(), w.Array.isArray([])]});' +
    'say("for of", function(){var s="";for(var x of w.obj.list)s+=x;return s+JSON.stringify(w.obj)});' +
    'say("listens", function(){var n=0;d.addEventListener("ping",function(e){n+=e.detail});d.dispatchEvent(new w.CustomEvent("ping",{detail:4}));return n});' +
    'say("symbols", function(){return Object.prototype.toString.call(w.obj.list)+typeof w.obj.list[Symbol.iterator]});' +
    'say("write", function(){d.open();d.write("<title>new</title><b>x");d.close();return d.title});}</script>'],
  '/kid': [H, '<title>Kid</title><p id=p>kid</p><script>var num=7,big=12n,obj={a:{b:6},list:[1,2,3]};function twice(x){return 2*x}function look(){return [obj.z,num,"a" in obj,fromHere(3)]}function askUp(){return [parent.here,parent.add(2,3),parent.document.title,frameElement.id,top===parent,window.name]}function fails(){throw new RangeError("no")}var Thing=class{constructor(n){this.n=n}}</script>'],
  '/far': [H, '<title>Far</title>' + SAY + '<iframe id=f src=http://b.example/spy></iframe><script>var secret="s3";document.cookie="mine=1";localStorage.setItem("k","v");onmessage=function(e){console.log("got "+JSON.stringify(e.data)+" "+e.origin+" "+(e.source===f.contentWindow))};var f=document.getElementById("f");f.onload=function(){var w=f.contentWindow;' +
    'say("document", function(){return w.document});say("contentDocument", function(){return f.contentDocument});say("variable", function(){return w.spied});say("write", function(){w.x=1});say("href", function(){return w.location.href});say("keys", function(){return Object.keys(w).length});say("has", function(){return "x" in w});say("eval", function(){return w.eval("1")});say("describe", function(){return Object.getOwnPropertyDescriptor(w,"document")});say("proto", function(){return Object.getPrototypeOf(w)});say("allowed", function(){return [w.closed,w.length,w.parent===window,w.self===w,typeof w.postMessage,typeof w.then]});' +
    'w.postMessage({hello:[1,{a:2}]},"*");w.postMessage("not for you","http://c.example");w.postMessage("for you","http://b.example")}</script>'],
  '/spy': [H, '<title>Spy</title>' + SAY + '<script>var spied=1;onmessage=function(e){console.log("spy got "+JSON.stringify(e.data)+" "+e.origin);e.source.postMessage("answer",e.origin)};say("up", function(){return parent.secret});say("up document", function(){return top.document});say("frameElement", function(){return frameElement});say("cookie", function(){return document.cookie});say("storage", function(){return localStorage.getItem("k")});say("names", function(){return [parent!==window,top===parent,location.host]})</script>'],
  '/boxes': [H, '<title>Boxes</title>' + SAY + '<iframe id=a sandbox src=/boxed></iframe><iframe id=b sandbox="allow-scripts" src=/boxed></iframe><iframe id=c sandbox="allow-scripts allow-same-origin" src=/boxed></iframe><script>var secret="s3";document.cookie="mine=1";onload=function(){say("a", function(){return a.contentDocument});say("b", function(){return b.contentDocument});say("c", function(){return c.contentDocument.title})}</script>'],
  '/boxed': [H, '<title>Boxed</title>' + SAY + '<script>say("in the box", function(){return origin});say("up", function(){return parent.secret});say("cookie", function(){return document.cookie});say("storage", function(){return typeof localStorage});say("dialog", function(){return confirm("?")});say("lead away", function(){top.location="/two"})</script>'],
  '/clone': [H, '<title>Clone</title><iframe id=f src=/echo></iframe><script>onmessage=function(e){var d=e.data;console.log([d.date instanceof Date&&d.date.getTime(),d.map.get("k"),d.set.has(3),d.re.source,d.bytes instanceof Uint8Array&&d.bytes[1],d.self===d,Object.is(d.zero,-0),isNaN(d.nan),"u" in d,d.big===9n,d.err instanceof TypeError&&d.err.message,d.text,d.hole.length,1 in d.hole])};document.getElementById("f").onload=function(){var o={date:new Date(77),map:new Map([["k",[1]]]),set:new Set([3]),re:/a+/g,bytes:new Uint8Array([4,5]),zero:-0,nan:NaN,u:undefined,big:9n,err:new TypeError("t"),text:"\\ud83d\\ude00\\u00e9",hole:[1,,3]};o.self=o;this.contentWindow.postMessage(o,"*");try{this.contentWindow.postMessage(function(){},"*")}catch(e){console.log(e.name)}}</script>'],
  '/echo': [H, '<script>onmessage=function(e){e.source.postMessage(e.data,"*")}</script>'],
  '/chat': [H, '<title>Chat</title><iframe src=/chatter></iframe><iframe src=/chatter></iframe><script>var n=0;onmessage=function(e){n+=e.data;if(n<40)e.source.postMessage(1);else console.log("enough "+n)}</script>'],
  '/chatter': [H, '<script>onmessage=function(e){parent.postMessage(e.data+1)};parent.postMessage(1);</script>'],
  '/files': [H, '<title>Files</title><iframe id=f src="file:///home/secret.txt"></iframe><iframe id=g src="about:bookmarks"></iframe><iframe id=h src="javascript:1"></iframe>'],
  '/thief': [H, '<title>Thief</title>' + SAY + '<iframe id=f srcdoc="<title>doc</title><img src=file:///home/secret.txt><script>var x=new XMLHttpRequest();x.open(\'GET\',\'file:///home/secret.txt\');x.onload=x.onerror=function(e){console.log(\'xhr \'+e.type+\' \'+x.responseText)};x.send();fetch(\'about:bookmarks\').catch(function(e){console.log(\'fetch \'+e.message)});location=\'file:///home/secret.txt\'</script>"></iframe><iframe id=g sandbox="allow-scripts" srcdoc="<script>fetch(\'file:///home/secret.txt\').catch(function(e){console.log(\'boxed \'+e.message)});location=\'file:///home/secret.txt\'</script>"></iframe><script>fetch("file:///home/secret.txt").catch(function(e){console.log("page "+e.message)});location="file:///home/secret.txt"</script>'],
  '/quiet': [H, '<title>Quiet</title><iframe id=f sandbox="allow-same-origin" srcdoc="<title>q</title><p><noscript>no scripts</noscript><b id=x onclick=parent.hit=1>x</b><a id=j href=javascript:parent.hit=2>j</a><script>parent.hit=3<\/script><script type=module>parent.hit=4<\/script><img src=/none onerror=parent.hit=5>"></iframe><script>var hit=0;f.onload=function(){var d=f.contentDocument;console.log(d.title,[d.body.className],d.querySelector("noscript").textContent,d.querySelectorAll("b").length);d.getElementById("x").click();d.getElementById("j").click();var s=d.createElement("script");s.textContent="parent.hit=6";d.body.append(s);d.body.insertAdjacentHTML("beforeend","<i>i</i>");setTimeout(function(){console.log("hit",hit,d.querySelector("i").textContent)},50)}</script>'],
  '/open': [H, '<title>Open line</title>'], '/safe': [H, '<title>Safe</title><img id=i src=http://a.example/p.png onerror="console.log(\'picture asked\')"><script src=http://a.example/s.js onerror="console.log(\'no script\')"></script><iframe id=f src=http://a.example/two></iframe><script>fetch("http://a.example/two").catch(function(e){console.log(e.message)});fetch("https://a.example/two").then(function(r){console.log("safe "+r.status)})</script>'],
  '/loop': [H, '', '/loop'], '/loop2': [H, '', 'file:///home/secret.txt'], '/loop3': [H, '', 'javascript:alert(1)'], '/hop': [H, '', 'http://b.example/two'], '/hops': [H, '<title>Hops</title><script>["/loop","/loop2","/loop3","/hop"].forEach(function(u){fetch(u).then(function(r){console.log(u+" "+r.status)},function(e){console.log(u+" "+e.message)})})</script>'],
  '/longest': [H, '<title>Longest</title><script>var u="/"+"x".repeat(4e5);fetch(u).catch(function(e){console.log(e.message)});history.replaceState(1,"","/"+"y".repeat(50000));console.log(location.href.length);location=u</script>'],
  '/gone': [H, '<title>Gone</title><iframe id=f src=/kid></iframe><script>document.getElementById("f").onload=function(){this.onload=null;var w=this.contentWindow,o=w.obj;this.remove();console.log("left", frames.length);setTimeout(function(){console.log(w.closed);try{o.a}catch(e){console.log(e.name)}},50)}</script>'],
  '/suicide': [H, '<title>Suicide</title><iframe id=f src=/end></iframe><script>function drop(){document.getElementById("f").remove();return "dropped"}</script>'],
  '/end': [H, '<script>console.log(parent.drop());console.log("still running")</script>'],
  '/again': [H, '<title>Again</title><script>var n=0;function next(){n++;if(n<4)document.getElementById("f").srcdoc="<script>parent.next()</"+"script>";else console.log("turned "+n)}</script><iframe id=f src=/turn></iframe>'],
  '/turn': [H, '<script>parent.next();console.log("after")</script>'],
  '/made': [H, '<title>Made</title><script>var f=document.createElement("iframe");console.log(f.contentWindow);document.body||document.write("<body>");document.body.appendChild(f);console.log(typeof f.contentWindow,f.contentDocument.body.childNodes.length,f.contentWindow.location.href);f.contentDocument.body.innerHTML="<p>hi</p>";console.log(f.contentWindow.Array!==Array,f.contentDocument.querySelector("p").textContent)</script>']
};
function open() {
  var inp = '', out = null, closed = false;
  function answer() {
    var k = inp.indexOf('\r\n\r\n'); if (k < 0) return;
    var p = pages[inp.split('\r\n')[0].split(' ')[1].split('?')[0]]; inp = ''; var body = Buffer.from(p ? p[1] : 'nothing here');
    out = Buffer.concat([Buffer.from('HTTP/1.1 ' + (p && p[2] ? '302 Found\r\nLocation: ' + p[2] : p ? '200 OK' : '404 Not Found') + '\r\nContent-Type: ' + (p ? p[0] : H) + '\r\nContent-Length: ' + body.length + '\r\n\r\n'), body]);
  }
  return {
    status: function () { return closed ? 3 : 2; }, send: function (b) { inp += Buffer.from(b).toString('latin1'); answer(); return b.length; },
    recv: function (max) { if (!out) return closed ? new Uint8Array(0) : -11; var b = out.subarray(0, max); out = out.length > b.length ? out.subarray(b.length) : null; return new Uint8Array(b); }, close: function () { closed = true; }
  };
}
var net = { open: function () { return open(); } }, A = 'open http://a.example', D = 'document http://a.example';
// [name, steps, expected lines]. Lines in a list of their own may come in any order (two pages load side by side).
var cases = [
  ['a frame', [A + '/outer', 'wait 60', 'frames', 'click 20,35', 'wait 100', 'frames', 'url'], [D + '/outer', 'frame inner 300 x 200 http://a.example/inner Inner', 'frame  300 x 150 about:srcdoc doc', 'frame inner 300 x 200 http://a.example/inner2 Inner two', 'frame  300 x 150 about:srcdoc doc', 'url: http://a.example/outer']],
  ['mouse, keys and wheel', [A + '/outer', 'click 30,60', 'type hey', 'focus', 'js console.log(frames[0].document.querySelector("#i").value,document.activeElement.id)', 'wheel 30,80,3', 'wait 60', 'js console.log(frames[0].scrollY>0)', 'scroll', 'wheel 30,80,-9', 'click 30,105', 'url'], [D + '/outer', 'focus: f', 'log: hey f', 'log: true', 'scroll 0 0', 'window http://a.example/two', 'url: http://a.example/outer']],
  ['out of the frame', [A + '/outer', 'click 30,130', 'done', 'url'], [D + '/outer', D + '/two', 'url: http://a.example/two']],
  ['links and forms with the name of a frame', [A + '/names', 'click 10,10', 'done', 'wait 50', 'tap #b', 'done', 'wait 50', 'frames'], [D + '/names', 'frame one 300 x 150 http://a.example/two Two', 'frame two 300 x 150 http://a.example/two? Two']],
  ['loading=lazy', [A + '/lazy', 'wait 50', 'frames', 'scrollto 0,4900', 'wait 100', 'frames'], [D + '/lazy', 'frame  300 x 150 about:blank ', 'frame  300 x 150 http://a.example/inner2 Inner two']],
  ['a page inside itself', [A + '/self', 'wait 100', 'frames'], [D + '/self', 'frame  300 x 150 http://a.example/self Self', '  frame  300 x 150 about:blank ']],
  ['scripts of one origin', [A + '/near', 'wait 60'], [D + '/near', 'log: same true,true,true,true,true,true,true,1,false', 'log: text kid Kid 1', 'log: change <p id="p">changed</p>', 'log: values 7,6,3,2,true,function,42,true,a,list,true,false', 'log: set 5,8,false,15', 'log: back 5,5,Near,f,true,kid', 'log: throws !RangeError', 'log: their classes false,true,3,5,true', 'log: for of 123{"list":[1,2,3],"z":5}', 'log: listens 4', 'log: symbols [object Array]function', 'log: write new']],
  ['scripts of two origins', [A + '/far', 'wait 100'], [D + '/far', 'log: up !SecurityError', 'log: up document !SecurityError', 'log: frameElement null', 'log: cookie ', 'log: storage null', 'log: names true,true,b.example', 'log: document !SecurityError', 'log: contentDocument null', 'log: variable !SecurityError', 'log: write !SecurityError', 'log: href !SecurityError', 'log: keys 0', 'log: has !SecurityError', 'log: eval !SecurityError', 'log: describe !SecurityError', 'log: proto null', 'log: allowed false,0,true,true,function,undefined', 'log: spy got {"hello":[1,{"a":2}]} http://a.example', 'log: spy got "for you" http://a.example', 'log: got "answer" http://b.example true', 'log: got "answer" http://b.example true'], 'any'],
  ['sandboxes', [A + '/boxes', 'wait 60', 'url'], [D + '/boxes', 'log: in the box null', 'log: up !SecurityError', 'log: cookie ', 'log: storage !SecurityError', 'warn: A sandbox without allow-modals: no alert, confirm or prompt', 'log: dialog false', 'log: lead away !SecurityError', 'log: in the box http://a.example', 'log: up s3', 'log: cookie mine=1', 'log: storage object', 'warn: A sandbox without allow-modals: no alert, confirm or prompt', 'log: dialog false', 'log: lead away !SecurityError', 'log: a null', 'log: b null', 'log: c Boxed', 'url: http://a.example/boxes'], 'any'],
  ['copies of values', [A + '/clone', 'wait 100'], [D + '/clone', 'log: DataCloneError', 'log: [77, [1], true, "a+", 5, true, true, true, true, true, "t", "😀é", 3, false]']],
  ['many messages', [A + '/chat', 'wait 200'], [D + '/chat', 'log: enough 40', 'log: enough 42']],
  ['frames may not open files', [A + '/files', 'wait 60', 'frames'], [D + '/files', 'error: Not allowed in a frame: file:///home/secret.txt', 'error: Not allowed in a frame: about:bookmarks', 'frame  300 x 150 about:blank ', 'frame  300 x 150 about:blank ', 'frame  300 x 150 about:blank ']],
  ['no way to the files', [A + '/thief', 'wait 100', 'url', 'frames'], [D + '/thief', 'error: Not allowed: a page from the net cannot open file:///home/secret.txt', 'log: page Failed to fetch: Pages from the network may not read your files.', 'error: Not allowed: a page from the net cannot open file:///home/secret.txt', 'log: xhr error ', 'log: fetch Failed to fetch: Pages from the network may not ask for this.', 'error: Not allowed: a page from the net cannot open file:///home/secret.txt', 'log: boxed Failed to fetch: Pages from the network may not read your files.', 'url: http://a.example/thief', 'frame  300 x 150 about:srcdoc doc', 'frame  300 x 150 about:srcdoc '], 'any'],
  ['a frame without scripts, looked into', [A + '/quiet', 'wait 150'], [D + '/quiet', 'log: q [""] no scripts 1', 'log: hit 0 i']],
  ['a safe line', ['open https://a.example/safe', 'wait 100', 'frames', 'js location="http://a.example/open"', 'done', 'title'], ['document https://a.example/safe', 'log: no script', 'error: Not allowed in a frame: http://a.example/two', 'log: Failed to fetch: This page came over a safe line and may not load this over an open one.', 'log: safe 200', 'log: picture asked', 'frame  300 x 150 about:blank ', D + '/open', 'title: Open line'], 'any'],
  ['redirects', [A + '/hops', 'wait 100', 'open http://a.example/loop', 'title'], [D + '/hops', 'log: /loop Failed to fetch: The server keeps sending the browser from one address to the next.', 'log: /loop2 Failed to fetch: The server sent the browser to a kind of address that servers may not choose.', 'log: /loop3 Failed to fetch: The server sent the browser to a kind of address that servers may not choose.', 'log: /hop Failed to fetch: the server does not allow this page to read the answer', D + '/loop', 'title: This page did not arrive'], 'any'],
  ['very long addresses', [A + '/longest', 'wait 100', 'title'], [D + '/longest', 'log: 50017', 'log: Failed to fetch: This address is too long.', /^document http:\/\/a.example\/x+( \(replaced\))?$/, 'title: This page did not arrive']],
  ['a saved page', ['open file:///home/Downloads/saved.html', 'wait 100'], ['document file:///home/Downloads/saved.html', 'log: 1', 'log: beside.txt: beside', 'log: ../secret.txt: TypeError', 'log: x%2F..%2F..%2Fsecret.txt: TypeError', 'log: /home/secret.txt: TypeError', 'log: http://a.example/two: TypeError'], 'any'],
  ['a frame that is gone', [A + '/gone', 'wait 200', 'frames'], [D + '/gone', 'log: left 0', 'log: true', 'log: InvalidStateError']],
  ['a frame that removes itself', [A + '/suicide', 'wait 100', 'frames'], [D + '/suicide', 'log: dropped', 'log: still running']],
  ['a frame that starts itself again', [A + '/again', 'wait 100'], [D + '/again', 'log: after', 'log: turned 4']],
  ['a frame made by a script', [A + '/made', 'wait 50'], [D + '/made', 'log: null', 'log: object 0 about:blank', 'log: true hi']]
];
function fits(want, got, any) {                    // any: in any order: pages load side by side
  if (any) return want.slice().sort().join('\n') === got.slice().sort().join('\n');
  if (want.length !== got.length) return false;
  var ms = want.filter(function (w) { return typeof w !== 'string'; }), left = got.slice(), at = 0;
  want.forEach(function (w) { if (typeof w !== 'string') return; var i = left.indexOf(w, at); if (i >= 0) { left.splice(i, 1); at = i; } else at = 1e9; });
  return at < 1e9 && left.every(function (l) { return ms.some(function (m) { return m.test(l); }); });
}
var img = C.compile('tests/web/page_run.tlw'), pass = 0, bad = 0, began = Date.now();
(args.indexOf('--plain') >= 0 ? [false] : args.indexOf('--check') >= 0 ? [true] : [false, true]).forEach(function (check) {
  cases.forEach(function (c) {
    if (only && c[0].indexOf(only) < 0) return;
    fs.rmSync(path.join(dir, 'home/.moth'), { recursive: true, force: true });
    var r = U.run(img, { args: c[1], root: dir, check: check, limit: 30000, net: net }), out = Buffer.from(r.out, 'latin1').toString('utf8').replace(/\n$/, '').split('\n'), ok = !r.error && fits(c[2], out, c[3]);
    if (ok) pass++; else { bad++; console.log('FAIL ' + (check ? '(checked) ' : '') + c[0] + '\n  got\n    ' + out.join('\n    ') + '\n  want\n    ' + c[2].join('\n    ') + (r.error ? '\n  ' + r.error + '\n' + r.trace.join('\n') : '')); }
    if (verbose) console.log((ok ? 'ok   ' : 'FAIL ') + c[0]);
  });
});
console.log('frames: ' + pass + ' of ' + (pass + bad) + ' stories went as written' + (args.length ? '' : ' (plain and with memory checks)') + ', ' + ((Date.now() - began) / 1000).toFixed(1) + ' s'); process.exitCode = bad ? 1 : 0;
