# Every click plants a flower.
import turtle
from random import choice, randint

screen = turtle.Screen()
screen.title("Click into the grass")
screen.bgcolor("#cfe8b8")

gardener = turtle.Turtle("turtle")
gardener.color("darkgreen", "yellowgreen")
gardener.speed(8)


def flower(x, y):
    screen.onclick(None)                 # one after the other
    gardener.penup()
    gardener.setheading(gardener.towards(x, y))
    gardener.goto(x, y)
    petals = randint(5, 9)
    size = randint(14, 26)
    color = choice(["hotpink", "white", "gold", "mediumpurple", "tomato", "lightskyblue"])
    for i in range(petals):
        gardener.setheading(i * 360 / petals)
        gardener.forward(size * 0.8)
        gardener.dot(size, color)
        gardener.back(size * 0.8)
    gardener.dot(size * 0.9, "goldenrod" if color != "gold" else "saddlebrown")
    gardener.setheading(270)
    gardener.forward(size * 1.6)
    screen.onclick(flower)


flower(0, 40)
gardener.pencolor("darkgreen")
gardener.goto(-120, -60)
gardener.write("Click anywhere", align="center", font=("Georgia", 15, "italic"))
gardener.goto(-120, -80)
screen.mainloop()
