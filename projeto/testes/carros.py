"""Carros de rua do jogo: desenho próprio, sem marca nem logotipo.
   A carroceria nasce de seções ao longo do comprimento; a pintura, os vidros, as frestas e os faróis são desenhados de lado, de cima, de frente e de trás.
   uso: python3 carros.py <pasta de saída>  -> carros.json, tx_carros.webp (cor) e tx_carros_m.webp (vermelho: onde entra a cor da lataria, verde: aspereza, azul: metal).
   As versões _1k, menores, são as que o celular baixa"""
import numpy as np, json, base64, sys, os, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
saida = sys.argv[1] if len(sys.argv) > 1 else '.'; rng = np.random.default_rng(7); SS = 3
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def curva(P):  # interpolação suave sem passar do ponto
    P = sorted(P); xs = np.array([p[0] for p in P], float); ys = np.array([p[1] for p in P], float); d = np.diff(ys) / np.diff(xs); m = np.zeros_like(xs); m[1:-1] = np.where(d[:-1] * d[1:] > 0, 2 * d[:-1] * d[1:] / (d[:-1] + d[1:] + 1e-9), 0); m[0] = d[0]; m[-1] = d[-1]
    def f(x):
        x = np.clip(x, xs[0], xs[-1]); i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2); h = xs[i + 1] - xs[i]; t = (x - xs[i]) / h; return (2*t**3-3*t**2+1)*ys[i] + (t**3-2*t**2+t)*h*m[i] + (-2*t**3+3*t**2)*ys[i+1] + (t**3-t**2)*h*m[i+1]
    return f

# ---------------------------------------------------------------- desenho em metros
class Vista:
    def __init__(s, nome, u0, u1, v0, v1, S):
        s.nome, s.u0, s.u1, s.v0, s.v1, s.S = nome, u0, u1, v0, v1, S; s.w, s.h = int(round((u1 - u0) * S)), int(round((v1 - v0) * S)); z = (s.w * SS, s.h * SS)
        s.cor = Image.new('RGB', z, (236, 236, 236)); s.tin = Image.new('L', z, 255); s.rug = Image.new('L', z, 74); s.met = Image.new('L', z, 40)
    def P(s, pts): return [((u - s.u0) * s.S * SS, (s.v1 - v) * s.S * SS) for u, v in pts]
    def px(s, m): return max(1, int(round(m * s.S * SS)))
    def masc(s, f, borra=0):
        m = Image.new('L', s.cor.size, 0); f(ImageDraw.Draw(m)); return m.filter(ImageFilter.GaussianBlur(borra * s.S * SS)) if borra else m
    def pinta(s, m, cor, tin=0, rug=None, met=None, forca=1.0):
        if forca < 1: m = m.point(lambda v: int(v * forca))
        s.cor.paste(Image.new('RGB', s.cor.size, cor) if isinstance(cor, tuple) else cor, (0, 0), m)
        if tin is not None: s.tin.paste(tin, (0, 0, *s.tin.size), m)
        if rug is not None: s.rug.paste(int(rug * 255), (0, 0, *s.rug.size), m)
        if met is not None: s.met.paste(int(met * 255), (0, 0, *s.met.size), m)
    def pol(s, pts, cor, tin=0, rug=.6, met=0, borra=0, forca=1, r=0):
        def f(d):
            d.polygon(s.P(pts), fill=255)
            if r: d.line(s.P(pts + pts[:2]), fill=255, width=s.px(r * 2), joint='curve')
        s.pinta(s.masc(f, borra), cor, tin, rug, met, forca)
    def linha(s, pts, larg, cor, tin=None, borra=0, forca=1, rug=None): s.pinta(s.masc(lambda d: d.line(s.P(pts), fill=255, width=s.px(larg), joint='curve'), borra), cor, tin, rug, None, forca)
    def elip(s, u, v, ru, rv, cor, tin=0, rug=.4, met=0, borra=0, forca=1): a, b = s.P([(u - ru, v + rv), (u + ru, v - rv)]); s.pinta(s.masc(lambda d: d.ellipse([a, b], fill=255), borra), cor, tin, rug, met, forca)
    def grad(s, pts, baixo, cima, r=0, rug=.06, met=.0):
        vs = [v for _, v in pts]; a, b = min(vs), max(vs); H = s.cor.size[1]; y = (s.v1 - np.arange(H) / (s.S * SS) - a) / (b - a + 1e-9); t = np.clip(y, 0, 1)[:, None]; c = (np.array(baixo) * (1 - t) + np.array(cima) * t).astype(np.uint8); im = Image.fromarray(np.repeat(c[:, None, :], s.cor.size[0], 1)); s.pol(pts, im, 0, rug, met, r=r)
    def ruido(s, esc, seed):
        r = np.random.default_rng(seed); w, h = max(2, int((s.u1 - s.u0) / esc)), max(2, int((s.v1 - s.v0) / esc)); return np.asarray(Image.fromarray((r.random((h + 1, w + 1)) * 255).astype(np.uint8)).resize(s.cor.size, Image.BICUBIC), float) / 255
    def fresta(s, pts, larg=.007): s.linha(pts, larg * 3.2, (120, 120, 120), None, larg * .9, .42); s.linha(pts, larg, (34, 34, 36), 0, 0, .92)
    def suja(s, alto, seed, forca=.5):  # poeira e respingo de baixo para cima
        H, W = s.cor.size[1], s.cor.size[0]; v = (s.v1 - np.arange(H) / (s.S * SS))[:, None]; n = .55 * s.ruido(.22, seed) + .45 * s.ruido(.05, seed + 1); m = np.clip((alto - v) / alto + (n - .55) * .9, 0, 1) * forca * .72; M = Image.fromarray((m * 255).astype(np.uint8)); s.cor.paste(Image.new('RGB', s.cor.size, (126, 104, 80)), (0, 0), M); s.tin.paste(Image.new('L', s.tin.size, 60), (0, 0), M); s.rug.paste(Image.new('L', s.rug.size, 225), (0, 0), M)
    def fim(s): return [i.resize((s.w, s.h), Image.LANCZOS) for i in (s.cor, s.tin, s.rug, s.met)]
FONTE = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def texto(v, t, u, y, alt, cor, brilho=False):
    f = ImageFont.truetype(FONTE, v.px(alt)); m = Image.new('L', v.cor.size, 0); x, z = v.P([(u, y)])[0]; ImageDraw.Draw(m).text((x, z), t, font=f, fill=255, anchor='mm'); v.pinta(m, cor, 0, .6, 0)
def placa(v, u, y, t): v.pol([(u - .2, y - .065), (u + .2, y - .065), (u + .2, y + .065), (u - .2, y + .065)], (232, 234, 232), 0, .45); v.pol([(u - .2, y + .035), (u + .2, y + .035), (u + .2, y + .065), (u - .2, y + .065)], (28, 62, 140), 0, .45); texto(v, t, u, y - .015, .075, (24, 26, 30))

# ---------------------------------------------------------------- malha
class Malha:
    def __init__(s): s.v, s.f, s.z = [], [], []
    def quad(s, a, b, c, d, zona=None):
        for t in ((a, b, c), (a, c, d)): s.tri(*t, zona)
    def tri(s, a, b, c, zona=None):
        n = np.cross(np.subtract(b, a), np.subtract(c, a)); 
        if np.linalg.norm(n) < 1e-9: return
        i = len(s.v); s.v += [a, b, c]; s.f.append((i, i + 1, i + 2)); s.z.append(zona)
