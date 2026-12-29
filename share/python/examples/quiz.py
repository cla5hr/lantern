# A quiz. Put in questions of your own: the first answer is always the right one, the program shuffles them.
from random import shuffle

QUESTIONS = [
    ("Which planet is the largest?", ["Jupiter", "Saturn", "Earth", "Neptune"]),
    ("How many legs does a spider have?", ["8", "6", "10", "12"]),
    ("What is 7 * 8?", ["56", "54", "63", "48"]),
    ("Which of these is not a fruit?", ["Potato", "Pear", "Plum", "Fig"]),
    ("What does len('snake') give?", ["5", "4", "6", "'snake'"]),
    ("Which sea animal has three hearts?", ["Octopus", "Dolphin", "Shark", "Seal"]),
]

name = input("What is your name? ").strip() or "Nobody"
print(f"Hello {name}, here are {len(QUESTIONS)} questions.\n")

shuffle(QUESTIONS)
points = 0
for number, (question, answers) in enumerate(QUESTIONS, 1):
    right = answers[0]
    choices = answers[:]                 # a copy, so that the list above stays as it is
    shuffle(choices)
    print(f"{number}. {question}")
    for letter, choice in zip("abcd", choices):
        print(f"   {letter}) {choice}")
    while True:
        reply = input("   > ").strip().lower()
        if reply in ("a", "b", "c", "d"):
            break
        print("   Type a, b, c or d.")
    if choices["abcd".index(reply)] == right:
        points += 1
        print("   Right!\n")
    else:
        print(f"   No, it is {right}.\n")

print(f"{name}, you have {points} of {len(QUESTIONS)} points.", "*" * points)
