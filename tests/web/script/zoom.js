// A page zoomed to 200 %: scripts still count in CSS pixels.
// options: -zoom
document.body.innerHTML = '<div id="box" style="width:120px;height:40px;padding:5px;border:1px solid;position:absolute;left:30px;top:50px"></div><div id="tall" style="height:3000px"></div><div id="roll" style="width:100px;height:50px;overflow:auto"><div style="height:400px"></div></div>'; document.body.style.margin = 0;
var b = $('#box'), r = b.getBoundingClientRect(), roll = $('#roll');
eq('window', [innerWidth, innerHeight, devicePixelRatio, document.documentElement.clientWidth], [400, 300, 2, 400]);
eq('rectangle', [r.left, r.top, r.width, r.height], [30, 50, 132, 52]);
eq('offset and client', [b.offsetWidth, b.offsetHeight, b.offsetLeft, b.offsetTop, b.clientWidth, b.clientHeight, b.clientLeft], [132, 52, 30, 50, 130, 50, 1]);
eq('computed', [getComputedStyle(b).width, getComputedStyle(b).paddingLeft, getComputedStyle(b).borderTopWidth], ['120px', '5px', '1px']);
scrollTo(0, 100); eq('scrollTo', [scrollY, document.documentElement.scrollTop, b.getBoundingClientRect().top], [100, 100, -50]); scrollBy(0, 20); eq('scrollBy', pageYOffset, 120); scrollTo(0, 0);
eq('elementFromPoint', [document.elementFromPoint(35, 55), document.elementFromPoint(161, 101).id === 'box', document.elementFromPoint(165, 60).id], [b, true, 'tall']);
roll.scrollTop = 60; eq('scrollTop', [roll.scrollTop, roll.scrollHeight, roll.clientHeight], [60, 400, 50]); roll.scrollTop = 1e6; eq('to its end', roll.scrollTop, 350);
var e = null; b.onclick = function (x) { e = x; }; b.dispatchEvent(new MouseEvent('click', { clientX: 40, clientY: 60, bubbles: true })); eq('event', [e.clientX, e.pageY, e.offsetX, e.offsetY], [40, 60, 9, 9]);
eq('matchMedia', [matchMedia('(max-width: 400px)').matches, matchMedia('(min-width: 401px)').matches], [true, false]);
