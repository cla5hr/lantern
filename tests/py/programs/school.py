# school exercises, as beginners write them
name = "Ada"; age = 36
print("Hello", name, "you are", age, "years old", sep=" ", end=".\n")
print("Next year you will be " + str(age + 1))
numbers = [4, 8, 15, 16, 23, 42]
total = 0
for n in numbers:
    total = total + n
print("Sum:", total, "Average:", total / len(numbers), "Max:", max(numbers), "Min:", min(numbers))
for i in range(1, 11):
    print(f"{i:2} x 7 = {i * 7:3}")
def is_prime(n):
    if n < 2:
        return False
    for d in range(2, int(n ** 0.5) + 1):
        if n % d == 0:
            return False
    return True
print([n for n in range(50) if is_prime(n)])
word = "level"
if word == word[::-1]: print(word, "is a palindrome")
vowels = 0
for c in "Programming is fun":
    if c in "aeiou": vowels += 1
print("vowels:", vowels)
phone = {"Ann": "123", "Bob": "456"}
phone["Cat"] = "789"
for k in phone: print(k, "->", phone[k])
for k, v in sorted(phone.items(), key=lambda kv: kv[1], reverse=True): print(k, v)
print("Ann" in phone, phone.get("Zoe", "unknown"), len(phone), phone.pop("Bob"), phone)
a, b = 0, 1
while a < 200:
    print(a, end=" ")
    a, b = b, a + b
print()
for row in range(5): print(" " * (4 - row) + "*" * (2 * row + 1))
text = """The quick brown fox
jumps over the lazy dog"""
print(text.split("\n"), text.upper(), text.count("o"), text.find("fox"), text.replace("fox", "cat").title())
print("a,b,,c".split(","), " x y ".strip() + "|", "-".join(["1", "2"]), "abc".isalpha(), "12".isdigit(), "Hi".swapcase(), "x".zfill(3), "tEST".capitalize(), "a-b_c".partition("-"), "aXbX".rsplit("X", 1))
matrix = [[1, 2, 3], [4, 5, 6]]
print([[r[i] for r in matrix] for i in range(3)], sum(map(sum, matrix)))
celsius = [0, 37, 100]
print(list(map(lambda c: c * 9 / 5 + 32, celsius)), list(filter(lambda x: x % 2, numbers)))
def greet(who="world", *more, loud=False):
    """Says hello."""
    s = f"Hello {who}" + "".join(f" and {m}" for m in more)
    return s.upper() + "!" if loud else s
print(greet(), greet("Ann"), greet("Ann", "Bob", loud=True), greet.__doc__, greet.__name__)
try:
    int("abc")
except ValueError as e:
    print("Oops:", e)
finally: print("done")
for bad in ("[1,2][5]", "{}['k']", "1/0", "'a' + 1", "None.x", "undefined", "int('x')", "[].pop()", "(1,2)[0] = 3", "len(5)", "'abc'.foo()", "max([])", "open('nofile.txt')", "import nothing", "'%d' % 'x'", "float('x')", "[1].index(2)", "{1}.remove(2)", "sorted([1,'a'])", "range(1.5)", "chr(-1)", "ord('ab')", "'a' * 'b'", "f()", "greet(1, who=2)", "greet(lod=1)", "is_prime()", "is_prime(1, 2)", "next(iter([]))", "abs('x')", "sum(['a'])", "bytes([300])", "{[]: 1}", "a.b = 1", "del zz", "1 < 'a'", "-'a'", "x: int = zz", "assert 1 == 2, 'no'", "raise ValueError", "raise 5"):
    try: exec(bad)
    except Exception as e: print(f"{bad:20} {type(e).__name__}: {e}")
print(type(1), type("a"), type([]), type(None), type(1.0), type(print), type(greet), type(int), type(range(3)), isinstance(True, int), bool(""), bool("0"), bool([]), bool(0.0))
print(7 / 2, 7 // 2, 7 % 2, 2 ** 10, 10 / 5, 1e3, 5 == 5.0, 0.1 + 0.2 == 0.3, round(3.14159, 2), abs(-5), pow(2, 5, 7), 3 > 2 > 1, not True, 1 and 0, 0 or "x", 5 & 3, 5 | 3, 5 ^ 3, ~5, 1 << 4)
print(id(name) == id(name), name is name, [1] is [1], [1, 2] == [1, 2], (1, 2) < (1, 3), "a" < "b", [3, 1, 2].sort(), sorted([3, 1, 2]), list("abc"), tuple([1]), set([1, 1]), str(1.0), repr("it's"), repr('say "hi"'), "tab\there", r"raw\n", "\u00e9\N{BULLET}", b"bytes\x00")
import os.path; print(os.path.join("a", "b").replace("\\", "/"), os.path.splitext("x.tar.gz"), os.path.basename("/a/b.txt"), os.path.dirname("/a/b.txt"))
with open("t.txt", "w") as f: f.write("one\ntwo\n"); print("three", file=f)
with open("t.txt") as f: print([l.rstrip() for l in f])
with open("t.txt", "a") as f: f.writelines(["four\n"])
f = open("t.txt"); print(f.readline(), f.read(3), f.readlines(), f.closed, f.name, f.mode); f.close(); os.remove("t.txt"); print(os.path.exists("t.txt"))
