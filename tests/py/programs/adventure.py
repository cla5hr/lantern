# a text adventure's engine, with dataclasses and a parser
from __future__ import annotations
from dataclasses import dataclass, field, asdict, replace
from enum import Enum, auto, Flag, IntEnum
import textwrap, json, itertools, string
class Dir(Enum):
    NORTH = "n"; SOUTH = "s"; EAST = "e"; WEST = "w"
    @property
    def back(self): return {Dir.NORTH: Dir.SOUTH, Dir.SOUTH: Dir.NORTH, Dir.EAST: Dir.WEST, Dir.WEST: Dir.EAST}[self]
    def __str__(self): return self.name.title()
class Mood(IntEnum):
    CALM = auto(); WILD = auto()
class Perm(Flag):
    R = auto(); W = auto(); X = auto()
@dataclass(order=True)
class Item:
    weight: float
    name: str = field(compare=False)
    tags: list[str] = field(default_factory=list, compare=False, repr=False)
@dataclass(frozen=True)
class Point:
    x: int = 0
    y: int = 0
    def __add__(self, o): return Point(self.x + o.x, self.y + o.y)
@dataclass
class Room:
    name: str
    text: str
    exits: dict[Dir, str] = field(default_factory=dict)
    items: list[Item] = field(default_factory=list)
    def show(self, width=50):
        head = f" {self.name} ".center(width, "=")
        body = textwrap.fill(self.text, width, initial_indent="  ", subsequent_indent="  ")
        ex = ", ".join(sorted(str(d) for d in self.exits)) or "nowhere"
        return f"{head}\n{body}\nYou can go: {ex}"
rooms = {}
def room(name, text): rooms[name] = Room(name, text); return rooms[name]
room("Hall", "A long hall with a lamp that nobody ever lights, and a carpet that has seen better days."); room("Kitchen", "It smells of soup."); room("Cellar", "Dark.")
def join(a, d, b): rooms[a].exits[d] = b; rooms[b].exits[d.back] = a
join("Hall", Dir.EAST, "Kitchen"); join("Kitchen", Dir.SOUTH, "Cellar")
rooms["Kitchen"].items += [Item(2.5, "pan", ["iron"]), Item(0.1, "spoon"), Item(1, "loaf")]
for r in rooms.values(): print(r.show()); print(r)
print(sorted(rooms["Kitchen"].items), max(rooms["Kitchen"].items).name)
p = Point(1, 2) + Point(y=5); print(p, replace(p, x=9), asdict(p), hash(p) == hash(Point(1, 7)), {p: 1}[Point(1, 7)])
try: p.x = 3
except Exception as e: print(type(e).__name__, e)
print(Mood.WILD > Mood.CALM, Mood(2), list(Dir), Dir("n"), Dir["EAST"].value, repr(Perm.R | Perm.X), Perm.W in (Perm.R | Perm.W), ~Perm.R, bool(Perm(0)))
try: Dir("q")
except ValueError as e: print(e)
print(json.dumps({"rooms": [asdict(rooms["Cellar"]) | {"exits": {str(k): v for k, v in rooms["Cellar"].exits.items()}}]}, indent=2, sort_keys=True))
def parse(line):
    match line.lower().split():
        case ["go", ("n" | "s" | "e" | "w") as d]: return ("go", Dir(d))
        case ["go", *rest] if rest: return ("where?", " ".join(rest))
        case ["take", thing] | ["pick", "up", thing]: return ("take", thing)
        case []: return None
        case [verb, *_]: return ("what?", verb)
for l in ["go n", "GO  home now", "take pan", "pick up spoon", "", "sing loudly"]: print(repr(l), "->", parse(l))
print(string.Template("$who owes ${amount} to $$whom").substitute(who="Ann", amount=5), string.capwords("the old man"), "%-10s|%+05d|%.3e|%x|%%" % ("ab", 42, 12345.678, 255))