def corpo(e, passo):
    """e: dict com as curvas do carro. Devolve a Malha da carroceria."""
    m = Malha(); L0, L1 = e['z']; zs = set(np.round(np.arange(L0, L1 + 1e-6, passo), 3)) | {L0, L1} | set(e.get('cortes', []))
    for zc in e['rodas']: zs |= {round(zc + e['arco'] * math.cos(a), 3) for a in np.linspace(0, math.pi, e.get('na', 9))}
    zs = sorted(z for z in zs if L0 <= z <= L1); zs = [z for i, z in enumerate(zs) if i == 0 or z - zs[i - 1] > .018]; anel = []
    for z in zs:
        w, wt, yb, ys, yt = (float(e[k](z)) for k in ('w', 'wt', 'fundo', 'cinta', 'topo')); arco = 0
        for zc in e['rodas']:
            d = abs(z - zc)
            if d <= e['arco'] + 1e-6: arco = max(arco, e['yr'] + math.sqrt(max(0, e['arco'] ** 2 - d * d)))
        sai = max(yb + .05, arco); h = yt - ys; g = float(sm(.02, .24, h)); bj = e.get('bojo', .02)
        capo = [(w * .955 * k, ys + max(h, 0) * (1 - k * k) * .9 + .0) for k in (.985, .93, .80, .66, .36, 0)]; cab = [(w * .945, ys + .012), (w * .945 + (wt - w * .945) * .5 + .012, ys + h * .47), (wt + .012, yt - .10), (wt - .035, yt - .032), (wt * .62, yt - .006), (0, yt)]
        y = lambda k: sai + (ys - sai) * k; lado = [(w * .86, yb), (w * .955, sai), (w * .99 + bj * .2, y(.16)), (w + bj * .7, y(.38)), (w + bj, y(.60)), (w + bj * .3, y(.84)), (w * .972, y(.965)), (w * .955, ys)]
        p = [(0, yb)] + lado + [(a[0] * (1 - g) + b[0] * g, a[1] * (1 - g) + b[1] * g) for a, b in zip(capo, cab)]
        kf = float(sm(L1 - .75, L1, z)) * e.get('nariz', .16); kr = float(sm(L0 + .6, L0, z)) * e.get('traseira', .09); anel.append([(x, yy, z - kf * (x / w) ** 2 * 1.0 + kr * (x / w) ** 2) for x, yy in p])
    n = len(anel[0])
    for i in range(len(anel) - 1):
        A, B = anel[i], anel[i + 1]
        for j in range(n - 1):
            for s in (1, -1):
                a, b, c, d = [(s * q[0], q[1], q[2]) for q in (A[j], B[j], B[j + 1], A[j + 1])]; zona = 'baixo' if j == 0 else None
                m.quad(*((a, b, c, d) if s < 0 else (b, a, d, c)), zona)
    for A, frente in ((anel[0], False), (anel[-1], True)):
        for j in range(1, n - 1):
            a, b = A[j], A[j + 1]; q = [(-a[0], a[1], a[2]), (a[0], a[1], a[2]), (b[0], b[1], b[2]), (-b[0], b[1], b[2])]; m.quad(*(q if frente else q[::-1]), 'frente' if frente else 'tras')
    # caixa de roda escura por dentro
    for zc in e['rodas']:
        for s in (1, -1):
            T = [(zc + e['arco'] * math.cos(a), e['yr'] + e['arco'] * math.sin(a)) for a in np.linspace(0, math.pi, 8)]; w = float(e['w'](zc))
            for (z0, y0), (z1, y1) in zip(T, T[1:]):
                a, b, c, d = (s * w * .95, y0, z0), (s * w * .95, y1, z1), (s * w * .55, y1, z1), (s * w * .55, y0, z0); m.quad(*((a, b, c, d) if s > 0 else (d, c, b, a)), 'preto')
            c0 = (s * w * .55, e['yr'] + .05, zc)
            for (z0, y0), (z1, y1) in zip(T, T[1:]): t = ((s * w * .55, y0, z0), (s * w * .55, y1, z1), c0); m.tri(*(t if s < 0 else t[::-1]), 'preto')
    return m
def corpo_longe(e):
    """a mesma carroceria para quem vê do alto dos prédios: só os cortes que mudam a silhueta, sem caixa de roda (o desenho da lateral já traz a roda escura)"""
    m = Malha(); L0, L1 = e['z']; zs = sorted({L0, L1} | {round(z, 3) for z in e.get('cortes', []) if L0 < z < L1}); n = 0
    while n < len(zs) - 1:  # vão grande ganha um corte no meio, para a curva do teto não virar rampa
        if zs[n + 1] - zs[n] > 1.5: zs.insert(n + 1, (zs[n] + zs[n + 1]) / 2)
        n += 1
    zs = [z for i, z in enumerate(zs) if i in (0, len(zs) - 1) or z - zs[i - 1] > .12]; anel = []
    for z in zs:
        w, wt, yb, ys, yt = (float(e[k](z)) for k in ('w', 'wt', 'fundo', 'cinta', 'topo')); h = yt - ys; g = float(sm(.02, .24, h)); bj = e.get('bojo', .02)
        capo = [(w * .93, ys + max(h, 0) * .3), (w * .66, ys + max(h, 0) * .6), (0, ys + max(h, 0) * .9)]; cab = [(w * .945 + (wt - w * .945) * .5 + .012, ys + h * .47), (wt - .02, yt - .05), (0, yt)]
        kf = float(sm(L1 - .75, L1, z)) * e.get('nariz', .16); kr = float(sm(L0 + .6, L0, z)) * e.get('traseira', .09)
        p = [(w * .94, yb + .06), (w + bj, yb + (ys - yb) * .6), (w * .955, ys)] + [(a[0] * (1 - g) + b[0] * g, a[1] * (1 - g) + b[1] * g) for a, b in zip(capo, cab)]; anel.append([(x, y, z - kf * (x / w) ** 2 + kr * (x / w) ** 2) for x, y in p])
    n = len(anel[0])
    for A, B in zip(anel, anel[1:]):
        for j in range(n - 1):
            for s in (1, -1): a, b, c, d = [(s * q[0], q[1], q[2]) for q in (A[j], B[j], B[j + 1], A[j + 1])]; m.quad(*((a, b, c, d) if s < 0 else (b, a, d, c)), None)
    for A, frente in ((anel[0], False), (anel[-1], True)):
        for j in range(n - 1): a, b = A[j], A[j + 1]; q = [(-a[0], a[1], a[2]), (a[0], a[1], a[2]), (b[0], b[1], b[2]), (-b[0], b[1], b[2])]; m.quad(*(q if frente else q[::-1]), 'frente' if frente else 'tras')
    return m
def caixa(m, x0, x1, y0, y1, z0, z1, zona='preto'):
    c = lambda i, j, k: ((x0, x1)[i], (y0, y1)[j], (z0, z1)[k])
    for q in (((1,0,1),(1,0,0),(1,1,0),(1,1,1)), ((0,0,0),(0,0,1),(0,1,1),(0,1,0)), ((0,1,1),(1,1,1),(1,1,0),(0,1,0)), ((0,0,0),(1,0,0),(1,0,1),(0,0,1)), ((0,0,1),(1,0,1),(1,1,1),(0,1,1)), ((1,0,0),(0,0,0),(0,1,0),(1,1,0))): m.quad(*[c(*i) for i in q], zona)
def retrovisor(m, x, y, z, zona='lata'):
    for s in (1, -1): caixa(m, *sorted((s * x, s * (x + .17))), y, y + .13, z, z + .09, zona); caixa(m, *sorted((s * (x - .03), s * (x + .03))), y + .02, y + .06, z + .01, z + .05, 'preto')

