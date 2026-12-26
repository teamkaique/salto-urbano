# Versões menores das imagens, para o menu abrir sem esperar as grandes. uso: python3 gera-leves.py  (dentro de projeto/)
#   tx_leve.webp        os dez materiais (cor e relevo) em quadros de 256, numa imagem só: é com ela que o menu aparece
#   tx_*_512.webp       materiais no tamanho que o perfil de celular usa
#   p??_body/head_1k    rosto e roupa no tamanho que o celular usa
from PIL import Image
L = ['asfalto', 'tijolo', 'madeira', 'concreto', 'concretov', 'reboco', 'cobertura', 'chapa', 'ferrugem', 'calcada']; A = Image.new('RGB', (1280, 1024))
for i, n in enumerate([f'tx_{n}{h}' for n in L for h in ('', '_h')]):
    im = Image.open(n + '.webp').convert('RGB'); A.paste(im.resize((256, 256), Image.LANCZOS), (i % 5 * 256, i // 5 * 256)); im.resize((512, 512), Image.LANCZOS).save(n + '_512.webp', quality=80, method=6)
A.save('tx_leve.webp', quality=62, method=6)
for p in ['10', '04', '18', 'F2']:
    for q in ['body', 'head']:
        im = Image.open(f'p{p}_{q}.webp'); im.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(f'p{p}_{q}_1k.webp', quality=84, method=6)
