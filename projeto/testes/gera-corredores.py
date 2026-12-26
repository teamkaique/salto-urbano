"""Texturas dos corredores a partir dos originais do Microsoft Rocketbox (MIT): cor em 2048, relevo e brilho em 1024.
uso: python3 gera-corredores.py <Assets/Avatars/Adults> <pasta do jogo>"""
import sys, os, numpy as np
from PIL import Image
A, O = sys.argv[1:3]
for i, d, k in (('10', 'Male_Adult_10', 'm024'), ('04', 'Male_Adult_04', 'm006'), ('18', 'Male_Adult_18', 'm023'), ('F2', '../Professions/Sports_Female_02', 'f013')):
    ab = lambda n: Image.open(f'{A}/{d}/Textures/{k}_{n}.tga')
    for p, q in (('body', 74), ('head', 80)):
        ab(p + '_color').convert('RGB').save(f'{O}/p{i}_{p}.webp', quality=q, method=6)
        ab(p + '_normal').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(f'{O}/p{i}_{p}_n.jpg', quality=74, subsampling=0, optimize=True)
        s = np.asarray(ab(p + '_specular').convert('RGB').resize((1024, 1024), Image.LANCZOS), float).max(2); Image.fromarray(np.clip(s / 255 * 255, 0, 255).astype(np.uint8)).save(f'{O}/p{i}_{p}_s.webp', quality=70, method=6)
    if os.path.exists(f'{A}/{d}/Textures/{k}_opacity_color.tga'): ab('opacity_color').resize((1024, 1024), Image.LANCZOS).save(f'{O}/p{i}_opacity.webp', quality=66, method=6, alpha_quality=70)
