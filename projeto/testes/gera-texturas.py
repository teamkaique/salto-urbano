"""Faz as texturas de material do jogo (tx_*.webp), todas sem emenda.
Cada material tem cor (tx_nome.webp) e relevo em cinza (tx_nome_h.webp); o jogo tira do relevo a direção da luz, o brilho e a sombra dos vãos.
Fotos: asphalt_02 (Poly Haven, CC0), tijolo e madeira (exemplos do three.js, MIT). O resto é gerado aqui.
uso: python3 gera-texturas.py <pasta das fotos> <pasta do jogo>"""
import sys, numpy as np, cv2
from PIL import Image
F, OUT = sys.argv[1], sys.argv[2]; so = sys.argv[3].split(',') if len(sys.argv) > 3 else None; N = 1024; R = np.random.default_rng(7)
def esp(exp, lo=1, hi=400, sx=1., sy=1., n=N):  # ruído por espectro: repete sem emenda
    fy, fx = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.rfftfreq(n) * n, indexing='ij'); f = np.hypot(fx * sy, fy * sx); a = np.where((f >= lo) & (f <= hi), np.maximum(f, 1e-6) ** -exp, 0)
    x = np.fft.irfft2(a * np.exp(2j * np.pi * R.random(a.shape)), (n, n)); return ((x - x.mean()) / (x.std() + 1e-9)).astype(np.float32)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); nrm = lambda x: (x - x.min()) / (x.max() - x.min() + 1e-9); mix = lambda a, b, t: a + (b - a) * (t if np.ndim(t) == 0 or np.ndim(a) == 2 and np.ndim(b) != 3 else t[..., None])
