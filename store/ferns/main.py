# Fern garden: plants that grow out of rules.
# Every plant begins as "X". In each round every sign is replaced by what its rule says, and the long line that comes out is
# a way for a turtle:  F = go on and draw,  + and - = turn,  [ = remember this place,  ] = go back to it,  o = a blossom.
# Change a rule, or add a Seed of your own: its button appears by itself.
import json
import math
import os
import random
import time
import turtle
from collections import namedtuple

KEPT = "/home/.kept/ferns"
MOST = 40                                # plants; for one more the oldest goes

Seed = namedtuple("Seed", "name rules rounds angle size stem leaf blossom")
SEEDS = [
    Seed("Fern", {"X": "F+[[X]-X]-F[-FX]+X", "F": "FF"}, 4, 23, 150, "#4b6b35", "#58a04a", None),
    Seed("Tree", {"X": "F[+X][-X]FX", "F": "FF"}, 5, 27, 210, "#6b4a32", "#5f9a42", None),
    Seed("Reed", {"X": "[+++Y][+Y][-Y][---Y]", "Y": "F[+FF]F[-FF]Y", "F": "F"}, 7, 9, 95, "#5d7a3c", "#93ab4f", None),
    Seed("Bell", {"X": "F[-Ao]F[+Ao]FX", "A": "FF", "F": "F"}, 5, 38, 110, "#4c7a48", "#6aa35a", "#9a7ae0"),
    Seed("Bush", {"X": "[+FX][-FX][FX]", "F": "F"}, 5, 29, 80, "#5a5a34", "#3f8a55", "#e0607e"),
    Seed("Star", {"X": "FF[+Xo][-Xo]FXo", "F": "F"}, 4, 34, 100, "#5a7a3a", "#7ab04c", "#f0b63c"),
]


def read(path):
    try:
        with open(path) as file:
            return file.read()
    except OSError:
        return ""


def is_dark():
    settings = dict(line.split("=", 1) for line in read("/home/.settings").splitlines() if "=" in line)
    evening = settings.get("theme.evening") == "on" and not 7 <= time.localtime().tm_hour < 19
    return evening or settings.get("theme") in ("night", "midnight", "pine")


def mix(a, b, t):
    """a colour between two others: t = 0 is a, t = 1 is b"""
    return "#" + "".join(f"{round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t):02x}" for i in (1, 3, 5))


# ---- how a plant comes out of its rules ----

def grown(seed, number):
    """all parts of a plant: (distance from the root, x, y, x, y, blossom?), the plant being 1 high"""
    chance = random.Random(number)
    line = "X"
    for i in range(seed.rounds):
        line = "".join(seed.rules.get(sign, sign) for sign in line)
    x, y, way, far = 0.0, 0.0, 90 + chance.uniform(-7, 7), 0
    places, parts = [], []
    for sign in line:
        if sign == "F":
            length = chance.uniform(0.75, 1.2)
            nx, ny = x + length * math.cos(math.radians(way)), y + length * math.sin(math.radians(way))
            parts.append((far, x, y, nx, ny, False))
            x, y, far = nx, ny, far + 1
        elif sign == "+":
            way += seed.angle * chance.uniform(0.6, 1.35)
        elif sign == "-":
            way -= seed.angle * chance.uniform(0.6, 1.35)
        elif sign == "[":
            places.append((x, y, way, far))
        elif sign == "]":
            x, y, way, far = places.pop()
        elif sign == "o":
            parts.append((far + 1, x, y, x, y, True))
    height = max(part[4] for part in parts) or 1
    parts.sort(key=lambda part: part[0])
    return [(far, x / height, y / height, nx / height, ny / height, blossom) for far, x, y, nx, ny, blossom in parts]


class Plant:
    """across: 0 left to 1 right; near: 0 at the horizon to 1 at the lower edge"""

    def __init__(self, kind, number, across, near):
        self.kind, self.number, self.across, self.near = kind, number, across, near
        self.pen = turtle.Turtle(visible=False)
        self.pen.penup()
        self.parts = grown(SEEDS[kind], number)
        self.last = self.parts[-1][0]
        self.next = 0

    def place(self):
        return (self.across - 0.5) * W, ground(self.near)

    def grow(self, much):
        """draws the next parts; False when it is as large as it gets"""
        seed, pen = SEEDS[self.kind], self.pen
        size = seed.size * (0.35 + 0.65 * self.near) * min(1.3, H / 420)
        x0, y0 = self.place()
        for far, x, y, nx, ny, blossom in self.parts[self.next:self.next + much]:
            t = far / (self.last + 1)
            pen.goto(x0 + x * size, y0 + y * size)
            if blossom:
                pen.dot(max(3, size * 0.05), mix(seed.blossom, HAZE, 0.35 * (1 - self.near)))
            else:
                pen.pencolor(mix(mix(seed.stem, seed.leaf, min(1, t * 1.6)), HAZE, 0.35 * (1 - self.near)))
                pen.pensize(max(1, size * 0.028 * (1 - t) ** 1.5))
                pen.pendown()
                pen.goto(x0 + nx * size, y0 + ny * size)
                pen.penup()
        self.next += much
        return self.next < len(self.parts)


