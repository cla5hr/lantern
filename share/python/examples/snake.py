# A snake that grows. The arrow keys steer it; don't bite yourself.
import turtle
from random import randrange

CELL = 20
HALF = 200                               # the meadow goes from -200 to 200

screen = turtle.Screen()
screen.title("Snake")
screen.setup(2 * HALF + 60, 2 * HALF + 90)
screen.bgcolor("honeydew")
screen.tracer(0)

pen = turtle.Turtle(visible=False)
pen.penup()

snake = [(0, 0), (-CELL, 0), (-2 * CELL, 0)]
way = (CELL, 0)
turns = []                               # keys that wait for the next step
apple = (100, 60)
alive = True


def steer(x, y):
    before = turns[-1] if turns else way
    if (x, y) != (-before[0], -before[1]):      # it can't turn on the spot
        turns.append((x, y))


def square(place, color, size=CELL - 2):
    pen.goto(place)
    pen.shape("square")
    pen.shapesize(size / 20)
    pen.color(color)
    pen.stamp()


def new_apple():
    while True:
        place = randrange(-HALF, HALF + 1, CELL), randrange(-HALF, HALF + 1, CELL)
        if place not in snake:
            return place


def draw():
    pen.clear()
    square((0, 0), "palegreen", 2 * HALF + CELL)
    for part in snake[1:]:
        square(part, "seagreen")
    square(snake[0], "darkgreen")
    pen.goto(apple)
    pen.dot(CELL - 4, "crimson")
    pen.goto(0, HALF + 15)
    pen.color("darkslategray")
    text = f"Length {len(snake)}" if alive else f"Length {len(snake)}. Space: once more"
    pen.write(text, align="center", font=("Arial", 13, "bold"))
    screen.update()


def step():
    global way, apple, alive
    if turns:
        way = turns.pop(0)
    head = snake[0][0] + way[0], snake[0][1] + way[1]
    if max(abs(head[0]), abs(head[1])) > HALF or head in snake[:-1]:
        alive = False
    else:
        snake.insert(0, head)
        if head == apple:
            apple = new_apple()
        else:
            snake.pop()
    draw()
    if alive:
        screen.ontimer(step, max(60, 160 - 3 * len(snake)))


def again():
    global way, alive
    if not alive:
        snake[:] = [(0, 0), (-CELL, 0), (-2 * CELL, 0)]
        way, alive = (CELL, 0), True
        turns.clear()
        step()


for key, direction in {"Up": (0, CELL), "Down": (0, -CELL), "Left": (-CELL, 0), "Right": (CELL, 0)}.items():
    screen.onkeypress(lambda d=direction: steer(*d), key)
screen.onkeypress(again, "space")
screen.listen()
step()
screen.mainloop()
