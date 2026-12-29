'use strict';
// The turtle: where it goes, what it draws (points of the picture), keys, the mouse, a window that is closed. The clock (ontimer) and
// a turtle at the prompt are in machine.test.js, for they need a window that waits.
var T = require('./run.js'), n = 0, bad = 0, shot = T.dir + '/a.png';
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL ' + m); } }
function is(name, src, want, o) { var r = T.text('t.py', src, o); ok(T.whole(r) === want, name + ', ' + T.differ(want, T.whole(r))); return r; }
// points: [x, y, colour] with the middle of the paper as 0, 0, as the turtle counts
function look(name, src, points, o) {
  var r = T.text('t.py', src, Object.assign({ shot: shot }, o)); ok(!r.err && !r.fault && !r.code, name + ': ' + r.err + r.fault);
  points.forEach(function (p) { var c = r.point((r.w >> 1) + p[0], (r.h >> 1) - p[1]); ok(c === p[2], name + ' at ' + p[0] + ', ' + p[1] + ': ' + c + ', not ' + p[2]); }); return r;
}

is('where it goes', 'from turtle import *\nfrom math import isclose\ntracer(0)\nforward(100); left(90); forward(50); print(pos(), heading(), distance(0, 0), towards(0, 50), xcor(), ycor())\n' +
  'back(20); right(45); print(position(), heading()); setheading(180); setx(-10); sety(5); print(pos(), heading()); goto(3, 4); print(distance((0, 0)), distance(Vec2D(3, 0))); home(); print(pos(), heading())\n' +
  'circle(50); print(abs(pos()) < 1e-9, heading()); circle(100, 90); print(pos(), heading()); circle(-30, 180, steps=3); print(heading()); reset(); print(pos(), isdown(), isvisible(), pensize(), speed())\n' +
  'penup(); print(isdown()); pendown(); speed("fastest"); print(speed()); speed(6); pensize(7); print(pensize(), width()); hideturtle(); print(isvisible())\n' +
  'color("red", "green"); print(color(), pencolor(), fillcolor()); color(0.5, 0, 1); print(pencolor()); colormode(255); pencolor(10, 200, 30); print(pencolor()); fillcolor("#ff8000"); print(fillcolor())\n' +
  'radians(); print(heading()); setheading(1.5); print(heading()); degrees(); print(round(heading(), 3)); degrees(400); setheading(100); print(heading()); degrees()\n' +
  'mode("logo"); print(heading()); right(90); forward(10); print(pos(), heading()); mode("standard"); setworldcoordinates(0, 0, 10, 10); goto(5, 5); print(pos(), mode()); bye()\n',
  '(100.00,50.00) 90.0 111.80339887498948 180.0 100.0 50.0\n(100.00,30.00) 45.0\n(-10.00,5.00) 180.0\n5.0 4.0\n(0.00,0.00) 0.0\nTrue 0.0\n(100.00,100.00) 90.0\n270.0\n(0.00,0.00) True True 1 3\nFalse\n0\n7 7\nFalse\n' +
  "('red', 'green') red green\n(0.5019607843137255, 0.0, 1.0)\n(10.0, 200.0, 30.0)\n(255.0, 128.0, 0.0)\n0.0\n1.5\n85.944\n100.0\n0.0\n(10.00,0.00) 90.0\n(5.00,5.00) world\n");
is('undo and stamps', 'from turtle import *\ntracer(0)\nfd(10); lt(30); fd(10); undo(); print(pos(), heading()); undo(); print(heading()); undo(); print(pos()); print(undobufferentries())\na = stamp(); fd(20); b = stamp(); clearstamp(a); clearstamps(); print(a != b)\n' +
  't = Turtle("circle", visible=False); print(t.shape(), t.isvisible(), t.clone().pos(), len(turtles()), t.shapesize()); t.shape("square"); t.shapesize(2, 3); print(t.shapesize()); print(sorted(getshapes())); bye()\n',
  "(10.00,0.00) 30.0\n0.0\n(0.00,0.00)\n0\nTrue\ncircle False (0.00,0.00) 3 (1.0, 1.0, 1)\n(2, 3, 1)\n['arrow', 'blank', 'circle', 'classic', 'square', 'triangle', 'turtle']\n");
is('mistakes', 'import turtle\nturtle.tracer(0)\nfor f in (lambda: turtle.color("blu"), lambda: turtle.color(1, 2), lambda: turtle.pencolor(5, 0, 0), lambda: turtle.shape("cat"), lambda: turtle.fd("ten"), lambda: turtle.goto(), lambda: turtle.colormode(7) or print("same")):\n    try: f()\n    except (turtle.TurtleGraphicsError, TypeError) as e: print(type(e).__name__, e)\n', T.whole(T.text('m.py', 'pass')) +
  'TurtleGraphicsError bad color string: blu\nTurtleGraphicsError bad color arguments: 1\nTurtleGraphicsError bad color sequence: (5, 0, 0)\nTurtleGraphicsError There is no shape named cat\nTypeError can\'t multiply sequence by non-int of type \'float\'\nTypeError Turtle.goto() missing 1 required positional argument: \'x\'\nsame\n');

look('lines and filling', 'from turtle import *\ntracer(0); bgcolor("navy"); pensize(9); color("red", "yellow"); hideturtle()\nbegin_fill()\nfor i in range(3): fd(100); lt(90)\nend_fill(); update()\n',
  [[-200, 200, '000080'], [50, 0, 'ff0000'], [100, 50, 'ff0000'], [50, 100, 'ff0000'], [50, 50, 'ffff00'], [3, 50, 'ffff00'], [-20, 50, '000080']]);