def fecha(m, vistas, cel, vinco=math.cos(math.radians(38))):
    """normais com vinco, UV pela vista que melhor enxerga a face, pontos repetidos juntos"""
    V = np.array(m.v, float); F = np.array(m.f); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); ar = np.linalg.norm(fn, axis=1, keepdims=True); fu = fn / ar; viz = {}
    for i, f in enumerate(F):
        for k in f: viz.setdefault(tuple(np.round(V[k], 4)), []).append(i)
    pt, out, idx = {}, [], []
    for i, f in enumerate(F):
        zo = m.z[i]; n = fu[i]; C = V[f].mean(0)
        if zo in (None, 'lata'): zo = ('lado' if abs(n[0]) > .50 and abs(n[0]) > abs(n[2]) * .8 else 'topo' if n[1] > (.30 if n[2] > 0 else .55) else 'frente' if n[2] > 0 else 'tras') if zo is None else 'lata'
        for k in f:
            p = V[k]; N = sum(fn[j] for j in viz[tuple(np.round(p, 4))] if fu[j] @ n > vinco); N = N / np.linalg.norm(N)
            if zo in cel: u, v = cel[zo]
            else: vi = vistas[zo]; a, b = {'lado': (p[2], p[1]), 'topo': (p[2], p[0]), 'frente': (p[0], p[1]), 'tras': (-p[0], p[1])}[zo]; u = vi.x + np.clip((a - vi.u0) * vi.S, 1, vi.w - 1); v = vi.y + np.clip((vi.v1 - b) * vi.S, 1, vi.h - 1)
            ch = (*np.round(p, 3), *np.round(N, 2), round(float(u), 1), round(float(v), 1))
            if ch not in pt: pt[ch] = len(out); out.append((p, N, (u, v)))
            idx.append(pt[ch])
    return out, idx

# ---------------------------------------------------------------- os carros
VID_B, VID_C = (20, 27, 31), (66, 84, 94)
def vidro(v, pts, r=.02): v.pol(pts, (16, 17, 18), 0, .5, r=r + .012); v.grad(pts, VID_B, VID_C, r)
def lado_comum(v, e):
    v.linha([(z, float(e['cinta'](z)) - .055) for z in np.linspace(e['z'][0] + .1, e['z'][1] - .1, 40)], .035, (255, 255, 255), None, .02, .5); v.linha([(z, float(e['cinta'](z)) - .13) for z in np.linspace(e['z'][0] + .1, e['z'][1] - .1, 40)], .05, (120, 122, 126), None, .03, .4)
    v.pol([(e['z'][0], .15), (e['z'][1], .15), (e['z'][1], .34), (e['z'][0], .34)], (60, 60, 62), None, None, None, .05, .55)
    for zc in e['rodas']: v.elip(zc, e['yr'], e['arco'] + .035, e['arco'] + .035, (90, 90, 92), None, None, None, .012, .6); v.elip(zc, e['yr'], e['arco'] + .008, e['arco'] + .008, (18, 18, 19), 0, .9)
def farol(v, u, y, ru, rv, amb=True):
    v.pol([(u - ru, y - rv), (u + ru, y - rv * .8), (u + ru, y + rv), (u - ru, y + rv * .85)], (30, 32, 34), 0, .3, r=.02); v.pol([(u - ru, y - rv), (u + ru, y - rv * .8), (u + ru, y + rv), (u - ru, y + rv * .85)], (196, 204, 208), 0, .08, .3, r=.004); v.elip(u, y, min(ru, rv) * .86, min(ru, rv) * .86, (246, 248, 250), 0, .05, .2); v.elip(u, y, min(ru, rv) * .40, min(ru, rv) * .40, (150, 160, 166), 0, .05, .4)
    if amb: s = 1 if u > 0 else -1; v.pol([(u + s * ru * .62, y - rv * .8), (u + s * ru, y - rv * .8), (u + s * ru, y + rv), (u + s * ru * .62, y + rv)], (222, 128, 30), 0, .15)
def hatch():
    e = dict(z=(-1.90, 1.90), rodas=(-1.22, 1.20), arco=.335, yr=.285, bojo=.022, nariz=.17, traseira=.07, raio=.285, bit=.70, w=curva([(-1.9, .755), (-1.5, .79), (0, .80), (1.3, .79), (1.9, .74)]), wt=curva([(-1.9, .60), (-1.2, .62), (0, .625), (.9, .60)]), fundo=curva([(-1.9, .30), (-1.6, .22), (1.6, .20), (1.9, .27)]), cinta=curva([(-1.9, .93), (-1.0, .945), (.4, .90), (1.0, .87), (1.55, .80), (1.82, .73), (1.9, .60)]), topo=curva([(-1.9, .97), (-1.84, 1.05), (-1.60, 1.34), (-1.38, 1.425), (-.6, 1.46), (.05, 1.44), (.32, 1.37), (.98, .925), (1.2, .90), (1.55, .835), (1.82, .755), (1.9, .62)]), cortes=[-1.84, -1.60, -1.38, .05, .32, .98, 1.82])
    def pinta(S):
        L = Vista('lado', -1.95, 1.95, .15, 1.50, S); lado_comum(L, e); J = lambda z: float(e['cinta'](z)) + .025
        vidro(L, [(.70, J(.7)), (-.18, J(0)), (-.18, 1.345), (.20, 1.33)]); vidro(L, [(-.28, J(0)), (-1.02, J(-1)), (-1.02, 1.335), (-.28, 1.345)]); vidro(L, [(-1.12, J(-1)), (-1.52, J(-1.4)), (-1.34, 1.31), (-1.12, 1.33)])
        for p in ([(.80, .88), (.74, .30)], [(-.23, .90), (-.23, .30), (.74, .30)], [(-1.07, .94), (-1.05, .72), (-.90, .56), (-.86, .30), (-.23, .30)], [(.80, .88), (.70, .93), (.20, 1.37), (-1.05, 1.375), (-1.07, .94)]): L.fresta(p)
        L.pol([(-1.88, .50), (-1.56, .50), (-1.56, .545), (-1.88, .545)], (30, 31, 32), 0, .7); L.pol([(-.88, .48), (.84, .48), (.84, .535), (-.88, .535)], (30, 31, 32), 0, .75); 
        for z in (-.12, -.92): L.pol([(z, .80), (z - .16, .80), (z - .16, .835), (z, .835)], (24, 25, 26), 0, .5, r=.008)
        L.pol([(-1.9, .26), (-1.62, .26), (-1.60, .50), (-1.9, .50)], (44, 45, 46), 0, .7); L.pol([(1.60, .24), (1.9, .24), (1.9, .52), (1.58, .52)], (44, 45, 46), 0, .7); L.elip(1.42, .60, .03, .018, (226, 136, 30), 0, .2); L.pol([(-1.83, .62), (-1.93, .62), (-1.93, .92), (-1.80, .92)], (168, 22, 20), 0, .15, r=.01); L.pol([(1.70, .60), (1.93, .60), (1.93, .76), (1.74, .78)], (200, 208, 212), 0, .1, r=.01); L.suja(.55, 11, .5)
        T = Vista('topo', -1.95, 1.95, -.85, .85, S); T.pol([(.98, -.66), (.98, .66), (.34, .55), (.34, -.55)], (14, 15, 16), 0, .4, r=.03); T.grad([(.95, -.63), (.95, .63), (.37, .52), (.37, -.52)], (38, 50, 57), (58, 74, 84)); 
        for s in (1, -1): T.linha([(.97, s * .10), (.60, s * .42)], .014, (12, 12, 13), 0); T.fresta([(1.80, s * .60), (1.04, s * .64)]); T.linha([(1.75, s * .28), (1.05, s * .36)], .05, (255, 255, 255), None, .02, .45)
        T.fresta([(1.04, -.64), (1.04, .64)]); T.pol([(1.03, -.5), (1.03, .5), (.985, .5), (.985, -.5)], (24, 25, 26), 0, .7)
        for y in (-.36, -.12, .12, .36): T.linha([(.2, y), (-1.35, y)], .02, (170, 172, 174), None, .008, .35)
        F = Vista('frente', -.85, .85, .15, 1.50, S); F.pol([(-.85, .15), (.85, .15), (.85, .52), (-.85, .52)], (46, 47, 48), 0, .7); F.pol([(-.46, .24), (.46, .24), (.44, .36), (-.44, .36)], (12, 12, 13), 0, .8, r=.02)
        for y in (.27, .305, .34): F.linha([(-.44, y), (.44, y)], .008, (60, 61, 62), 0)
        F.pol([(-.38, .60), (.38, .60), (.40, .70), (-.40, .70)], (14, 14, 15), 0, .6, r=.015); [F.linha([(-.38, y), (.38, y)], .009, (74, 76, 78), 0) for y in (.625, .65, .675)]
        for s in (1, -1): farol(F, s * .57, .665, .145, .07); F.elip(s * .56, .33, .05, .05, (210, 216, 220), 0, .1, .2)
        placa(F, 0, .455, 'JQP 4C17'); F.suja(.5, 21, .35)
        R = Vista('tras', -.85, .85, .15, 1.50, S); R.pol([(-.85, .15), (.85, .15), (.85, .54), (-.85, .54)], (46, 47, 48), 0, .7); vidro(R, [(-.58, 1.0), (.58, 1.0), (.50, 1.31), (-.50, 1.31)], .03); R.fresta([(-.62, .56), (-.64, .97), (-.54, 1.36), (.54, 1.36), (.64, .97), (.62, .56)]); R.linha([(.05, 1.0), (-.34, 1.06)], .012, (10, 10, 11), 0)
        for s in (1, -1): R.pol([(s * .63, .60), (s * .80, .60), (s * .80, .92), (s * .65, .92)], (150, 18, 18), 0, .12, r=.015); R.pol([(s * .65, .70), (s * .79, .70), (s * .79, .77), (s * .65, .77)], (230, 226, 220), 0, .12); R.pol([(s * .65, .60), (s * .79, .60), (s * .79, .68), (s * .65, .68)], (224, 126, 34), 0, .12)
        placa(R, 0, .72, 'JQP 4C17'); R.pol([(-.14, .84), (.14, .84), (.14, .87), (-.14, .87)], (24, 25, 26), 0, .5); R.elip(-.5, .22, .03, .03, (20, 20, 20), 0, .5); R.suja(.7, 31, .5); return L, T, F, R
    def extra(m): retrovisor(m, .80, .93, .56)
    return 'hatch', e, pinta, extra
