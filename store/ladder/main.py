# Word ladder: from one word to another by changing one letter at a time.
# How it works: every word is a place, and two words that differ in one letter are neighbours.
# distances() walks from the goal through all neighbours, so the game always knows how far it still is.
import json
import os
import random
import string
import time
import turtle

HERE = os.path.dirname(os.path.abspath(__file__))
KEPT = "/home/.kept/ladder"

LIGHT = dict(paper="#fbf7ef", ink="#2b2622", dim="#7d7264", tile="#ffffff", edge="#d8ccb8", wood="#c39a6a", accent="#d9772b", good="#2f7d5b", on="#ffffff", goal="#f3e3c6")
DARK = dict(paper="#262138", ink="#f1eadf", dim="#aaa2bb", tile="#3a3353", edge="#544b72", wood="#8a6844", accent="#e8934a", good="#7cc79a", on="#1d192c", goal="#4a3f63")


def read(path, otherwise=""):
    try:
        with open(path) as file:
            return file.read()
    except OSError:
        return otherwise


def is_dark():
    settings = dict(line.split("=", 1) for line in read("/home/.settings").splitlines() if "=" in line)
    evening = settings.get("theme.evening") == "on" and not 7 <= time.localtime().tm_hour < 19
    return evening or settings.get("theme") in ("night", "midnight", "pine")


# ---- the words ----

WORDS = set(read(os.path.join(HERE, "words.txt")).split())
families = {}                            # "c_ld" -> all words that look like this
for word in sorted(WORDS):
    for i in range(4):
        families.setdefault(word[:i] + "_" + word[i + 1:], []).append(word)


def neighbours(word):
    return [other for i in range(4) for other in families.get(word[:i] + "_" + word[i + 1:], ()) if other != word]


def distances(goal):
    steps = {goal: 0}
    queue = [goal]
    for word in queue:                   # the queue grows while we walk along it
        for other in neighbours(word):
            if other not in steps:
                steps[other] = steps[word] + 1
                queue.append(other)
    return steps


def make_puzzle(chance):
    words = sorted(WORDS)
    while True:
        goal = chance.choice(words)
        steps = distances(goal)
        starts = sorted(word for word, n in steps.items() if 4 <= n <= 6)
        if len(starts) > 100:
            return chance.choice(starts), goal


# ---- the game ----

class Game:
    def __init__(self):
        self.path, self.goal, self.day, self.climbed, self.shortest, self.fits = [], "", 0, 0, 0, True
        self.spot = 0
        self.message = ""
        try:
            kept = json.loads(read(KEPT + "/game.json", "{}"))
            path, goal = kept["path"], kept["goal"]
            if path and goal in WORDS and all(word in WORDS for word in path) and path[0] in distances(goal):
                self.path, self.goal = path, goal
                self.day, self.climbed, self.shortest, self.fits = int(kept["day"]), int(kept["climbed"]), int(kept["shortest"]), bool(kept["fits"])
        except (ValueError, KeyError, TypeError):
            pass                         # nothing there yet, or somebody changed it: begin anew
        if self.path and not (self.done() and self.day != today()):
            self.steps = distances(self.goal)
        else:
            self.begin(self.day != today())

    def begin(self, daily):
        if daily:
            self.day = today()
            chance = random.Random(self.day)
        else:
            chance = random.Random()
        start, self.goal = make_puzzle(chance)
        self.path = [start]
        self.steps = distances(self.goal)
        self.message = "The ladder of today" if daily else "Another ladder"
        self.keep()

    def keep(self):
        os.makedirs(KEPT, exist_ok=True)
        with open(KEPT + "/game.new", "w") as file:
            json.dump(dict(path=self.path, goal=self.goal, day=self.day, climbed=self.climbed, shortest=self.shortest, fits=self.fits), file)
        os.replace(KEPT + "/game.new", KEPT + "/game.json")

    def done(self):
        return self.path[-1] == self.goal

    def par(self):
        return self.steps[self.path[0]]

    def with_letter(self, letter):
        word = self.path[-1]
        return word[:self.spot] + letter + word[self.spot + 1:]

    def climb(self, word):
        self.path.append(word)
        n = len(self.path) - 1
        self.message = f"{n} {'step' if n == 1 else 'steps'} so far"
        if self.done():
            self.climbed += 1
            self.shortest += n == self.par()
            self.message = "Up there, by the shortest way!" if n == self.par() else f"Up there in {n} steps. It can be done in {self.par()}."
        self.keep()

    def letter(self, letter):
        word = self.with_letter(letter)
        if self.done() or word == self.path[-1]:
            return
        if word in WORDS:
            self.climb(word)
        else:
            self.message = f"{word.upper()} is not in the list"

    def back(self):
        if len(self.path) > 1 and not self.done():
            self.path.pop()
            self.message = "One rung down"
            self.keep()

    def hint(self):
        if not self.done():
            now = self.path[-1]
            nearer = [word for word in neighbours(now) if self.steps[word] < self.steps[now]]
            word = random.choice(nearer)
            self.spot = next(i for i in range(4) if word[i] != now[i])
            self.climb(word)


def today():
    now = time.localtime()
    return now.tm_year * 1000 + now.tm_yday


# ---- the picture ----

screen = turtle.Screen()
screen.setup(620, 470)
screen.title("Word ladder")
screen.tracer(0)
pen = turtle.Turtle(visible=False)
pen.penup()
game = Game()
look = DARK if is_dark() else LIGHT
screen.bgcolor(look["paper"])
buttons = []                             # (left, bottom, right, top, what to do): made anew with each picture


