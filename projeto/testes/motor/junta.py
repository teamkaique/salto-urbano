# junta fotos numa folha. uso: python3 junta.py saida.png larguraColuna arquivo arquivo ... (colunas por linha em COL)
import sys, os
from PIL import Image
s, larg, arqs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
col = int(os.environ.get('COL', '2')); ims = [Image.open(a).convert('RGB') for a in arqs]
ims = [i.resize((larg, round(i.height * larg / i.width)), Image.LANCZOS) if i.width != larg else i for i in ims]; h = max(i.height for i in ims); lin = (len(ims) + col - 1) // col
f = Image.new('RGB', (larg * col, h * lin))
for k, i in enumerate(ims): f.paste(i, (k % col * larg, k // col * h))
f.save(s, quality=90)
