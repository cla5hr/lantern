# Joins the pictures of book/film.js to book/img/lantern.gif, in 256 colours and three quarters of the size.
import json, os
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../build/film')
l = json.load(open(os.path.join(D, 'list.json')))
im = [Image.open(os.path.join(D, f)).convert('RGB').resize((768, 480), Image.LANCZOS) for f, _ in l]
K = [len(im) * k // 9 for k in range(9)]
pal = Image.new('RGB', (768 * 3, 480 * 3)); [pal.paste(im[k], (768 * (i % 3), 480 * (i // 3))) for i, k in enumerate(K)]
pal = pal.quantize(256)
im = [i.quantize(palette=pal, dither=Image.Dither.NONE) for i in im]
im[0].save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'img/lantern.gif'), save_all=True, append_images=im[1:], duration=[t for _, t in l], loop=0, optimize=True, disposal=1)
