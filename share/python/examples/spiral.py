# A spiral in the colours of the rainbow
import turtle
from colorsys import hsv_to_rgb

TURNS = 180
ANGLE = 59            # try 61, 89, 119 or 144

turtle.title("Spiral")
turtle.bgcolor("midnightblue")
turtle.speed(0)       # as fast as it can
turtle.hideturtle()

for i in range(TURNS):
    turtle.pencolor(hsv_to_rgb(i / TURNS, 0.7, 1.0))
    turtle.pensize(1 + i / 60)
    turtle.forward(i * 1.4)
    turtle.left(ANGLE)

turtle.done()
