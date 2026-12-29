# A tree that grows by itself: every branch is a smaller tree.
import turtle
from random import choice, uniform

LEAVES = ["gold", "orange", "darkorange", "tomato", "firebrick"]

pen = turtle.Turtle(visible=False)
pen.speed(0)
turtle.tracer(12)     # show only every 12th step: that is quicker
turtle.title("Autumn")
turtle.bgcolor("lightcyan")


def tree(length, width):
    if length < 9:                       # too thin for a branch: a leaf
        pen.dot(uniform(6, 11), choice(LEAVES))
        return
    pen.pensize(width)
    pen.pencolor("saddlebrown" if width > 2 else "peru")
    pen.forward(length)
    here, way = pen.position(), pen.heading()
    for turn in (uniform(15, 35), uniform(-35, -15)):
        pen.left(turn)
        tree(length * uniform(0.7, 0.82), width * 0.72)
        pen.penup()                      # back to where the branches part
        pen.goto(here)
        pen.setheading(way)
        pen.pendown()


pen.penup()
pen.goto(0, -190)
pen.setheading(90)
pen.pendown()
tree(88, 14)

for _ in range(40):                      # what the wind has taken
    pen.penup()
    pen.goto(uniform(-190, 190), uniform(-200, -182))
    pen.dot(uniform(5, 10), choice(LEAVES))
turtle.update()
turtle.done()
