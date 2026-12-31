# Desenha as árvores do jogo folha por folha (nada baixado): galhos que se dividem, dezenas de milhares de folhas e a luz que atravessa a copa.
# Saída: tx_flora.webp (cor à esquerda, recorte à direita). Uso: python3 flora.py <pasta de saída>
import numpy as np, sys, math
from numba import njit
from PIL import Image, ImageFilter
SS = 2; TAM = 512; N = TAM * SS
rnd = np.random.default_rng(7)

@njit(cache=True, fastmath=True)
def folhas(img, zb, C, U, V, col, forma):
    n = img.shape[0]
    for i in range(C.shape[0]):
        cx, cy, cz = C[i]; ux, uy, uz = U[i]; vx, vy, vz = V[i]; d = ux * vy - uy * vx
        rx = abs(ux) + abs(vx) + 1; ry = abs(uy) + abs(vy) + 1
        x0 = max(0, int(cx - rx)); x1 = min(n - 1, int(cx + rx) + 1); y0 = max(0, int(cy - ry)); y1 = min(n - 1, int(cy + ry) + 1)
        if abs(d) < .35: continue
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px = x + .5 - cx; py = y + .5 - cy; a = (px * vy - py * vx) / d; b = (py * ux - px * uy) / d
                if a < -1 or a > 1: continue
                lar = (1 - a * a) if forma == 0 else (1 - abs(a) ** 3) * (.55 + .45 * (a + 1) * .5) if forma == 1 else 1 - max(0., a) ** 2
                if abs(b) > lar: continue
                z = cz + a * uz + b * vz
                if z > zb[y, x]:
                    zb[y, x] = z; s = 1. - .22 * max(0., 1 - abs(b) * 7) * 0 + .10 * (b if b > 0 else b * .6) + .06 * a
                    if abs(b) < .10: s *= 1.16
                    img[y, x, 0] = col[i, 0] * s; img[y, x, 1] = col[i, 1] * s; img[y, x, 2] = col[i, 2] * s

@njit(cache=True, fastmath=True)
def tronco(img, zb, P, R, col, sem):
    n = img.shape[0]
    for i in range(P.shape[0]):
        cx, cy, cz = P[i]; r = R[i]; k = int(r) + 1
        for y in range(max(0, int(cy) - k), min(n - 1, int(cy) + k) + 1):
            for x in range(max(0, int(cx) - k), min(n - 1, int(cx) + k) + 1):
                dx = (x + .5 - cx) / r; dy = (y + .5 - cy) / r; q = dx * dx + dy * dy
                if q > 1: continue
                nz = math.sqrt(1 - q); z = cz + nz * r
                if z > zb[y, x]:
                    zb[y, x] = z; f = .5 + .5 * math.sin(x * .9 + math.sin(y * .11 + sem) * 3.) * math.sin(y * .23 + x * .3); s = (.45 + .55 * (nz * .6 + .4 * (.5 - dx * .5))) * (.72 + .42 * f)
                    img[y, x, 0] = col[i, 0] * s; img[y, x, 1] = col[i, 1] * s; img[y, x, 2] = col[i, 2] * s

@njit(cache=True, fastmath=True)
def luz(C, G, lo, cel, D):
    out = np.zeros(C.shape[0], np.float32); g = G.shape[0]
    for i in range(C.shape[0]):
        s = 0.
        for k in range(D.shape[0]):
            t = 0.; x, y, z = (C[i] - lo) / cel
            for _ in range(26):
                x += D[k, 0]; y += D[k, 1]; z += D[k, 2]
                a = int(x); b = int(y); c = int(z)
                if a < 0 or b < 0 or c < 0 or a >= g or b >= g or c >= g: break
                t += G[a, b, c]
            s += math.exp(-t)
        out[i] = s / D.shape[0]
    return out

def cor(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2
def uni(v): return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))

def galhos(base, dire, comp, raio, niv, abre=.75, sobe=.18, div=(2, 4), enc=.74, prim=5, lider=.8):
    """devolve pontos do lenho e as pontas onde nasce folha (y para cima)"""
    pts, rs, pontas = [], [], []
    def vai(p, d, c, r, n):
        m = max(12, int(c * 420)); q = p.copy(); w = rnd.normal(0, .035, 3) * 90 / 420
        for i in range(m):
            f = i / m; q = q + d * c / m; d = uni(d + w * .12 + np.array([0, sobe * .005, 0]) + rnd.normal(0, .006, 3)); pts.append(q.copy()); rs.append(r * (1 - .38 * f))
            if n <= 1 and i > m * .35 and rnd.random() < .05: pontas.append((q.copy(), d.copy()))
        if n == 0: pontas.append((q.copy(), d.copy())); return
        k = rnd.integers(div[0], div[1] + 1) if n < niv else prim; g = rnd.random() * 6.28
        if n >= niv - 1 and lider: vai(q, uni(d + rnd.normal(0, .10, 3)), c * lider * (.75 if n == niv else .6), r * .66, n - 1)
        for j in range(k):
            a = g + j * 6.28 / k + rnd.normal(0, .35); lado = uni(np.cross(d, [math.cos(a), .13, math.sin(a)])); e = uni(d + lado * abre * rnd.uniform(.65, 1.25) + np.array([0, sobe, 0])); vai(q, e, c * enc * rnd.uniform(.8, 1.15), r * .62, n - 1)
    vai(np.array(base, float), uni(np.array(dire, float)), comp, raio, niv); return np.array(pts), np.array(rs), pontas

