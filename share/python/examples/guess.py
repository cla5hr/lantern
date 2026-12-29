# Guess the number. Run it, then try to change it: other limits, fewer tries …
from random import randint

LIMIT = 100
secret = randint(1, LIMIT)
print(f"I have thought of a number from 1 to {LIMIT}.")

tries = 0
while True:
    answer = input("Your guess: ")
    if not answer.isdigit():
        print("Only digits, please.")
        continue
    guess = int(answer)
    tries += 1
    if guess < secret:
        print("Larger!")
    elif guess > secret:
        print("Smaller!")
    else:
        break

print(f"Yes, it was {secret}! You needed {tries} tries.")
if tries <= 7:
    print("Nobody can be sure to do it in fewer than 7. Do you see why?")