def seda():
    e = dict(z=(-2.16, 2.12), rodas=(-1.32, 1.34), arco=.345, yr=.30, bojo=.024, nariz=.20, traseira=.13, raio=.30, bit=.72, w=curva([(-2.16, .78), (-1.6, .82), (0, .835), (1.4, .82), (2.12, .75)]), wt=curva([(-1.6, .60), (-.8, .63), (.2, .635), (1.0, .60)]), fundo=curva([(-2.16, .32), (-1.8, .22), (1.8, .20), (2.12, .27)]), cinta=curva([(-2.16, .90), (-1.3, .965), (.4, .915), (1.1, .87), (1.7, .79), (2.03, .71), (2.12, .58)]), topo=curva([(-2.16, .93), (-2.06, 1.0), (-1.52, 1.03), (-.90, 1.375), (-.62, 1.425), (0, 1.445), (.18, 1.42), (.45, 1.33), (1.16, .92), (1.7, .825), (2.03, .735), (2.12, .60)]), cortes=[-2.06, -1.52, -.90, -.62, .18, .45, 1.16, 2.03])
    def pinta(S):
        L = Vista('lado', -2.2, 2.16, .15, 1.48, S); lado_comum(L, e); J = lambda z: float(e['cinta'](z)) + .025
        vidro(L, [(.86, J(.86)), (-.10, J(0)), (-.10, 1.335), (.32, 1.32)]); vidro(L, [(-.20, J(0)), (-.98, J(-1)), (-.92, 1.26), (-.72, 1.325), (-.20, 1.335)]); vidro(L, [(-1.06, J(-1)), (-1.34, J(-1.3)), (-1.0, 1.23)], .008)
        L.linha([(.90, .955), (-1.36, 1.0)], .014, (196, 200, 204), 0, 0, 1, .2)
        for p in ([(.96, .88), (.92, .28)], [(-.15, .92), (-.15, .28), (.92, .28)], [(-1.02, .96), (-1.02, .74), (-.88, .58), (-.84, .28), (-.15, .28)], [(.96, .88), (.86, .95), (.32, 1.36), (-.72, 1.365), (-1.02, .97)]): L.fresta(p)
        for z in (-.04, -.88): L.pol([(z, .80), (z - .18, .80), (z - .18, .83), (z, .83)], (210, 212, 214), 0, .2, .8, r=.006)
        L.linha([(1.75, .52), (-1.95, .56)], .016, (150, 152, 156), None, .006, .5); L.fresta([(-1.75, .30), (-1.72, .72), (-2.2, .72)]); L.fresta([(1.74, .24), (1.72, .56), (2.1, .56)]); L.pol([(1.86, .60), (2.12, .60), (2.12, .74), (1.80, .76)], (200, 208, 212), 0, .1, r=.01); L.pol([(-1.84, .74), (-2.2, .74), (-2.2, .92), (-1.90, .93)], (160, 20, 20), 0, .15, r=.01); L.suja(.45, 41, .38)
        T = Vista('topo', -2.2, 2.16, -.88, .88, S); T.pol([(1.14, -.68), (1.14, .68), (.46, .57), (.46, -.57)], (14, 15, 16), 0, .4, r=.03); T.grad([(1.10, -.65), (1.10, .65), (.49, .54), (.49, -.54)], (38, 50, 57), (58, 74, 84)); T.pol([(-.92, -.55), (-.92, .55), (-1.46, .62), (-1.46, -.62)], (14, 15, 16), 0, .4, r=.03); T.grad([(-.95, -.52), (-.95, .52), (-1.43, .59), (-1.43, -.59)], (30, 40, 46), (50, 64, 73))
        for s in (1, -1): T.linha([(1.12, s * .10), (.74, s * .44)], .014, (12, 12, 13), 0); T.fresta([(2.0, s * .62), (1.18, s * .67)]); T.linha([(1.95, s * .30), (1.2, s * .40)], .06, (255, 255, 255), None, .025, .45); T.fresta([(-2.05, s * .66), (-1.52, s * .66)])
        T.fresta([(1.18, -.67), (1.18, .67)]); T.fresta([(-1.52, -.66), (-1.52, .66)])
        F = Vista('frente', -.88, .88, .15, 1.48, S); F.pol([(-.50, .24), (.50, .24), (.46, .38), (-.46, .38)], (12, 12, 13), 0, .8, r=.02); [F.linha([(-.48, y), (.48, y)], .008, (60, 61, 62), 0) for y in (.27, .305, .34)]; F.pol([(-.36, .58), (.36, .58), (.42, .71), (-.42, .71)], (14, 14, 15), 0, .6, r=.015); F.linha([(-.42, .72), (.42, .72)], .016, (214, 218, 222), 0, 0, 1, .15); [F.linha([(-.40, y), (.40, y)], .009, (120, 124, 128), 0) for y in (.61, .645, .68)]
        for s in (1, -1): farol(F, s * .60, .665, .17, .072); F.elip(s * .62, .32, .055, .045, (210, 216, 220), 0, .1, .2); F.fresta([(s * .30, .56), (s * .83, .56)], .005)
        placa(F, 0, .47, 'PKT 7B62'); F.suja(.42, 51, .3)
        R = Vista('tras', -.88, .88, .15, 1.48, S); R.fresta([(-.66, .97), (-.62, .74), (.62, .74), (.66, .97)]); R.fresta([(-.85, .56), (.85, .56)], .005); R.pol([(-.5, .20), (.5, .20), (.5, .30), (-.5, .30)], (30, 31, 32), 0, .8)
        for s in (1, -1): R.pol([(s * .48, .76), (s * .84, .74), (s * .84, .90), (s * .52, .92)], (158, 18, 18), 0, .12, r=.015); R.pol([(s * .52, .78), (s * .64, .78), (s * .64, .83), (s * .52, .83)], (232, 228, 222), 0, .12); R.elip(s * .55, .22, .035, .03, (170, 172, 174), 0, .2, .9)
        placa(R, 0, .64, 'PKT 7B62'); R.linha([(-.45, .93), (.45, .93)], .018, (204, 208, 212), 0, 0, 1, .2); R.suja(.55, 61, .4); return L, T, F, R
    def extra(m): retrovisor(m, .83, .945, .70)
    return 'seda', e, pinta, extra
