# Monta as pranchas A | B | C. uso: python3 prancha.py pasta_das_fotos pasta_de_saida
import sys
from PIL import Image, ImageDraw, ImageFont
P, S = sys.argv[1:3]; F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n)
PT = [('correndo', 'Correndo por trás'), ('parede', 'Perto da parede'), ('contraosol', 'Contra o sol'), ('longe', 'Vista longe')]
V = [('a', 'A', 'como está hoje no site'), ('b', 'B', 'motor atual + luz nova'), ('c', 'C', 'Three.js 188 + a mesma luz')]
def etiqueta(d, x, y, l, t, k=1):
    f, g = F(int(30 * k)), F(int(17 * k)); w = d.textlength(l, f) + d.textlength(t, g) + 34 * k; d.rounded_rectangle((x, y, x + w, y + 42 * k), 8 * k, fill=(14, 18, 28)); d.text((x + 10 * k, y + 3 * k), l, font=f, fill=(255, 196, 40)); d.text((x + 20 * k + d.textlength(l, f), y + 12 * k), t, font=g, fill=(255, 255, 255))
W, H, G, T = 844, 390, 10, 40
im = Image.new('RGB', (W * 3 + G * 4, 56 + (H + T + G) * 4), (24, 28, 38)); d = ImageDraw.Draw(im)
for i, (v, l, t) in enumerate(V): etiqueta(d, G + i * (W + G), 8, l, t)
for r, (n, nome) in enumerate(PT):
    y = 56 + r * (H + T + G); d.text((G + 4, y + 8), nome, font=F(22), fill=(200, 210, 230))
    for i, (v, l, t) in enumerate(V):
        q = Image.open(f'{P}/{v}_{n}.png').convert('RGB').resize((W, H), Image.LANCZOS); x = G + i * (W + G); im.paste(q, (x, y + T)); d.rounded_rectangle((x + 8, y + T + 8, x + 46, y + T + 46), 7, fill=(14, 18, 28)); d.text((x + 16, y + T + 9), l, font=F(28), fill=(255, 196, 40))
im.save(f'{S}/comparacao.jpg', quality=88)
for n, nome in PT:
    q = [Image.open(f'{P}/{v}_{n}.png').convert('RGB') for v, _, _ in V]; w, h = q[0].size; im = Image.new('RGB', (w, 54 + (h + 8) * 3), (24, 28, 38)); d = ImageDraw.Draw(im); d.text((14, 10), nome, font=F(28), fill=(255, 255, 255))
    for i, (v, l, t) in enumerate(V): y = 54 + i * (h + 8); im.paste(q[i], (0, y)); etiqueta(d, 12, y + 12, l, t, 1.15)
    im.save(f'{S}/comparacao_{n}.jpg', quality=90)