bl = lambda x, s: cv2.GaussianBlur(np.tile(x, (3, 3) + (1,) * (x.ndim - 2)).astype(np.float32), (0, 0), s)[N:2 * N, N:2 * N]
cor = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
def worley(k, n=N, seed=1):  # distância às duas sementes mais próximas, com volta nas bordas
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); p = r.random((k, 2)) * n; q = np.concatenate([p + [i * n, j * n] for i in (-1, 0, 1) for j in (-1, 0, 1)]); d, ix = cKDTree(q).query(np.stack([yy[:n, :n].ravel(), xx[:n, :n].ravel()], 1), k=2); return d[:, 0].reshape(n, n).astype(np.float32), d[:, 1].reshape(n, n).astype(np.float32), (ix[:, 0] % k).reshape(n, n)
def trincas(n, passos, larg, seed=3, gal=.10):  # trincas que andam e se ramificam, com volta nas bordas
    r = np.random.default_rng(seed); im = np.zeros((N, N), np.float32)
    def anda(x, y, a, k, w):
        for i in range(k):
            a += r.normal(0, .28); s = r.uniform(5, 13); X, Y = x + np.cos(a) * s, y + np.sin(a) * s; e = w * (1 - i / k * .75)
            for ox in (-N, 0, N):
                for oy in (-N, 0, N): cv2.line(im, (int((x + ox) * 8), int((y + oy) * 8)), (int((X + ox) * 8), int((Y + oy) * 8)), 1., max(1, int(round(e))), cv2.LINE_AA, 3)
            x, y = X, Y
            if r.random() < gal and k - i > 6: anda(x, y, a + r.choice([-1, 1]) * r.uniform(.5, 1.2), (k - i) // 2, w * .6)
    for _ in range(n): anda(r.random() * N, r.random() * N, r.random() * 6.28, passos, larg)
    return np.clip(im, 0, 1)
def salva(nome, c, h, q=72, qh=66, amp=None):
    if so and nome not in so: return
    c = np.clip(c, 0, 1); h = h - bl(h, 90) * .0; lo, hi = np.percentile(h, [.2, 99.8]) if amp is None else amp; h = np.clip((h - lo) / (hi - lo), 0, 1)
    Image.fromarray((c * 255 + .5).astype(np.uint8)).save(f'{OUT}/tx_{nome}.webp', quality=q, method=6); Image.fromarray((h * 255 + .5).astype(np.uint8)).save(f'{OUT}/tx_{nome}_h.webp', quality=qh, method=6)
def foto(f, w=N, h=N): return np.asarray(Image.open(f'{F}/{f}').convert('RGB').resize((w, h), Image.LANCZOS), np.float32) / 255
lum = lambda c: c @ np.array([.2126, .7152, .0722], np.float32)
plano = lambda c, s=120: c * (c.mean((0, 1)) / np.maximum(bl(c, s), .02)) ** .7   # tira a sombra larga da foto, para não aparecer a repetição

# ---------- asfalto: foto com trincas de verdade; o relevo vem dos grãos claros e das trincas escuras
c = plano(foto('asphalt_02_diff_1k.jpg')); l = lum(c); fino = l - bl(l, 3); g = nrm(np.clip(fino, -.12, .14)); tr = sm(.02, .16, bl(l, 25) - bl(l, 1.2)); h = .55 * g + .10 * nrm(esp(1.4, 2, 60)) - 1.1 * tr
o = nrm(esp(1.8, 1, 9)); c = c * (1.12 + .22 * (o - .5))[..., None]; salva('asfalto', c * 1.18, h, 62, 52)
# ---------- tijolo: foto; relevo da própria foto, tijolo menos laranja e com fuligem escorrida
c = foto('brick_diffuse.jpg'); b = lum(foto('brick_bump.jpg')); l = lum(c)[..., None]; c = mix(l, c, .74); c = c * np.array([.86, .84, .86]); suj = nrm(esp(1.5, 1, 30, sx=1., sy=.22)); c = c * (1 - .30 * sm(.45, .85, suj))[..., None] * (1 + .10 * esp(1.2, 1, 12)[..., None] * .4); salva('tijolo', c, b * .9 + .10 * nrm(esp(.4, 60, 400)), 70)
# ---------- madeira de obra: foto, acinzentada pelo sol
c = np.asarray(Image.open(f'{F}/hardwood2_diffuse.jpg').convert('RGB').crop((0, 0, 1024, 1024)), np.float32) / 255; b = np.asarray(Image.open(f'{F}/hardwood2_bump.jpg').convert('L').resize((2048, 1024)).crop((0, 0, 1024, 1024)), np.float32) / 255; l = lum(c)
c = mix(l[..., None] * np.array([1.0, .93, .84]), c, .42) * .74; gr = l - bl(l, 5); suj = nrm(esp(1.6, 1, 40)); c = c * (1 - .34 * sm(.5, .9, suj))[..., None]; salva('madeira', c, b * .7 + gr * 1.6, 70)
# ---------- concreto aparente: emendas da forma, bolhas de ar, escorridos e pequenas trincas
def concreto(seed, escuro, velho):
    global R; R = np.random.default_rng(seed); g1, g2, g3 = esp(1.7, 1, 24), esp(1.1, 8, 120), esp(.35, 90, 420); h = .5 + .035 * g1 + .030 * g2 + .020 * g3
    bol = np.zeros((N, N), np.float32); r = np.random.default_rng(seed + 1)
    for _ in range(520 if not velho else 900):
        x, y, a = r.random() * N, r.random() * N, .7 + r.exponential(1.25)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): cv2.circle(bol, (int((x + ox) * 8), int((y + oy) * 8)), int(min(a, 7) * 8), float(r.uniform(.55, 1)), -1, cv2.LINE_AA, 3)
    bol = bl(bol, .7); h -= .34 * bol; tb = np.zeros((N, N), np.float32)
    for y0 in range(0, N, 128):  # tábuas da forma
        e = np.minimum(abs(yy - y0), N - abs(yy - y0)); tb += np.exp(-(e / 1.8) ** 2) * (.5 + .5 * nrm(esp(1, 1, 30))); h += .018 * r.normal() * ((yy >= y0) & (yy < y0 + 128))
    h += .10 * tb * (.5 if velho else 1); t = trincas(3 if not velho else 9, 34, 1.6 if not velho else 2.6, seed + 5); h -= .30 * bl(t, .8)
    esc = nrm(esp(1.25, 1, 60, sx=1., sy=.10)); base = mix(cor('#b3aea5'), cor('#8f8a82'), sm(-1.4, 1.6, g1 * .7 + g2 * .5)); base = base * (1 + .045 * g3)[..., None]
    base = mix(base, cor('#5d5953'), .55 * sm(.52, .92, esc)); base = mix(base, cor('#c9c3b8'), .35 * sm(.55, .9, nrm(esp(1.8, 2, 26)))); base = base * (1 - .55 * bol)[..., None] * (1 - .60 * bl(t, 1.1))[..., None]
    if velho:  # úmido: limo, salitre, brita à mostra onde a nata caiu
        d1, d2, ix = worley(5200, seed=seed); cai = sm(.62, .74, nrm(esp(1.5, 2, 40))); br = np.clip(1 - d1 / 7.5, 0, 1) ** .6; h = h - .22 * cai + .26 * cai * br; tom = np.random.default_rng(5).uniform(.55, 1.15, 5200)[ix][..., None]; base = mix(base, cor('#77716a') * tom * (.55 + .6 * br[..., None]), cai * .85)
        li = sm(.54, .80, nrm(esp(1.5, 1, 36) + .6 * esp(1.0, 1, 60, sx=1, sy=.15))); base = mix(base, cor('#3c4630') * (.75 + .5 * nrm(g3)[..., None]), li * .72); sal = sm(.70, .86, nrm(esp(1.35, 2, 70, sx=1, sy=.35))); base = mix(base, cor('#cfcabd'), sal * .45); h += .05 * li * nrm(g3)
        fer = sm(.78, .93, nrm(esp(1.3, 1, 40, sx=1, sy=.08))); base = mix(base, cor('#7a4322'), fer * .55); base *= .80
    return base * escuro, h