def picape():
    e = dict(z=(-2.22, 2.16), rodas=(-1.40, 1.36), arco=.37, yr=.32, bojo=.022, nariz=.18, traseira=.03, raio=.32, bit=.74, w=curva([(-2.22, .81), (0, .83), (1.4, .82), (2.16, .76)]), wt=curva([(-.7, .63), (.2, .64), (1.0, .61)]), fundo=curva([(-2.22, .38), (-1.8, .28), (1.8, .25), (2.16, .32)]), cinta=curva([(-2.22, 1.00), (-.6, 1.00), (.4, .975), (1.1, .94), (1.7, .87), (2.06, .80), (2.16, .66)]), topo=curva([(-2.22, 1.0), (-.66, 1.0), (-.60, 1.30), (-.50, 1.50), (-.1, 1.545), (.20, 1.52), (.44, 1.42), (1.14, .985), (1.7, .90), (2.06, .82), (2.16, .68)]), cortes=[-.66, -.60, -.50, .20, .44, 1.14, 2.06])
    def pinta(S):
        L = Vista('lado', -2.26, 2.2, .2, 1.6, S); lado_comum(L, e); vidro(L, [(.86, .99), (-.06, 1.01), (-.06, 1.42), (.34, 1.41)]); vidro(L, [(-.18, 1.01), (-.50, 1.02), (-.40, 1.41), (-.18, 1.42)], .012)
        for p in ([(.98, .95), (.94, .36)], [(-.14, 1.0), (-.14, .36), (.94, .36)], [(-.66, 1.0), (-.66, .36)], [(.98, .95), (.88, 1.0), (.34, 1.45), (-.14, 1.46), (-.14, 1.0)]): L.fresta(p)
        L.pol([(-.02, .84), (-.20, .84), (-.20, .875), (-.02, .875)], (24, 25, 26), 0, .5, r=.008); L.pol([(-2.2, 1.0), (-.68, 1.0), (-.68, 1.04), (-2.2, 1.04)], (30, 31, 32), 0, .8); L.pol([(-2.24, .42), (-1.86, .42), (-1.86, .54), (-2.24, .54)], (44, 45, 46), 0, .7); L.pol([(1.78, .28), (2.2, .28), (2.2, .62), (1.76, .62)], (44, 45, 46), 0, .7); [L.elip(z, e['yr'], .43, .43, (44, 45, 46), 0, .75) for z in e['rodas']]; [L.elip(z, e['yr'], .378, .378, (16, 16, 17), 0, .9) for z in e['rodas']]; L.pol([(-1.0, .36), (.94, .36), (.94, .43), (-1.0, .43)], (44, 45, 46), 0, .7); L.pol([(1.90, .68), (2.2, .68), (2.2, .84), (1.84, .86)], (200, 208, 212), 0, .1, r=.01); L.pol([(-2.14, .68), (-2.26, .68), (-2.26, .94), (-2.14, .94)], (160, 20, 20), 0, .15); L.suja(.70, 71, .6)
        T = Vista('topo', -2.26, 2.2, -.88, .88, S); T.pol([(1.12, -.68), (1.12, .68), (.45, .58), (.45, -.58)], (14, 15, 16), 0, .4, r=.03); T.grad([(1.08, -.65), (1.08, .65), (.48, .55), (.48, -.55)], (38, 50, 57), (58, 74, 84)); T.pol([(-.72, -.72), (-.72, .72), (-2.16, .74), (-2.16, -.74)], (40, 41, 42), 0, .85); [T.linha([(-.74, y), (-2.14, y)], .03, (22, 23, 24), 0, .006) for y in np.arange(-.64, .65, .128)]; T.pol([(-2.17, -.8), (-2.17, .8), (-2.22, .8), (-2.22, -.8)], (236, 236, 236), 255, .3)
        for s in (1, -1): T.linha([(1.10, s * .10), (.72, s * .44)], .014, (12, 12, 13), 0); T.fresta([(2.04, s * .62), (1.16, s * .67)]); T.linha([(1.98, s * .30), (1.2, s * .40)], .06, (255, 255, 255), None, .025, .45)
        T.fresta([(1.16, -.67), (1.16, .67)])
        F = Vista('frente', -.88, .88, .2, 1.6, S); F.pol([(-.88, .2), (.88, .2), (.88, .60), (-.88, .60)], (46, 47, 48), 0, .7); F.pol([(-.42, .32), (.42, .32), (.42, .44), (-.42, .44)], (12, 12, 13), 0, .8, r=.02); F.pol([(-.40, .66), (.40, .66), (.42, .80), (-.42, .80)], (14, 14, 15), 0, .6, r=.015); [F.linha([(-.40, y), (.40, y)], .012, (90, 92, 94), 0) for y in (.69, .73, .77)]
        for s in (1, -1): farol(F, s * .60, .745, .155, .08); F.elip(s * .60, .42, .05, .05, (210, 216, 220), 0, .1, .2)
        placa(F, 0, .53, 'OUM 3D90'); F.suja(.62, 81, .5)
        R = Vista('tras', -.88, .88, .2, 1.6, S); vidro(R, [(-.56, 1.08), (.56, 1.08), (.52, 1.40), (-.52, 1.40)], .02); R.pol([(-.88, .2), (.88, .2), (.88, .54), (-.88, .54)], (46, 47, 48), 0, .7); R.fresta([(-.66, .56), (-.66, .99), (.66, .99), (.66, .56)]); R.pol([(-.15, .86), (.15, .86), (.15, .90), (-.15, .90)], (24, 25, 26), 0, .5)
        for s in (1, -1): R.pol([(s * .70, .60), (s * .84, .60), (s * .84, .95), (s * .70, .95)], (150, 18, 18), 0, .12, r=.01); R.pol([(s * .71, .74), (s * .83, .74), (s * .83, .80), (s * .71, .80)], (230, 226, 220), 0, .12)
        placa(R, 0, .46, 'OUM 3D90'); R.suja(.8, 91, .6); return L, T, F, R
    def extra(m): retrovisor(m, .82, 1.0, .72, 'preto'); caixa(m, -.80, -.74, 1.0, 1.05, -2.2, -.68, 'lata'); caixa(m, .74, .80, 1.0, 1.05, -2.2, -.68, 'lata')
    return 'picape', e, pinta, extra