# ---- the garden ----

plants, growing = [], []
chosen = 0                               # which seed; len(SEEDS) = dig up
W = H = 0
HAZE = "#ffffff"                         # what is far away fades into this
BAR = 46


def ground(near):
    """how high on the screen the ground is, from the horizon (0) to the front (1)"""
    top, bottom = H * 0.06, -H / 2 + BAR + 10
    return top + (bottom - top) * near


def keep():
    os.makedirs(KEPT, exist_ok=True)
    with open(KEPT + "/garden.new", "w") as file:
        json.dump([[p.kind, p.number, round(p.across, 4), round(p.near, 4)] for p in plants], file)
    os.replace(KEPT + "/garden.new", KEPT + "/garden.json")


def load():
    try:
        for kind, number, across, near in json.loads(read(KEPT + "/garden.json") or "[]")[:MOST]:
            plants.append(Plant(int(kind) % len(SEEDS), int(number), min(1.0, max(0.0, across)), min(1.0, max(0.0, near))))
    except (ValueError, TypeError):
        pass                             # somebody changed the file: what could be read stands there


def plant(kind, across, near):
    p = Plant(kind, random.randrange(1000000), across, near)
    plants.append(p)
    growing.append(p)
    if len(plants) > MOST:
        dig(plants[0])
    keep()


def dig(p):
    p.pen.clear()
    plants.remove(p)
    if p in growing:
        growing.remove(p)
    keep()


# ---- the picture ----

screen = turtle.Screen()
screen.setup(640, 470)
screen.title("Fern garden")
screen.tracer(0)
back = turtle.Turtle(visible=False)
back.penup()
front = turtle.Turtle(visible=False)     # the bar with the seeds
front.penup()
flies = []


def area(pen, points, color):
    pen.color(color)
    pen.goto(points[0])
    pen.begin_fill()
    for point in points[1:]:
        pen.goto(point)
    pen.end_fill()


