# Balls that fall and bounce. A click brings another one.
import turtle
from random import choice, randint, uniform

GRAVITY = 0.35
COLORS = ["tomato", "gold", "turquoise", "orchid", "yellowgreen", "deepskyblue"]

screen = turtle.Screen()
screen.title("Click for another ball")
screen.setup(480, 420)
screen.bgcolor("#1b2440")
screen.tracer(0)                         # nothing is shown until update()


class Ball(turtle.Turtle):
    def __init__(self, x, y):
        super().__init__("circle")
        self.penup()
        self.color(choice(COLORS))
        self.size = uniform(0.7, 2.0)
        self.shapesize(self.size)
        self.goto(x, y)
        self.dx = uniform(-4, 4)
        self.dy = 0

    def move(self):
        self.dy -= GRAVITY
        x = self.xcor() + self.dx
        y = self.ycor() + self.dy
        right = screen.window_width() / 2 - 10 * self.size
        floor = 10 * self.size - screen.window_height() / 2
        if abs(x) > right:
            self.dx = -self.dx
            x = right if x > 0 else -right
        if y < floor:
            self.dy = -self.dy * 0.9     # a little is lost each time
            y = floor
            if self.dy < 2:
                self.dy = uniform(9, 14)     # somebody kicks it
        self.goto(x, y)


balls = [Ball(randint(-200, 200), randint(0, 180)) for _ in range(8)]
screen.onclick(lambda x, y: balls.append(Ball(x, y)))


def step():
    for ball in balls:
        ball.move()
    screen.update()
    screen.ontimer(step, 16)


step()
screen.mainloop()