def kombi():
    e = dict(z=(-2.12, 2.12), rodas=(-1.18, 1.22), arco=.35, yr=.30, bojo=.02, nariz=.20, traseira=.12, raio=.30, bit=.72, w=curva([(-2.12, .80), (-1.7, .85), (1.5, .85), (2.12, .78)]), wt=curva([(-2.12, .66), (-1.6, .72), (1.3, .72), (1.9, .66)]), fundo=curva([(-2.12, .36), (-1.9, .26), (1.9, .26), (2.12, .34)]), cinta=curva([(-2.12, 1.14), (-1.6, 1.16), (1.6, 1.16), (2.12, 1.12)]), topo=curva([(-2.12, 1.20), (-2.08, 1.58), (-1.94, 1.84), (-1.6, 1.93), (0, 1.96), (1.36, 1.93), (1.66, 1.82), (2.06, 1.22), (2.12, 1.15)]), cortes=[-2.08, -1.94, 1.36, 1.66, 2.06])
    CR = (238, 230, 212)
    def pinta(S):
        L = Vista('lado', -2.16, 2.16, .2, 2.02, S); lado_comum(L, e); L.pol([(-2.16, 1.10), (2.16, 1.10), (2.16, 2.02), (-2.16, 2.02)], CR, 0, .35); L.linha([(-2.1, 1.10), (2.1, 1.10)], .022, (206, 208, 210), 0, 0, 1, .2)
        for a, b in ((1.62, .92), (.80, .06), (-.06, -.80), (-.92, -1.66)): vidro(L, [(a - (.0 if a < 1.5 else .02), 1.24), (b, 1.24), (b, 1.70), (a - (.0 if a < 1.5 else .30), 1.70)], .03)
        for p in ([(.88, 1.78), (.88, .34)], [(1.70, 1.2), (1.68, .72)], [(.02, 1.78), (.02, .34)], [(-.86, 1.78), (-.86, .34)], [(1.36, 1.78), (-.86, 1.78)], [(.88, .34), (-.86, .34)]): L.fresta(p)
        for z in (1.0, .10): L.pol([(z, .98), (z - .13, .98), (z - .13, 1.01), (z, 1.01)], (206, 208, 210), 0, .2, .8)
        for k in range(7): L.pol([(-1.78 + k * .05, .92), (-1.75 + k * .05, .92), (-1.75 + k * .05, 1.05), (-1.78 + k * .05, 1.05)], (26, 27, 28), 0, .7)
        L.linha([(1.95, .62), (-2.0, .62)], .02, (210, 212, 214), None, .008, .4); L.pol([(-2.16, .36), (-1.9, .36), (-1.9, .46), (-2.16, .46)], (222, 222, 218), 0, .4); L.pol([(1.86, .36), (2.16, .36), (2.16, .46), (1.86, .46)], (222, 222, 218), 0, .4); L.suja(.75, 101, .65)
        for x, y in ((-1.52, .40), (.62, .36), (-.5, .35), (1.58, .42)): L.elip(x, y, .07, .035, (112, 58, 26), 0, .95, 0, .016, .85)
        T = Vista('topo', -2.16, 2.16, -.9, .9, S); T.pol([(-2.16, -.9), (2.16, -.9), (2.16, .9), (-2.16, .9)], CR, 0, .4); T.pol([(2.04, -.68), (2.04, .68), (1.70, .60), (1.70, -.60)], (14, 15, 16), 0, .4, r=.02); T.grad([(2.02, -.66), (2.02, -.02), (1.72, -.02), (1.72, -.58)], (34, 45, 51), (56, 72, 82)); T.grad([(2.02, .02), (2.02, .66), (1.72, .58), (1.72, .02)], (34, 45, 51), (56, 72, 82)); [T.linha([(1.3, y), (-1.7, y)], .03, (196, 188, 170), None, .01, .5) for y in (-.5, -.25, 0, .25, .5)]; T.suja(9, 111, .0)
        F = Vista('frente', -.9, .9, .2, 2.02, S); F.pol([(-.9, 1.10), (.9, 1.10), (.9, 2.02), (-.9, 2.02)], CR, 0, .35); F.pol([(-.80, 1.10), (0, .60), (.80, 1.10)], CR, 0, .35); F.linha([(-.80, 1.10), (0, .60), (.80, 1.10)], .02, (206, 208, 210), 0, 0, 1, .2); F.pol([(-.68, 1.22), (-.02, 1.22), (-.02, 1.75), (-.60, 1.75)], (14, 15, 16), 0, .4, r=.025); F.pol([(.68, 1.22), (.02, 1.22), (.02, 1.75), (.60, 1.75)], (14, 15, 16), 0, .4, r=.025); F.grad([(-.66, 1.24), (-.03, 1.24), (-.03, 1.73), (-.59, 1.73)], (34, 45, 51), (60, 78, 88)); F.grad([(.66, 1.24), (.03, 1.24), (.03, 1.73), (.59, 1.73)], (34, 45, 51), (60, 78, 88))
        for s in (1, -1): F.elip(s * .56, .80, .125, .125, (200, 202, 204), 0, .2, .8); F.elip(s * .56, .80, .105, .105, (238, 242, 244), 0, .05, .2); F.elip(s * .56, .80, .05, .05, (170, 178, 184), 0, .05, .4); F.elip(s * .58, 1.0, .05, .034, (226, 130, 30), 0, .15)
        F.pol([(-.9, .36), (.9, .36), (.9, .47), (-.9, .47)], (222, 222, 218), 0, .4); placa(F, 0, .41, 'JMN 1966'); F.suja(.6, 121, .5)
        R = Vista('tras', -.9, .9, .2, 2.02, S); R.pol([(-.9, 1.10), (.9, 1.10), (.9, 2.02), (-.9, 2.02)], CR, 0, .35); vidro(R, [(-.52, 1.24), (.52, 1.24), (.50, 1.68), (-.50, 1.68)], .04); R.fresta([(-.62, .80), (-.62, 1.78), (.62, 1.78), (.62, .80), (-.62, .80)]); R.fresta([(-.5, .76), (-.5, .50), (.5, .50), (.5, .76), (-.5, .76)])
        for s in (1, -1): R.pol([(s * .68, .66), (s * .78, .66), (s * .78, .94), (s * .68, .94)], (160, 20, 20), 0, .12, r=.02); R.pol([(s * .69, .86), (s * .77, .86), (s * .77, .94), (s * .69, .94)], (224, 126, 34), 0, .12)
        R.pol([(-.9, .36), (.9, .36), (.9, .47), (-.9, .47)], (222, 222, 218), 0, .4); placa(R, 0, .63, 'JMN 1966'); R.suja(.85, 131, .6); return L, T, F, R
    def extra(m): retrovisor(m, .85, 1.28, 1.52, 'preto'); caixa(m, -.80, .80, .36, .47, 2.10, 2.17, 'claro'); caixa(m, -.80, .80, .36, .47, -2.17, -2.10, 'claro')
    return 'kombi', e, pinta, extra