def box(x, y, width, height, color, round=8):
    """a filled box with round corners; x and y are its middle"""
    a, b = (width - round) / 2, (height - round) / 2
    pen.color(color)
    pen.pensize(round)
    pen.goto(x - a, y - b)
    pen.pendown()
    pen.begin_fill()
    for corner in ((x + a, y - b), (x + a, y + b), (x - a, y + b), (x - a, y - b)):
        pen.goto(corner)
    pen.end_fill()
    pen.penup()


def text(x, y, words, size, color, bold=True, align="center"):
    pen.goto(x, y - size * 0.72)
    pen.color(color)
    pen.write(words, align=align, font=("Arial", size, "bold" if bold else "normal"))


def button(x, y, width, height, words, action, strong=False, size=12, color=None):
    box(x, y, width, height, look["accent"] if strong else look["edge"])
    if not strong:
        box(x, y, width - 2, height - 2, look["tile"], 7)
    text(x, y, words, size, look["on"] if strong else color or look["ink"])
    buttons.append((x - width / 2, y - height / 2, x + width / 2, y + height / 2, action))


def draw_ladder(x, bottom, width, height):
    rows = max(game.par() + 1, len(game.path) + (not game.done()))
    most = int(height // 30)
    hidden = max(0, rows - most)         # of a very long ladder the lowest rungs are out of sight
    rows -= hidden
    step = min(58, height / rows)
    size = min(step - 6, width / 5)
    for side in (-1, 1):
        box(x + side * (size * 2 + 16), bottom + step * rows / 2, 9, step * rows + 6, look["wood"])
    for row in range(rows):
        y = bottom + step * (row + 0.5)
        n = row + hidden
        box(x, y, size * 4 + 32, 7, look["wood"], 5)
        if n < len(game.path):
            word, color, ink = game.path[n], look["tile"], look["ink"]
        elif row == rows - 1:
            word, color, ink = game.goal, look["goal"], look["ink"]
        else:
            continue
        now = n == len(game.path) - 1
        if word == game.goal and now:
            color, ink = look["good"], look["on"]
        for i in range(4):
            tx = x + (i - 1.5) * (size + 3)
            chosen = now and i == game.spot and not game.done()
            box(tx, y, size, size, look["accent"] if now and not game.done() else look["edge"])
            box(tx, y, size - 3, size - 3, look["accent"] if chosen else color, 7)
            text(tx, y, word[i].upper(), int(size * 0.5), look["on"] if chosen else ink)
            if now and not game.done():
                buttons.append((tx - size / 2, y - size / 2, tx + size / 2, y + size / 2, lambda i=i: choose(i)))


def draw_letters(x, top, width, columns):
    size = min(44, width / columns)
    for n, letter in enumerate(string.ascii_lowercase):
        row, column = divmod(n, columns)
        fits = game.with_letter(letter) in WORDS
        color = look["ink"] if fits or not game.fits else look["edge"]
        button(x + (column - (columns - 1) / 2) * size, top - (row + 0.5) * size, size - 4, size - 4, letter.upper(), lambda c=letter: play(game.letter, c), size=int(size * 0.38), color=color)
    return top - (3 if columns == 9 else 4) * size


def draw():
    pen.clear()
    buttons.clear()
    width, height = screen.window_width(), screen.window_height()
    wide = width > height * 0.95 and width >= 480
    if wide:
        draw_ladder(-width / 4, -height / 2 + 14, width / 2, height - 28)
        x, y, room = width / 4 - 6, height / 2 - 30, width / 2 - 20
    else:
        part = height - 38 - 3 * min(44, (width - 16) / 9) - 76
        draw_ladder(0, height / 2 - part - 4, width, part)
        x, y, room = 0, height / 2 - part - 26, width - 16
    text(x, y, game.message or f"It can be done in {game.par()} steps", 12, look["ink"])
    text(x, y - 21, f"Shortest way: {game.par()}.  Climbed: {game.climbed}, {game.shortest} by the shortest", 9, look["dim"], False)
    y -= 38
    if game.done():
        button(x, y - 40, 190, 42, "Another ladder", lambda: play(game.begin, False), True, 13)
        text(x, y - 86, " > ".join(game.path) if len(game.path) < 7 else "Space brings the next one, too", 10, look["dim"], False)
    else:
        y = draw_letters(x, y, room, 7 if wide else 9) - 24
        part = room / 4
        for n, (words, action) in enumerate((("Back", game.back), ("Hint", game.hint), ("Marks", fits), ("New", lambda: game.begin(False)))):
            button(x + (n - 1.5) * part, y, part - 6, 34, words, lambda action=action: play(action), words == "Marks" and game.fits, 11)
    screen.update()


def fits():
    game.fits = not game.fits
    game.message = "Letters that make a word are dark" if game.fits else "All letters look the same now"
    game.keep()


def play(action, *what):
    action(*what)
    draw()


def choose(spot):
    game.spot = spot % 4
    draw()


def click(x, y):
    for left, bottom, right, top, action in reversed(buttons):
        if left <= x <= right and bottom <= y <= top:
            action()
            break


seen = None


def watch():
    """has the window got another size, or the computer other colours?"""
    global seen, look
    now = screen.window_width(), screen.window_height(), is_dark()
    if now != seen:
        seen = now
        look = DARK if now[2] else LIGHT
        screen.bgcolor(look["paper"])
        draw()
    screen.ontimer(watch, 700)


for key in string.ascii_lowercase:
    screen.onkeypress(lambda c=key: play(game.letter, c), key)
screen.onkeypress(lambda: choose(game.spot - 1), "Left")
screen.onkeypress(lambda: choose(game.spot + 1), "Right")
screen.onkeypress(lambda: play(game.back), "BackSpace")
screen.onkeypress(lambda: game.done() and play(game.begin, False), "space")
screen.onclick(click)
screen.listen()
watch()
screen.mainloop()