def draw_land(dark):
    global HAZE
    back.clear()
    sky = ("#171a3a", "#5a4a78") if dark else ("#8cc4ea", "#e9f3ee")
    meadow = ("#39523f", "#1f3328") if dark else ("#b5d18a", "#7aa957")
    HAZE = mix(sky[1], meadow[0], 0.5)
    screen.bgcolor(sky[0])
    chance = random.Random(7)
    horizon = ground(0)
    for i in range(16):
        y, next_y = H / 2 - (H / 2 - horizon) * i / 16, H / 2 - (H / 2 - horizon) * (i + 1) / 16 - 1
        area(back, [(-W / 2, y), (W / 2, y), (W / 2, next_y), (-W / 2, next_y)], mix(*sky, i / 15))
    if dark:
        for i in range(60):
            back.goto(chance.uniform(-W / 2, W / 2), chance.uniform(horizon + 40, H / 2))
            back.dot(chance.choice((1, 2, 2, 3)), "#e8e6ff")
    back.goto(W * 0.3, horizon + (H / 2 - horizon) * 0.7)
    back.dot(H * 0.09, "#f3ead0" if dark else "#fff2b8")
    for i, (high, long) in enumerate(((0.17, 0.0105), (0.09, 0.017))):      # two rows of hills
        hill = [(x, horizon + H * high * (0.55 + 0.3 * math.sin(x * long + i * 2) + 0.15 * math.sin(x * long * 2.3))) for x in range(-W // 2, W // 2 + 12, 12)]
        area(back, [(-W / 2, horizon - 2)] + hill + [(W / 2 + 12, horizon - 2)], mix(sky[1], meadow[0], 0.4 + 0.3 * i))
    for i in range(14):
        y, next_y = horizon + (-H / 2 - horizon) * i / 14, horizon + (-H / 2 - horizon) * (i + 1) / 14 - 1
        area(back, [(-W / 2, y), (W / 2, y), (W / 2, next_y), (-W / 2, next_y)], mix(*meadow, i / 13))


def draw_bar():
    front.clear()
    paper, ink, line = ("#262138", "#f1eadf", "#544b72") if is_dark() else ("#fbf7ef", "#2b2622", "#d8ccb8")
    top = -H / 2 + BAR
    area(front, [(-W / 2, top), (W / 2, top), (W / 2, -H / 2 - 2), (-W / 2, -H / 2 - 2)], paper)
    names = [seed.name for seed in SEEDS] + ["Dig up"]
    part = W / len(names)
    for i, name in enumerate(names):
        x = -W / 2 + (i + 0.5) * part
        box = [(x - part / 2 + 3, top - 6), (x + part / 2 - 3, top - 6), (x + part / 2 - 3, -H / 2 + 6), (x - part / 2 + 3, -H / 2 + 6)]
        area(front, box, "#d9772b" if i == chosen else line)
        area(front, [(bx + (1 if bx < x else -1), by + (1 if by < top - 20 else -1)) for bx, by in box], "#d9772b" if i == chosen else paper)
        front.goto(x, -H / 2 + BAR / 2 - 8)
        front.color("#ffffff" if i == chosen else ink)
        front.write(name if part > 60 else name.split()[0], align="center", font=("Arial", 11 if part > 60 else 9, "bold"))


def draw_all():
    draw_land(is_dark())
    for p in sorted(plants, key=lambda p: p.near):
        p.pen.clear()
        p.next = 0
        p.grow(len(p.parts))
    growing.clear()
    draw_bar()
    screen.update()


def choose(i):
    global chosen
    if i <= len(SEEDS):
        chosen = i
        draw_bar()
        screen.update()


def click(x, y):
    if y < -H / 2 + BAR:
        choose(int((x + W / 2) / (W / (len(SEEDS) + 1))))
        return
    if chosen == len(SEEDS):
        def distance(p):
            px, py = p.place()
            return abs(px - x) + abs(max(py, min(y, py + 90)) - y)
        nearest = min(plants, key=distance, default=None)
        if nearest and distance(nearest) < 40:
            dig(nearest)
            screen.update()
        return
    near = (y - ground(0)) / (ground(1) - ground(0))
    plant(chosen, x / W + 0.5, near if near > 0 else random.random())      # out of the sky it falls anywhere


def undo():
    if plants:
        dig(plants[-1])
        screen.update()


seen = None
ticks = 0


def tick():
    global seen, W, H, ticks
    ticks += 1
    if ticks % 12 == 1:                  # another size, or other colours?
        now = screen.window_width(), screen.window_height(), is_dark()
        if now != seen:
            seen = now
            W, H = now[:2]
            draw_all()
    for p in growing[:]:
        if not p.grow(max(2, len(p.parts) // 90)):
            growing.remove(p)
    if growing or flies_move():
        screen.update()
    screen.ontimer(tick, 40 if growing else 80)


def flies_move():
    """fireflies in the evening, two butterflies in the day"""
    dark = seen[2]
    want = (9 if dark else 2) if plants else 0
    while len(flies) < want:
        fly = turtle.Turtle("circle", visible=False)
        fly.penup()
        fly.goto(random.uniform(-W / 2, W / 2), random.uniform(ground(1), ground(0)))
        fly.setheading(random.randrange(360))
        flies.append(fly)
    for i, fly in enumerate(flies):
        fly.showturtle() if i < want else fly.hideturtle()
        light = math.sin(ticks * 0.13 + i * 2.4) > -0.2
        if dark:
            fly.shapesize(0.22 if light else 0.1)
            fly.color("#f6e58a" if light else "#7a7a50")
        else:
            fly.shapesize(0.15 + 0.25 * abs(math.sin(ticks * 0.9 + i)), 0.3)
            fly.color(("#e0702f", "#f4f4ff")[i % 2])
        fly.right(random.uniform(-25, 25))
        fly.forward(2.5)
        if abs(fly.xcor()) > W / 2 - 10 or not ground(1) + 10 < fly.ycor() < ground(0) + 90:
            fly.setheading(fly.towards(0, ground(0.4)))
            fly.forward(4)
    return bool(flies)


W, H = screen.window_width(), screen.window_height()
load()
if not plants:
    for kind, across, near in ((1, 0.2, 0.25), (0, 0.66, 0.45), (3, 0.42, 0.75)):
        plants.append(Plant(kind, random.randrange(1000000), across, near))
for i in range(min(9, len(SEEDS) + 1)):
    screen.onkeypress(lambda i=i: choose(i), str(i + 1))
screen.onkeypress(undo, "BackSpace")
screen.onclick(click)
screen.listen()
tick()
screen.mainloop()