salva('concreto', *concreto(11, 1., False)); salva('concretov', *concreto(23, .95, True), q=70)
# ---------- reboco pintado: grão da desempenadeira, bolhas de tinta que descascam, trinca de cabelo. Quase branco: a tinta vem do prédio
R = np.random.default_rng(31); g1, g2, g3 = esp(1.6, 1, 20), esp(.9, 20, 160), esp(.3, 120, 480); h = .5 + .05 * g1 + .055 * g2 + .045 * g3; t = trincas(5, 40, 1., 8); desc = sm(.80, .815, nrm(esp(1.25, 3, 90))); h = h - .20 * bl(t, .7) - .30 * bl(desc, .8)
c = np.ones((N, N, 3), np.float32) * cor('#ebe7df') * (1 + .035 * g1 + .02 * g3)[..., None]; esc = nrm(esp(1.2, 1, 70, sx=1., sy=.07)); c = mix(c, cor('#a79f92'), .42 * sm(.55, .95, esc)); c = mix(c, cor('#a8a196') * (1 + .05 * g3[..., None]), desc * .9); c *= (1 - .45 * bl(t, .8))[..., None]; salva('reboco', c, h, 70, 50)
# ---------- cobertura: manta com grânulos minerais, emendas soldadas, remendos e manchas de água seca
R = np.random.default_rng(41); d1, d2, ix = worley(120000, seed=4); gr = np.clip(1 - d1 / 1.9, 0, 1); tg = np.random.default_rng(9).normal(1, .10, 120000)[ix].clip(.72, 1.35); g1, g2 = esp(1.7, 1, 18), esp(1.1, 6, 120); h = .40 + .10 * gr + .035 * g1 + .03 * g2; em = np.zeros((N, N), np.float32); lap = np.zeros((N, N), np.float32); bri = np.zeros((N, N), np.float32)
for y0 in (0, 341, 683): e = ((yy - y0 + 512 + 2.2 * esp(1.4, 1, 14)) % N) - 512; em += np.exp(-(e / 2.6) ** 2); lap += sm(-1, 1, e) * sm(34, 32, e); bri += np.exp(-((e - 4) / 5) ** 2) * nrm(esp(.8, 6, 90))  # emendas soldadas a cada 1,3 m, com betume que escorreu
h += .07 * bl(lap, 1.2) + .10 * bl(bri, 1); c = cor('#8d8983') * (tg * (.92 + .13 * gr))[..., None] * (1 + .045 * g1 + .05 * g2)[..., None]; ag = nrm(esp(1.95, 1, 12)); an = np.exp(-((ag - .60) / .012) ** 2) * .55 + sm(.60, .80, ag) * .55; c = mix(c, cor('#5a554e'), .62 * an); c = mix(c, cor('#b5afa4'), .30 * sm(.42, .12, ag)); esc = nrm(esp(1.3, 1, 50)); c = mix(c, cor('#6b665e'), .35 * sm(.55, .9, esc))
c = c * (1 - .55 * bl(em, 1.2))[..., None]; c = mix(c, cor('#2e2c2b'), .75 * np.clip(bl(bri, .9), 0, 1)); r = np.random.default_rng(5); pt = np.zeros((N, N), np.float32)
for x, y, w, q in ((250, 180, 150, 96), (720, 520, 110, 150), (420, 800, 190, 80)): e = np.maximum(abs(xx - x) - w / 2, abs(yy - y) - q / 2) + 2.5 * esp(1.2, 4, 60); pt = np.maximum(pt, sm(1.2, -1.2, e))
c = mix(c, cor('#54514d') * (tg[..., None] * .95), .72 * pt); h += .07 * bl(pt, 1.6); t = trincas(4, 26, 1., 19, .05); c = c * (1 - .5 * bl(t, .8))[..., None]; h -= .12 * bl(t, .8); salva('cobertura', c, h, 66, 60)
# ---------- chapa galvanizada: flores do zinco, riscos e escorridos
R = np.random.default_rng(51); d1, d2, ix = worley(900, seed=6); v = np.random.default_rng(2).uniform(-1, 1, 900)[ix]; ris = nrm(esp(.7, 30, 460, sx=.05, sy=1.)); esc = nrm(esp(1.2, 1, 80, sx=1., sy=.06)); c = cor('#a9adaf') * (1 + .055 * v + .06 * (ris - .5) + .05 * esp(1.6, 1, 12))[..., None]; c = mix(c, cor('#6d6a64'), .55 * sm(.58, .95, esc)); c = mix(c, cor('#8a5a38'), .5 * sm(.86, .97, nrm(esp(1.2, 2, 90, sx=1, sy=.3)))); salva('chapa', c, .5 + .02 * v + .05 * (ris - .5) + .06 * esp(1.8, 1, 8) * .3 + .10 * sm(.86, .97, nrm(esp(1.2, 2, 90))), 70, 60)
# ---------- ferrugem sobre tinta velha
R = np.random.default_rng(61); m = nrm(esp(1.35, 2, 160) + .5 * esp(1.1, 1, 60, sx=1., sy=.25)); fe = sm(.44, .50, m); g2, g3 = esp(1.0, 10, 200), esp(.3, 100, 480); tinta_ = cor('#8d8b84') * (1 + .05 * g2)[..., None]; fr = mix(cor('#6a3418'), cor('#a55a28'), sm(-1.2, 1.4, g2)); fr = mix(fr, cor('#3a2014'), .7 * sm(.70, .95, m)); fr = fr * (1 + .13 * g3)[..., None]; borda = np.exp(-((m - .47) / .02) ** 2); c = mix(tinta_, fr, fe); c = mix(c, cor('#7c4a2a'), .45 * np.clip(borda, 0, 1) * (1 - fe)); esc = nrm(esp(1.1, 1, 70, sx=1, sy=.05)); c = mix(c, cor('#5b3018'), .35 * sm(.6, .95, esc)); salva('ferrugem', c, .62 - .16 * fe + fe * (.06 * g2 + .07 * g3) + .05 * borda, 68, 54)
# ---------- calçada: placas de concreto com junta suja, cantos quebrados e chiclete
R = np.random.default_rng(71); P_ = 256; ex, ey = np.minimum(xx % P_, P_ - xx % P_), np.minimum(yy % P_, P_ - yy % P_); e = np.minimum(ex, ey) + 1.6 * esp(1.0, 8, 200); ju = 1 - sm(1.5, 5.5, e); ca = sm(12, 0, np.hypot(np.minimum(xx % P_, P_ - xx % P_), np.minimum(yy % P_, P_ - yy % P_)) + 5 * esp(1, 6, 120)); tom = np.random.default_rng(3).uniform(-1, 1, (4, 4))[(yy // P_).astype(int), (xx // P_).astype(int)]; g1, g3 = esp(1.4, 1, 60), esp(.3, 90, 480); d1, d2, ix = worley(9000, seed=8); pe_ = np.clip(1 - d1 / 4.2, 0, 1) * (np.random.default_rng(6).random(9000)[ix] > .72)
h = .62 + .03 * tom + .02 * g1 + .03 * g3 - .46 * np.clip(ju + ca * .8, 0, 1) - .06 * pe_; c = cor('#a7a198') * (1 + .06 * tom + .05 * g1 + .045 * g3)[..., None]; c = mix(c, cor('#4c4841'), .8 * np.clip(ju + ca * .7, 0, 1)); c = mix(c, cor('#6f6a62'), .5 * pe_); r = np.random.default_rng(12); chi = np.zeros((N, N), np.float32)
for _ in range(46): cv2.ellipse(chi, (int(r.random() * N), int(r.random() * N)), (int(r.uniform(4, 9)), int(r.uniform(4, 8))), r.random() * 180, 0, 360, float(r.uniform(.4, 1)), -1, cv2.LINE_AA)
c = mix(c, cor('#3d3a37'), .55 * bl(chi, 1)); c = mix(c, cor('#5f5a50'), .35 * sm(.6, .95, nrm(esp(1.6, 1, 20)))); salva('calcada', c, h)
# ---------- ruído de quatro canais, para o desenho não ter de calcular; e trama do tecido com poros da pele (r: trama, g: poros)
if not so or 'ruido' in so:
    n = 256; q = np.stack([nrm(np.clip(esp(1.5, 1, 60, n=n), -2.6, 2.6)), nrm(np.clip(esp(.9, 4, 100, n=n), -2.6, 2.6)), nrm(np.clip(esp(1.9, 1, 12, n=n), -2.6, 2.6))], -1); Image.fromarray((q * 255).astype(np.uint8)).save(f'{OUT}/tx_ruido.png', optimize=False)
    Y, X = np.mgrid[0:n, 0:n]; k = 2 * np.pi * 32 / n; tr = np.where((X * 32 // n + Y * 32 // n) % 2 == 0, abs(np.sin(X * k / 2)), abs(np.sin(Y * k / 2))); from scipy.spatial import cKDTree
    p = np.random.default_rng(1).random((1500, 2)) * n; qq = np.concatenate([p + [i * n, j * n] for i in (-1, 0, 1) for j in (-1, 0, 1)]); d = cKDTree(qq).query(np.stack([Y.ravel(), X.ravel()], 1), k=2)[0]; po = np.clip((d[:, 1] - d[:, 0]).reshape(n, n) / 4, 0, 1); Image.fromarray((np.stack([tr, po, tr * 0], -1) * 255).astype(np.uint8)).save(f'{OUT}/tx_trama.png')