def cachos(pontas, por, esp, tam, prop, achata=.7, cai=.15):
    C, U, V = [], [], []
    for p, d in pontas:
        n = int(por * rnd.uniform(.6, 1.3)); o = rnd.normal(0, 1, (n, 3)); o = uni(o) * (rnd.random((n, 1)) ** .5) * esp * rnd.uniform(.75, 1.25); o[:, 1] *= achata; c = p + d * esp * .3 + o
        u = uni(o + rnd.normal(0, .5, (n, 3)) * esp + np.array([0, -cai * esp, 0])); w = uni(np.cross(u, rnd.normal(0, 1, (n, 3)) + np.array([0, .4, .7]))); t = tam * rnd.uniform(.65, 1.25, (n, 1)); C.append(c); U.append(u * t); V.append(w * t * prop)
    return np.concatenate(C), np.concatenate(U), np.concatenate(V)

def pinta(lenho, folha, tons, casca, mira=(0, .5), esc=.92, forma=0, absorve=1.0, seca=None):
    """tudo em unidades de altura da árvore; mira = centro do quadro"""
    img = np.zeros((N, N, 3), np.float32); zb = np.full((N, N), -1e9, np.float32); k = N * esc
    def tela(P): return np.stack([N / 2 + (P[:, 0] - mira[0]) * k, N / 2 - (P[:, 1] - mira[1]) * k, P[:, 2] * k], 1).astype(np.float32)
    def vet(P): return np.stack([P[:, 0] * k, -P[:, 1] * k, P[:, 2] * k], 1).astype(np.float32)
    if folha is not None:
        C, U, V = folha; lo = C.min(0) - .02; cel = float((C.max(0) - lo).max() / 40 + 1e-6); G = np.zeros((41, 41, 41), np.float32); ix = np.minimum(((C - lo) / cel).astype(int), 40); area = np.linalg.norm(U, axis=1) * np.linalg.norm(V, axis=1) * 2.6 / cel ** 2; np.add.at(G, (ix[:, 0], ix[:, 1], ix[:, 2]), area * .5 * absorve)
        D = uni(np.array([[0, 1, 0], [.6, .8, 0], [-.6, .8, 0], [0, .8, .6], [0, .8, -.6], [.35, .55, .75], [-.45, .5, .7], [.9, .3, .3], [-.9, .3, .3], [0, .15, 1]], float)).astype(np.float32); L = luz(C.astype(np.float32), G, lo.astype(np.float32), cel, D)
        t = np.array([cor(c) for c in tons]); e = rnd.random(len(C)); cc = t[(e * len(t)).astype(int)] * rnd.uniform(.78, 1.25, (len(C), 1)); nn = np.cross(U, V); nn = nn / np.maximum(1e-9, np.linalg.norm(nn, axis=1, keepdims=True)); f = np.abs(nn[:, 1]) * .45 + np.abs(nn[:, 2]) * .25 + .45
        if seca is not None: m = rnd.random(len(C)) < seca[1]; cc[m] = np.array([cor(c) for c in seca[0]])[rnd.integers(0, len(seca[0]), m.sum())]
        s = (.045 + 1.45 * np.clip(L, 0, 1) ** 1.25) * f; cc = cc * s[:, None]; cc[:, 0] *= 1 + .25 * np.clip(L, 0, 1); 
    if lenho is not None:
        P, R = lenho; b = cor(casca)[None] * np.ones((len(P), 1)); tronco(img, zb, tela(P), np.maximum(.8, R * k).astype(np.float32), b.astype(np.float32), 1.7)
    if folha is not None: folhas(img, zb, tela(C), vet(U), vet(V), cc.astype(np.float32), forma)
    a = (zb > -1e8).astype(np.float32); return img, a

