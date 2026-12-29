# A tiny adventure. The rooms stand in a dictionary: add some of your own.
ROOMS = {
    "beach": {"text": "You stand on a beach. The tide is out, and there is a dark opening in the cliff.",
              "ways": {"in": "cave"}, "things": ["rope"]},
    "cave": {"text": "It is cool and it drips. A shaft goes down into the dark.",
             "ways": {"out": "beach", "down": "lake", "east": "nook"}, "things": []},
    "nook": {"text": "A small nook. Somebody was here before you.",
             "ways": {"west": "cave"}, "things": ["lantern"]},
    "lake": {"text": "A lake under the earth. On an island in the middle something glitters.",
             "ways": {"up": "cave"}, "things": ["crown"]},
}
HELP = "You can say: go WAY, take THING, look, bag, help, quit"

here = "beach"
bag = []


def look():
    room = ROOMS[here]
    print("\n" + room["text"])
    for thing in room["things"]:
        print(f"There is a {thing} here.")
    print("Ways:", ", ".join(room["ways"]))


print(HELP)
look()
while "crown" not in bag:
    try:
        command = input("> ").lower().split()
    except EOFError:
        break
    match command:
        case ["go", way] | [("in" | "out" | "up" | "down" | "east" | "west") as way]:
            if way not in ROOMS[here]["ways"]:
                print("There is no way there.")
            elif way == "down" and "rope" not in bag:
                print("It is too deep to jump. With a rope, perhaps …")
            elif way == "down" and "lantern" not in bag:
                print("You can't see anything down there. You need a light.")
            else:
                here = ROOMS[here]["ways"][way]
                look()
        case ["take", thing]:
            if thing in ROOMS[here]["things"]:
                ROOMS[here]["things"].remove(thing)
                bag.append(thing)
                print(f"You have the {thing}.")
            else:
                print("There is nothing like that here.")
        case ["look"]:
            look()
        case ["bag"]:
            print("In your bag:", ", ".join(bag) or "nothing")
        case ["quit"]:
            break
        case []:
            pass
        case _:
            print(HELP)

if "crown" in bag:
    print("\nThe crown fits. From now on you rule over a beach, a cave and quite a lot of water.")
