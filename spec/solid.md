# lib/solid.tlw: bodies in space

A software 3D library in Tallow for windows and canvases. It has no graphics chip to ask: the processor fills every pixel. A first
program is `share/tallow/examples/crate.tlw`, a large one the game Switchback (`apps/switchback/`).

```
var s: Solid; solid_open(&s);
s.begin(&surface); s.look(0, 2, -6, 0, -0.3, 0, 1.2); s.draw(crate, pose(0, 0, 0, turn, 0, 0)); s.finish(rgb(40, 30, 60));
```

Axes: x to the right, y up, z ahead. Angles in radians. Colours 0xAABBGGRR as everywhere. A face is seen from the side from which its
corners run counterclockwise. Nothing nearer than `SOLID_NEAR` (0.12) is drawn.

## Skins
| | |
|---|---|
| `skin_new(w, h) -> *Skin`, `skin_free(s)` | a picture for faces, sides rounded up to 4, 8 … 2048 |
| `s.surface()` | paint on it with `gfx_on`, or write `s.px` |
| `s.done()` | after painting: makes the smaller copies for far away |
| `s.soft`, `s.bias` | smooth when seen close (on); +1, +2: smaller copies sooner |

Texture places run from 0 to 1 over the skin, v downwards, and repeat outside of that.

## Bodies
`body_new()`, `body_free(b)`. A body is built with a pen, then closed with `b.done()`:

| | |
|---|---|
| `b.ink`, `b.own`, `b.at` | colour; 0..255 how much it shines by itself; a pose for all that follows |
| `b.skin(skin, How.Solid)` | for the next faces; `null`: colour alone |
| `b.normal(x, y, z)`, `b.corner(x, y, z, u, v) -> number`, `b.face(a, b, c)` | by hand; at most 65,536 corners |
| `b.quad(a, b, c, d, u, v)` | four corners (3 numbers each) from the lower left, counterclockwise |
| `b.box(x0, y0, z0, x1, y1, z1)`, `b.box_uv(…, per)` | per: units for one repeat of the skin |
| `b.turned(line, sides, u)` | a lathe: pairs radius, height from the bottom up |
| `b.ball(x, y, z, r, sides)`, `b.egg(…)`, `b.bar(from, to, r0, r1, sides)` | |
| `b.fixed` | the body never moves and its colours already are the light on it; only lamps are added |

`How`: `Solid`; `Cut` leaves out pixels with alpha 0 (leaves, fences); `Glass` is mixed by the skin's alpha and `s.glass` (0..256);
`Glow` is added. Glass and glow are kept until `finish` and drawn from far to near (at most 1200 per picture, then the rest is left out).

`pose(x, y, z, yaw, pitch, roll)` turns right, up and tips to the right. `pose_in(&outer, &inner)` puts one inside another,
`pose_scaled(&p, k)` makes it larger.

## A picture
| | |
|---|---|
| `s.begin(&surface)` | clears depth and lamps, not the pixels |
| `s.look(x, y, z, yaw, pitch, roll, wide)` | the eye; wide: what it sees one unit away along the longer side of the picture |
| `s.below`, `s.above`, `s.sun`, `s.sun_aim(x, y, z)` | light from below, above and one side, red, green, blue |
| `s.lamp(x, y, z, r, red, green, blue)` | a light that reaches r units; before the bodies it falls on |
| `s.mist(from, far)`, `s.mist_colour(c)`, `s.sky_mist(skin, turn, low, high, t)` | far 0: none; the last takes the colour from the sky |
| `s.draw(body, pose)`, `s.draw_at(body, &pose)` | near ones first is faster |
| `s.ground(g)` | wide land |
| `s.sprite(skin, how, x, y, z, w, h, colour, flip)` | an upright picture that faces the eye; the place is the middle of its lower edge |
| `s.halo(x, y, z, r, colour, strength)` | a round light in the air |
| `s.sky(skin, turn, low, high)` | the horizon, once around; fills what is still empty |
| `s.finish(colour)` | glass and glow, then the colour where nothing is (0: leave it) |
| `s.sees(x, y, z, r)`, `s.covered(x, y, z, r)` | could a ball be seen; is it wholly behind what is drawn already |
| `s.spot(x, y, z, &sx, &sy, &away) -> bool`, `s.hidden(sx, sy, z)` | a point on the picture; is something before it |
| `s.faces` | faces drawn in this picture |

## Land
`ground_new(blocks_x, blocks_z, cell, x, z)`: blocks of 16 × 16 cells. Fill `high` and `light` at each point (`nz` rows of `nx`), and `kind`
for each cell: which of `skins`, 255 a hole. Then `g.done()`. `g.at(x, z)` is the height. Beyond `g.fine` units a block has half the
detail, beyond twice that a quarter, and so on; common edges are fitted (now and then a single pixel stays open on
very rough land).

## Speed
`Sizer` finds the size at which pictures are ready in time: `z.canvas(w, h)`, draw into it, `z.took(ms)`, then `stretch(g, 0, 0, w, h, c)`.
`z.goal` is 9 ms unless set, `z.least` the smallest part of the width (0.3). The size changes by one hundredth at a time, or by seven when it is far too slow.

What costs: pixels first (a textured, lit pixel about 4 ns, with mist 8 ns in a current browser), then faces (about 0.5 µs). Draw near
things first and ask `covered` before large bodies.

What it does not do: shadows, reflections, smooth edges of bodies, faces that cut through each other in glass.