def fecha(img, a):
    """reduz com média e espalha a cor para fora do recorte (sem borda escura)"""
    s = lambda x: x.reshape(TAM, SS, TAM, SS, -1).mean((1, 3)); A = s(a[..., None]); c = s(img * a[..., None]) / np.maximum(A, 1e-4); m = (A[..., 0] > .02); c[~m] = 0; w = m.astype(np.float32)
    for r in (1, 2, 4, 8, 16, 32, 64):
        def bl(x): 
            q = x.copy()
            for ax in (0, 1):
                y = np.cumsum(np.pad(q, [(r + 1, r) if i == ax else (0, 0) for i in range(q.ndim)], mode='edge'), axis=ax); n = q.shape[ax]; q = (np.take(y, range(2 * r + 1, 2 * r + 1 + n), axis=ax) - np.take(y, range(0, n), axis=ax)) / (2 * r + 1)
            return q
        bc = bl(c * w[..., None]); bw = bl(w); k = (w <= 0) & (bw > 1e-3); c[k] = bc[k] / bw[k][:, None]; w[k] = 1
    return np.clip(c, 0, 1) ** (1 / 2.2), A[..., 0]

def palma(base, topo, n=17, comp=.34, curva=1.0, dens=84, larg=.0030, foli=.075):
    """coqueiro: folhas em arco, cada uma com folíolos caindo dos dois lados"""
    C, U, V = [], [], []; raq, rr = [], []
    for i in range(n):
        a = i * 2.39996 + rnd.normal(0, .15); el = 1.30 - 1.45 * (i / n) + rnd.normal(0, .08); L = comp * rnd.uniform(.86, 1.1); d = np.array([math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el)]); p = np.array(topo, float); lado = uni(np.cross(d, [0, 1, 0])); 
        for j in range(dens):
            f = j / dens; d = uni(d + np.array([0, -1, 0]) * .026 * curva * (1.25 - .5 * f)); p = p + d * L / dens; raq.append(p.copy()); rr.append(.0036 * (1 - .8 * f))
            if f < .10: continue
            ll = foli * max(.05, math.sin(min(1, (f - .06) * .98) * math.pi)) ** .6 * rnd.uniform(.85, 1.1); cima = uni(np.cross(lado, d))
            for e in (-1, 1): u = uni(lado * e * .92 + d * .55 + np.array([0, -1, 0]) * (.42 + .3 * rnd.random()) + cima * .10); C.append(p + u * ll * .5); U.append(u * ll * .5); V.append(uni(np.cross(u, cima + rnd.normal(0, .25, 3))) * larg)
    return (np.array(raq), np.array(rr)), (np.array(C), np.array(U), np.array(V))

def fuste(base, topo, r0, r1, barriga=0, n=520):
    t = np.linspace(0, 1, n)[:, None]; b, c = np.array(base, float), np.array(topo, float); m = (b + c) / 2 + np.array([barriga, 0, 0]); P = (1 - t) ** 2 * b + 2 * t * (1 - t) * m + t ** 2 * c; return P, (r0 + (r1 - r0) * t[:, 0]) * (1 + .10 * np.sin(t[:, 0] * 180))

def arvore(tipo):
    global rnd; rnd = np.random.default_rng(100 + tipo)
    if tipo == 0: # mangueira: copa redonda e fechada, quase até embaixo
        P, R, q = galhos([0, 0, 0], [0, 1, 0], .17, .024, 4, 1.05, .10, (3, 4), .70, 6, 1.0); return P, R, cachos(q, 150, .052, .0085, .32, .8, .3), ['#3a6a24', '#48782a', '#2f5c1e', '#5b8a32', '#6c9a3c'], '#5a4a3a'
    if tipo == 1: # copa larga e aberta, folha miúda
        P, R, q = galhos([0, 0, 0], [.02, 1, 0], .26, .017, 4, 1.25, .10, (3, 4), .68, 6, .7); return P, R, cachos(q, 190, .055, .0058, .45, .55), ['#567f2e', '#6a9637', '#48722a', '#80a845'], '#6a5a48'
    if tipo == 2: # árvore alta da mata, copa em andares
        P, R, q = galhos([0, 0, 0], [0, 1, 0], .30, .017, 4, .95, .20, (3, 4), .62, 5, 1.0); return P, R, cachos(q, 170, .046, .0072, .36, .8, .3), ['#33602a', '#41712e', '#548338', '#2b541f'], '#857866'
    if tipo == 3: # amendoeira da praia: camadas deitadas, folha grande, algumas vermelhas
        P, R, q = galhos([0, 0, 0], [0, 1, 0], .24, .019, 4, 1.45, .05, (3, 4), .66, 6, 1.1); return P, R, cachos(q, 72, .052, .0140, .52, .38), ['#5a8a2c', '#6b9a32', '#487a26', '#88ad40'], '#5e5246'
base = lambda P, R, F: (P, R, F)

def quadro(P, R, F, tons, casca, **k):
    lo = np.minimum(P.min(0), F[0].min(0)); hi = np.maximum(P.max(0), F[0].max(0)); w = max(abs(lo[0]), abs(hi[0])) * 2; h = hi[1]; e = .955 / max(w, h); return pinta((P * e, R * e), tuple(x * e for x in F), tons, casca, (0, .5), .98, **k)

