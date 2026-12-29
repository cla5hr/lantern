# Counts the words of a text:   python words.py FILE
import sys
from collections import Counter

if len(sys.argv) > 1:
    with open(sys.argv[1]) as f:
        text = f.read()
else:
    text = """The lamp stood in the window, and the window looked over the sea.
    Every evening the lamp was lit, and every evening a ship far out on the sea
    saw the light and knew that the rocks were near."""

words = [w.strip(".,;:!?\"'()").lower() for w in text.split()]
words = [w for w in words if w]
count = Counter(words)

print(f"{len(words)} words, {len(count)} different ones\n")
widest = max(count.values(), default=1)
for word, n in count.most_common(12):
    bar = "#" * round(30 * n / widest)
    print(f"{word:>12} {n:4} {bar}")

if words:
    print("\nThe longest word:", max(words, key=len))