def onibus():
    k = 1.0; e = dict(z=(-4.4, 4.4), rodas=(-2.35, 2.75), arco=.52, yr=.46, bojo=.0, nariz=.14, traseira=.05, raio=.46, bit=1.04, w=curva([(-4.4, 1.18), (-4.0, 1.22), (4.0, 1.22), (4.4, 1.17)]), wt=curva([(-4.4, 1.08), (-4.0, 1.14), (4.0, 1.14), (4.4, 1.08)]), fundo=curva([(-4.4, .46), (-4, .36), (4, .34), (4.4, .40)]), cinta=curva([(-4.4, 1.34), (4.4, 1.34)]), topo=curva([(-4.4, 2.86), (-4.30, 3.0), (-4.0, 3.06), (3.9, 3.06), (4.24, 3.0), (4.4, 2.80)]), cortes=[-4.3, -4.0, 3.9, 4.24])
    CR, AZ = (240, 238, 230), (22, 98, 140)
    def pinta(S):
        L = Vista('lado', -4.45, 4.45, .3, 3.12, S); lado_comum(L, e); L.pol([(-4.45, 1.30), (4.45, 1.30), (4.45, 3.12), (-4.45, 3.12)], CR, 0, .4); L.pol([(-4.45, .98), (4.45, .98), (4.45, 1.30), (-4.45, 1.30)], CR, 0, .4); L.pol([(-4.45, 1.06), (4.45, 1.06), (4.45, 1.16), (-4.45, 1.16)], (236, 178, 40), 0, .4)
        L.pol([(-4.12, 1.52), (3.30, 1.52), (3.30, 2.52), (-4.12, 2.52)], (18, 19, 20), 0, .4, r=.05); z = -4.05
        while z < 3.1:
            b = min(z + .98, 3.24); L.grad([(z, 1.57), (b, 1.57), (b, 2.47), (z, 2.47)], (26, 34, 39), (74, 94, 105), .02); L.linha([(z, 2.12), (b, 2.12)], .022, (30, 31, 32), 0)
            if rng.random() < .7: c = z + .3 + rng.random() * .3; L.elip(c, 1.80, .11, .14, (58, 44, 38), 0, .2, 0, .02, .8); L.pol([(c - .2, 1.57), (c + .2, 1.57), (c + .15, 1.70), (c - .15, 1.70)], [(120, 50, 44), (60, 84, 110), (150, 140, 120)][int(rng.integers(3))], 0, .2, 0, .02, .7)
            z += 1.04
        for a in (3.42, .20): L.pol([(a, .46), (a + .86, .46), (a + .86, 2.55), (a, 2.55)], (20, 21, 22), 0, .5, r=.02); L.grad([(a + .05, .60), (a + .40, .60), (a + .40, 2.46), (a + .05, 2.46)], (26, 34, 39), (74, 94, 105)); L.grad([(a + .46, .60), (a + .81, .60), (a + .81, 2.46), (a + .46, 2.46)], (26, 34, 39), (74, 94, 105))
        for z in np.arange(-4.2, 4.2, 1.1): L.fresta([(z, .44), (z, .98)], .006)
        L.pol([(-4.2, .52), (-3.4, .52), (-3.4, .92), (-4.2, .92)], (40, 41, 42), 0, .8); L.suja(.95, 141, .55)
        T = Vista('topo', -4.45, 4.45, -1.26, 1.26, S * .5); T.pol([(-4.45, -1.26), (4.45, -1.26), (4.45, 1.26), (-4.45, 1.26)], (196, 194, 186), 0, .6); [T.linha([(z, -1.1), (z, 1.1)], .03, (170, 168, 160), 0, .01) for z in np.arange(-4, 4.2, .9)]; [T.pol([(z, -.35), (z + .7, -.35), (z + .7, .35), (z, .35)], (150, 150, 146), 0, .7, r=.03) for z in (-2.4, 1.6)]; T.suja(9, 151, .12)
        F = Vista('frente', -1.26, 1.26, .3, 3.12, S); F.pol([(-1.26, .98), (1.26, .98), (1.26, 3.12), (-1.26, 3.12)], CR, 0, .4); F.pol([(-1.08, 1.36), (1.08, 1.36), (1.04, 2.50), (-1.04, 2.50)], (14, 15, 16), 0, .4, r=.05); F.grad([(-1.05, 1.40), (1.05, 1.40), (1.02, 2.46), (-1.02, 2.46)], (28, 37, 43), (84, 106, 118), .02); F.pol([(-.92, 2.58), (.92, 2.58), (.90, 2.86), (-.90, 2.86)], (12, 12, 12), 0, .3, r=.02); texto(F, 'AREMBEPE', 0, 2.72, .20, (255, 176, 40)); F.linha([(-.2, 1.40), (-.75, 2.1)], .02, (10, 10, 10), 0); F.linha([(.2, 1.40), (.75, 2.1)], .02, (10, 10, 10), 0); F.pol([(-.5, .78), (.5, .78), (.5, .94), (-.5, .94)], (20, 21, 22), 0, .6)
        for s in (1, -1): farol(F, s * .86, .82, .16, .10)
        F.pol([(-1.26, .3), (1.26, .3), (1.26, .62), (-1.26, .62)], (58, 59, 60), 0, .7); placa(F, 0, .50, 'NZY 5E08'); F.suja(.8, 161, .4)
        R = Vista('tras', -1.26, 1.26, .3, 3.12, S); R.pol([(-1.26, .98), (1.26, .98), (1.26, 3.12), (-1.26, 3.12)], CR, 0, .4); vidro(R, [(-.90, 1.72), (.90, 1.72), (.86, 2.50), (-.86, 2.50)], .04); R.pol([(-.9, .70), (.9, .70), (.9, 1.30), (-.9, 1.30)], (34, 35, 36), 0, .8); [R.linha([(-.86, y), (.86, y)], .02, (74, 75, 76), 0) for y in np.arange(.76, 1.28, .07)]
        for s in (1, -1): [R.elip(s * 1.05, y, .07, .07, c, 0, .12) for y, c in ((1.20, (160, 20, 20)), (1.02, (224, 126, 34)), (.84, (160, 20, 20)))]
        placa(R, 0, .55, 'NZY 5E08'); R.suja(1.1, 171, .6); return L, T, F, R
    def extra(m):
        for s in (1, -1): caixa(m, *sorted((s * 1.18, s * 1.42)), 1.9, 2.3, 4.38, 4.46, 'preto')
        caixa(m, -.45, .45, 3.05, 3.2, -1.9, -.9, 'claro'); caixa(m, -.45, .45, 3.05, 3.2, 1.0, 2.0, 'claro')
    return 'onibus', e, pinta, extra

# ---------------------------------------------------------------- monta tudo num atlas só
ESC = 176; MODELOS = [hatch(), seda(), picape(), kombi(), onibus()]; V = []; todas = []
for nome, e, pinta, extra in MODELOS: vs = pinta(ESC if nome != 'onibus' else 92); V.append(vs); todas += list(vs)
W = 2048; todas.append(None); prat, x, y, alt = [], 0, 0, 0; lst = sorted([v for v in todas if v], key=lambda v: -v.h)
for v in lst:  # prateleiras
    for p in prat:
        if p[0] + v.w + 6 <= W and v.h <= p[2]: v.x, v.y = p[0], p[1]; p[0] += v.w + 6; break
    else: v.x, v.y = 0, y; prat.append([v.w + 6, y, v.h]); y += v.h + 6