def feitas():
    out = []
    for i in range(4):
        P, R, F, tons, casca = arvore(i); out.append(quadro(P, R, F, tons, casca, seca=(['#a8431c', '#c26a22', '#8a2f18'], .055) if i == 3 else None)); print('árvore', i, len(F[0]), 'folhas', flush=True)
    global rnd; rnd = np.random.default_rng(300)
    # coqueiro inclinado e palmeira da praça
    topo = [.10, .66, 0]; (Q, r), F = palma(None, topo, 19, .36); P, R = fuste([-.10, 0, 0], topo, .0135, .0085, -.05); B = [(np.array(topo) + rnd.normal(0, .014, 3) + np.array([0, -.022, .01])) for _ in range(9)]; P = np.concatenate([P, Q, B]); R = np.concatenate([R, r, np.full(9, .0135)]); out.append(pinta((P, R), F, ['#4f7a26', '#5f8c2b', '#3d661e', '#7a9a35'], '#8a7c6a', (0, .5), .97, seca=(['#a08a3c', '#8a6a30'], .06), absorve=.35)); print('coqueiro')
    topo = [0, .70, 0]; (Q, r), F = palma(None, topo, 25, .30, 1.10, 84, .0032, .085); P, R = fuste([0, 0, 0], topo, .0185, .0110); P = np.concatenate([P, Q]); R = np.concatenate([R, r]); out.append(pinta((P, R), F, ['#416f20', '#548427', '#356019', '#6c9533'], '#9a9284', (0, .5), .97, absorve=.35)); print('palmeira')
    # galho cheio de folha: é dele que se montam as árvores de perto
    q = []
    for _ in range(46): d = uni(rnd.normal(0, 1, 3) * np.array([1, .9, .55])); q.append((d * rnd.uniform(.10, .40) ** .8 * np.array([1, .92, .6]), d))
    F = cachos(q, 74, .085, .0205, .38, .8, .35); L1 = np.array([p * t for p, d in q[::2] for t in np.linspace(.05, 1, 130)]); r1 = np.array([.0062 * (1 - .8 * t) for _ in q[::2] for t in np.linspace(.05, 1, 130)]); c = (F[0].min(0) + F[0].max(0)) / 2; e = .97 / (F[0].max(0) - F[0].min(0))[:2].max(); out.append(pinta(((L1 - c) * e, r1 * e), ((F[0] - c) * e, F[1] * e, F[2] * e), ['#457526', '#57862e', '#386420', '#6b9838', '#7da544'], '#5a4a3a', (0, 0), 1., absorve=.9)); print('galho')
    # folha de coqueiro sozinha, deitada de comprido
    C, U, V, raq, rr = [], [], [], [], []
    for j in range(190):
        f = j / 190; p = np.array([-.475 + .95 * f, .10 * math.sin(f * 2.6) - .02, 0]); raq.append(p); rr.append(.0075 * (1 - .85 * f)); ll = .25 * max(.03, math.sin(min(1, f * .96 + .05) * math.pi)) ** .6
        if f < .07: continue
        for e in (-1, 1): u = uni(np.array([.62 + rnd.normal(0, .06), e * .86, rnd.normal(0, .12)])); C.append(p + u * ll * .5); U.append(u * ll * .5); V.append(uni(np.cross(u, [0, rnd.normal(0, .35), 1.])) * .0058)
    out.append(pinta((np.array(raq), np.array(rr)), (np.array(C), np.array(U), np.array(V)), ['#4f7a26', '#5f8c2b', '#446f22', '#7a9a35'], '#a59a58', (0, 0), 1., absorve=.1)); print('folha de coqueiro')
    return out

if __name__ == '__main__':
    sai = sys.argv[1]; Q = [fecha(*q) for q in feitas()]; W = TAM * 4; at = np.zeros((TAM * 2, W * 2, 3), np.float32)
    for i, (c, a) in enumerate(Q): y, x = (i // 4) * TAM, (i % 4) * TAM; at[y:y + TAM, x:x + TAM] = c; at[y:y + TAM, W + x:W + x + TAM] = a[..., None]
    im = Image.fromarray((at * 255 + .5).clip(0, 255).astype(np.uint8)); im.save(sai + '/tx_flora.webp', quality=86, method=6); im.resize((W, TAM), Image.LANCZOS).save(sai + '/tx_flora_m.webp', quality=84, method=6)
    prova = Image.new('RGB', (W, TAM * 2), (150, 180, 205)); 
    for i, (c, a) in enumerate(Q): prova.paste(Image.fromarray((c * 255).astype(np.uint8)), ((i % 4) * TAM, (i // 4) * TAM), Image.fromarray((a * 255).astype(np.uint8)))
    prova.save('/tmp/flora_prova.png')
