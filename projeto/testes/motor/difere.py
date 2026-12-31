# diferença média por ponto da tela entre duas versões. uso: python3 difere.py pasta versao1 versao2 [pasta2]
import sys, numpy as np
from PIL import Image
p, a, b = sys.argv[1:4]; q = sys.argv[4] if len(sys.argv) > 4 else p; T = []
for n in ['correndo', 'parede', 'contraosol', 'longe']:
    try: x, y = [np.asarray(Image.open(f'{d}/{v}_{n}.png').convert('RGB')).astype(int) for d, v in ((p, a), (q, b))]
    except FileNotFoundError: continue
    d = y - x; T.append(abs(d).mean()); print(f'{n:11s} média {abs(d).mean():6.2f} de 255 ({abs(d).mean()/2.55:4.1f}%)  claridade {d.mean():+6.2f}  pontos com mais de 10: {(abs(d).max(2) > 10).mean()*100:5.1f}%')
print(f'geral {sum(T)/len(T):.2f} de 255 ({sum(T)/len(T)/2.55:.2f}%)')