y0 = y; H = int(math.ceil((y + 170) / 64) * 64); C = Image.new('RGB', (W, H), (90, 90, 90)); M = Image.new('RGB', (W, H), (0, 200, 0))
for v in lst: c, t, r, me = v.fim(); C.paste(c, (v.x, v.y)); M.paste(Image.merge('RGB', (t, r, me)), (v.x, v.y))
cel = {}; X = 0
for n, cor, tin, rug, met in (('preto', (16, 16, 17), 0, 230, 0), ('baixo', (14, 14, 15), 0, 240, 0), ('lata', (236, 236, 236), 255, 74, 40), ('claro', (222, 220, 212), 0, 110, 0), ('pneu', (24, 24, 25), 0, 225, 0)): C.paste(Image.new('RGB', (24, 24), cor), (X, y0)); M.paste(Image.new('RGB', (24, 24), (tin, rug, met)), (X, y0)); cel[n] = (X + 12, y0 + 12); X += 28
# roda: pneu com frisos na lateral e calota ou liga leve
def disco(liga, xc):
    N = 150 * SS; im = Image.new('RGB', (N, N), (22, 22, 23)); r = Image.new('L', (N, N), 220); me = Image.new('L', (N, N), 0); d, dr, dm = ImageDraw.Draw(im), ImageDraw.Draw(r), ImageDraw.Draw(me); c = N / 2; el = lambda q, R, k: q.ellipse([c - R, c - R, c + R, c + R], fill=k); [d.ellipse([c - R, c - R, c + R, c + R], outline=(40, 40, 42), width=SS) for R in (N * .47, N * .43, N * .38)]; R = N * .335; el(d, R * 1.04, (12, 12, 13))
    if liga:
        el(d, R, (186, 190, 194)); el(dr, R, 70); el(dm, R, 200); el(d, R * .90, (26, 27, 28)); el(dr, R * .9, 200); el(dm, R * .9, 0)
        for k in range(5): a = k / 5 * 2 * math.pi - .3; [q.polygon([(c + math.cos(a + o) * R * l, c + math.sin(a + o) * R * l) for o, l in ((-.55, .16), (-.20, .94), (.20, .94), (.55, .16))], fill=f) for q, f in ((d, (196, 200, 204)), (dr, 64), (dm, 200))]
        el(d, R * .24, (170, 174, 178)); el(d, R * .13, (60, 62, 64)); el(dr, R * .24, 80); el(dm, R * .24, 180)
    else:
        el(d, R, (158, 162, 165)); el(dr, R, 96); el(dm, R, 110); el(d, R * .92, (182, 186, 189)); [d.polygon([(c + math.cos(k / 9 * 6.283 + o) * R * l, c + math.sin(k / 9 * 6.283 + o) * R * l) for o, l in ((-.10, .52), (-.16, .84), (.16, .84), (.10, .52))], fill=(24, 25, 26)) for k in range(9)]; el(d, R * .36, (168, 172, 175)); el(d, R * .14, (120, 124, 127))
    for q, z, m in ((im, 'c', C), (Image.merge('RGB', (Image.new('L', (N, N), 0), r, me)), 'm', M)): m.paste(q.resize((150, 150), Image.LANCZOS), (xc, y0))
    return (xc + 75, y0 + 75)
rodas = [disco(False, X + 10), disco(True, X + 170)]
def roda(ct, n):
    m = []; R = 1.0; w = .34
    P = [(.0, w * .30), (.62, w * .36), (.70, w * .5), (.93, w * .5), (1.0, w * .36), (1.0, -w * .36), (.93, -w * .5), (.0, -w * .5)]; out, idx = [], []
    for j in range(len(P)):
        for i in range(n + 1): a = i / n * 2 * math.pi; r, x = P[j]; a0, a1 = P[max(0, j - 1)], P[min(len(P) - 1, j + 1)]; t = np.array([a1[0] - a0[0], a1[1] - a0[1]]); nr, nx = -t[1], t[0]; nn = math.hypot(nr, nx) or 1; nr, nx = -(-nr) / nn, (nx) / nn; s = -1 if False else 1; N = np.array([(nx) * -1, nr * math.sin(a), nr * math.cos(a)]); uv = (ct[0] + r * 72 * math.cos(a), ct[1] - r * 72 * math.sin(a)) if j < 4 else cel['pneu']; out.append((np.array([x, r * math.sin(a), r * math.cos(a)]), N, uv))
    for j in range(len(P) - 1):
        for i in range(n): a = j * (n + 1) + i; b = a + n + 1; idx += [a, a + 1, b, a + 1, b + 1, b]
    # orientação: a normal da face tem que concordar com a de fora
    V3 = np.array([o[0] for o in out]); I = np.array(idx).reshape(-1, 3)
    for t in I:
        c = V3[t].mean(0); f = np.cross(V3[t[1]] - V3[t[0]], V3[t[2]] - V3[t[0]]); fora = np.array([c[0] * 3, c[1], c[2]])
        if f @ fora < 0: t[1], t[2] = t[2], t[1]
    Ns = np.zeros_like(V3)
    for t in I: f = np.cross(V3[t[1]] - V3[t[0]], V3[t[2]] - V3[t[0]]); Ns[t] += f
    Ns /= np.linalg.norm(Ns, axis=1, keepdims=True) + 1e-9; return [(o[0], Ns[k], o[2]) for k, o in enumerate(out)], I.flatten().tolist()
pec = {}; J = {'larg': W, 'alt': H, 'pecas': {}}; B = bytearray()
def guarda(nome, out, idx, **k):
    p = np.array([o[0] for o in out]); n = np.array([o[1] for o in out]); uv = np.array([o[2] for o in out]) / [W, H]; o0 = len(B); B.extend((p * 4000).round().astype('<i2').tobytes()); B.extend(b'\0' * (-len(B) % 4)); o1 = len(B); B.extend((n * 127).round().astype('i1').tobytes()); B.extend(b'\0' * (-len(B) % 4)); o2 = len(B); B.extend((uv * 65535).round().astype('<u2').tobytes()); o3 = len(B); B.extend(np.array(idx, '<u2').tobytes()); B.extend(b'\0' * (-len(B) % 4)); J['pecas'][nome] = dict(v=len(p), i=len(idx), o=[o0, o1, o2, o3], **k); print(nome, len(p), 'pontos', len(idx) // 3, 'triângulos')
for (nome, e, pinta, extra), vs in zip(MODELOS, V):
    vi = dict(zip(('lado', 'topo', 'frente', 'tras'), vs)); cl = dict(cel)
    for nivel, passo, na in (('', .16 if nome != 'onibus' else .8, 9), ('_l', .5 if nome != 'onibus' else 1.6, 5)):
        e['na'] = na; m = corpo(e, passo); (extra(m) if not nivel else None)
        for i, z in enumerate(m.z):
            if z == 'claro': m.z[i] = 'preto_claro'
        cl['preto_claro'] = cel['claro']; old = fecha.__globals__
        out, idx = fecha(m, vi, cl) if not any(z == 'preto_claro' for z in m.z) else fecha(type('M', (), dict(v=m.v, f=m.f, z=[('claro' if z == 'preto_claro' else z) for z in m.z]))(), vi, cl)
        guarda(nome + nivel, out, idx, rodas=list(e['rodas']), raio=e['raio'], bit=e['bit'], comp=e['z'][1] - e['z'][0], larg=float(e['w'](0)) * 2)
    out, idx = fecha(corpo_longe(e), vi, cl, math.cos(math.radians(50))); guarda(nome + '_d', out, idx, rodas=list(e['rodas']), raio=e['raio'], bit=e['bit'], comp=e['z'][1] - e['z'][0], larg=float(e['w'](0)) * 2)
for k, c in enumerate(rodas): o, i = roda(c, 18); guarda('roda%d' % k, o, i)
J['dados'] = base64.b64encode(bytes(B)).decode(); json.dump(J, open(os.path.join(saida, 'carros.json'), 'w'), separators=(',', ':')); C.save(os.path.join(saida, 'tx_carros.webp'), quality=88, method=6); M.resize((W // 2, H // 2), Image.LANCZOS).save(os.path.join(saida, 'tx_carros_m.webp'), quality=80, method=6); C.resize((W // 2, H // 2), Image.LANCZOS).save(os.path.join(saida, 'tx_carros_1k.webp'), quality=82, method=6); M.resize((W // 4, H // 4), Image.LANCZOS).save(os.path.join(saida, 'tx_carros_m_1k.webp'), quality=84, method=6); print(W, H, [os.path.getsize(os.path.join(saida, f)) // 1024 for f in ('carros.json', 'tx_carros.webp', 'tx_carros_m.webp')], 'KB')