look('a hole, dots, circles', 'from turtle import *\ntracer(0); hideturtle(); color("blue"); begin_fill(); circle(80); up(); goto(0, 120); down(); circle(-40); end_fill(); up(); goto(-150, 0); dot(30, "orange"); pencolor("black"); goto(150, 0); down(); pensize(3); circle(20); update()\n',
  [[0, 20, '0000ff'], [0, 80, 'ffffff'], [0, 140, '0000ff'], [-150, 0, 'ffa500'], [-140, 5, 'ffa500'], [-170, 0, 'ffffff'], [150, 20, 'ffffff'], [150, 0, '000000']]);
look('several turtles, shapes, stamps, clearing', 'import turtle\nturtle.tracer(0); a = turtle.Turtle("square"); b = turtle.Turtle("circle"); a.color("green"); b.color("purple"); a.shapesize(3); b.up(); b.goto(100, 0); b.stamp(); b.goto(100, 100)\n' +
  'c = turtle.Turtle(); c.pensize(5); c.goto(-100, -100); c.clear(); turtle.hideturtle(); c.hideturtle(); turtle.register_shape("thing", ((0, 0), (0, 40), (40, 40), (40, 0))); d = turtle.Turtle("thing"); d.color("cyan"); d.up(); d.goto(-150, 100); d.lt(90); turtle.update()\n',
  [[0, 0, '008000'], [25, 25, '008000'], [40, 0, 'ffffff'], [100, 0, '800080'], [100, 100, '800080'], [100, 50, 'ffffff'], [-50, -50, 'ffffff'], [-130, 120, '00ffff']]);
var w = look('writing', 'from turtle import *\ntracer(0); hideturtle(); color("red"); write("Hello", align="center", font=("Arial", 40, "bold")); print(pos()); write("ab", move=True, font=("Arial", 20, "normal")); print(xcor() > 10); update()\n', [[-250, 0, 'ffffff']]);
var red = 0; for (var x = -100; x < 100; x++) for (var y = 0; y < 60; y++) if (w.point((w.w >> 1) + x, (w.h >> 1) - y) === 'ff0000') red++; ok(red > 500 && w.out === '(0.00,0.00)\nTrue\n', 'writing: ' + red + ' red points, ' + w.out);
look('with animation', 'import turtle; t = turtle.Turtle(); t.pensize(3); t.color("red"); t.speed(6)\nt.fd(100); t.lt(90); t.fd(60); t.circle(20); t.hideturtle()\n', [[50, 0, 'ff0000'], [100, 30, 'ff0000'], [60, 60, 'ff0000']]);

var mid = [256, 277], keys = 'import turtle as t, sys\nt.tracer(0)\ndef say(*a): return lambda *b: print(*a, *b)\nt.onkey(say("up"), "Up"); t.onkey(say("a"), "a"); t.onkeypress(say("any")); t.onkey(say("space"), "space"); t.onkey(say("big"), "A"); t.listen()\n' +
  't.onscreenclick(say("click")); t.onscreenclick(say("right"), 3)\nt.onclick(say("turtle")); t.onrelease(say("release")); t.ondrag(t.goto); t.shapesize(3)\nt.mainloop()\nprint("over", t.pos())\n';
is('keys and the mouse', keys, 'any\nup\nany\na\nany\nspace\nany\nany\nbig\nclick -156.0 177.0\nright -56.0 227.0\nturtle -10.0 0.0\nclick -10.0 0.0\nrelease -10.0 0.0\nturtle -10.0 0.0\nclick -10.0 0.0\nrelease 40.0 30.0\nover (40.00,30.00)\n',
  { shot: shot, events: [{ key: 'ArrowUp' }, { text: 'a bA' }, { click: [100, 100] }, { click: [200, 50], button: 2 }, { click: [mid[0] - 10, mid[1]] }, { drag: [mid[0] - 10, mid[1], mid[0] + 40, mid[1] - 30] }, { close: 1 }] });
is('closed while it draws', 'import turtle\ntry:\n    while True: turtle.fd(10); turtle.lt(20)\nexcept turtle.Terminator: print("closed")\nturtle.fd(5); print(turtle.pos()); turtle.bye()\n', 'closed\n(5.00,0.00)\n', { events: [{ close: 1 }] });
is('closed, and nobody minds', 'import turtle\nwhile True: turtle.fd(10); turtle.lt(20)\n', '', { events: [{ close: 1 }] });
var m = T.text('t.py', 'import turtle\ndef f(): return 1 / 0\nturtle.onkey(f, "x"); turtle.listen()\nturtle.done()\n', { events: [{ text: 'x' }] }); ok(/line 4, in <module>\n    turtle\.done\(\)\n[^]*File "[^"]*t\.py", line 2, in f\n    def f\(\): return 1 \/ 0\n +~~\^~~\nZeroDivisionError: division by zero\n$/.test(m.err) && m.code === 1, 'a mistake in a function that waits: ' + m.err);
['tree', 'spiral', 'garden'].forEach(function (f) { var r = T.run([f + '.py'], (require('fs').copyFileSync(T.ROOT + '/share/python/examples/' + f + '.py', T.dir + '/' + f + '.py'), { check: f === 'spiral', shot: shot })); ok(!r.err && !r.fault && !r.code && r.w > 0, f + '.py: ' + r.err + r.fault); });
console.log((n - bad) + ' of ' + n + ' checks of the turtle passed'); process.exitCode = bad ? 1 : 0;
