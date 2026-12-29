"""Compõe e grava a música da Cratera GP: rock original, sem nenhum trecho de outra gravação.
Baixo, bateria e guitarras limpas saem do FluidR3 GM (MIT); a distorção, a caixa e a mixagem são calculadas aqui.
uso: python3 gera-rock.py FluidR3_GM.sf2 pasta_de_saida   -> mus_rock_a.mp3 (banda), mus_rock_b.mp3 (guitarra solo)
precisa de: fluidsynth, ffmpeg, numpy, scipy, mido """
import sys, os, subprocess, tempfile, random
import numpy as np, mido
from scipy import signal as S
SF, OUT = sys.argv[1], sys.argv[2]; SR = 44100; BPM = 184; C = 48; BAR = 240 / BPM; DUR = C * BAR; TP = 480; T16 = 120
R = random.Random(18); tmp = tempfile.mkdtemp()
E1, F1, Fs1, G1, A1, Bb1, B1, C2, D2 = 40, 41, 42, 43, 45, 46, 47, 48, 50   # sexta corda em mi

# ---------------- composição: listas de (compasso, semicolcheia, duração, nota, força) ----------------
mute, aberta, baixo, bat, solo, solo2 = [], [], [], [], [], []
def pw(b, s, d, n, v=112, oit=True):               # acorde de quinta, aberto
    for k in ([0, 7, 12] if oit else [0, 7]): aberta.append((b, s, d, n + k, v))
def pm(b, s, n, v=104, d=1.4):                      # abafado com a palma
    mute.append((b, s, d, n, v)); mute.append((b, s, d, n + 7, v - 14))
def bx(b, s, d, n, v=112): baixo.append((b, s, d, n - 12, v))
def galope(b, n, ate=16):                           # tum-tcha-tcha
    for q in range(0, ate, 4):
        for s, v in ((0, 118), (2, 96), (3, 100)): pm(b, q + s, n, v); bx(b, q + s, 1.6, n, 110 if s == 0 else 96)
K, SN, HH, HO, CR, CR2, RD, T1, T2, T3, CH = 36, 38, 42, 46, 49, 57, 51, 48, 45, 41, 52
def d(b, s, n, v): bat.append((b, s, 1, n, v))
def punk(b, prato=HO, crash=False):                 # batida reta e rápida: bumbo na cabeça, caixa no contratempo de colcheia
    for s in range(0, 16, 2): d(b, s, prato, 104 if s % 4 == 0 else 84)
    for s in (0, 4, 6, 8, 12, 14): d(b, s, K, 122 if s % 4 == 0 else 104)
    for s in (2, 10): d(b, s, K, 92)
    for s in (4, 12): d(b, s, SN, 124)
    if crash: d(b, 0, CR, 122)
def skank(b, crash=False):                          # o mais frenético: caixa em toda segunda colcheia
    for s in range(0, 16, 4): d(b, s, K, 122); d(b, s + 2, SN, 120); d(b, s, RD, 104); d(b, s + 2, RD, 86); d(b, s + 3, K, 88)
    if crash: d(b, 0, CR, 122)
def bumbo2(b, caixa=(8,), crash=True):              # meio tempo com dois bumbos
    for s in range(16): d(b, s, K, 116 if s % 4 == 0 else 98)
    for s in caixa: d(b, s, SN, 126)
    for s in (0, 4, 8, 12): d(b, s, CH if s else CR2, 108 if s else 120)
def virada(b, de=8):
    seq = [SN, SN, SN, SN, T1, T1, T2, T2, T2, T3, T3, T3, SN, SN, SN, SN]
    for s in range(de, 16): d(b, s, seq[s], 100 + (s - de) * 3)
    for s in range(de, 16, 2): d(b, s, K, 110)

b = 0
# A, 8 compassos: riff principal, galope em mi com acordes que respondem
for r in range(4):
    galope(b, E1, 12); pw(b, 12, 2, G1); pw(b, 14, 2, A1); bx(b, 12, 2, G1); bx(b, 14, 2, A1)
    galope(b + 1, E1, 8)
    fim = [(8, 2, Bb1), (10, 2, A1), (12, 4, G1)] if r % 2 == 0 else [(8, 2, D2), (10, 2, C2), (12, 2, B1), (14, 2, Bb1)]
    for s, du, n in fim: pw(b + 1, s, du, n); bx(b + 1, s, du, n)
    skank(b, r % 2 == 0); skank(b + 1)
    if r == 3: bat[:] = [x for x in bat if not (x[0] == b + 1 and x[1] >= 8)]; virada(b + 1, 8)
    b += 2
# B, 8 compassos: acordes abertos, punk
for r in range(2):
    for i, n in enumerate((E1, G1, A1, C2 if r == 0 else B1)):
        for s in range(0, 16, 2):
            if s in (6, 14): pm(b, s, n, 100); pm(b, s + 1, n, 92)
            else: pw(b, s, 2, n, 114 if s % 4 == 0 else 98)
            bx(b, s, 2, n, 108)
        if i == 3: bx(b, 14, 2, D2)
        punk(b, HO, i == 0)
        if r == 1 and i == 3: bat[:] = [x for x in bat if not (x[0] == b and x[1] >= 12)]; virada(b, 12)
        b += 1
# C, 8 compassos: quebra pesada em meio tempo
pad = [[0, 1, 3, 6, 7, 9, 10], [0, 1, 3, 4, 6]]
for r in range(4):
    for s in pad[0]: pm(b, s, E1, 122, 1.2); bx(b, s, 1.2, E1, 118)
    pw(b, 12, 4, F1, 118); bx(b, 12, 4, F1)
    for s in pad[1]: pm(b + 1, s, E1, 122, 1.2); bx(b + 1, s, 1.2, E1, 118)
    pw(b + 1, 8, 4, Bb1 if r % 2 == 0 else G1, 120); pw(b + 1, 12, 4, A1 if r % 2 == 0 else Fs1, 120); bx(b + 1, 8, 4, Bb1 if r % 2 == 0 else G1); bx(b + 1, 12, 4, A1 if r % 2 == 0 else Fs1)
    bumbo2(b); bumbo2(b + 1, (8,) if r < 3 else (4, 8, 12, 13, 14, 15)); b += 2
# D, 16 compassos: refrão, dó - sol - ré - mi
for r in range(4):
    for i, n in enumerate((C2, G1, D2, E1)):
        for s in range(0, 16, 2): pw(b, s, 2, n, 118 if s % 8 == 0 else 100); bx(b, s, 2, n, 112)
        if r % 2 and i == 3: pw(b, 12, 2, Fs1); pw(b, 14, 2, G1)
        (punk if r < 2 else skank)(b, *((CR if i % 2 == 0 else HO, i == 0) if r < 2 else (i % 2 == 0,)))
        if i == 3 and r % 2: bat[:] = [x for x in bat if not (x[0] == b and x[1] >= 8)]; virada(b, 8)
        b += 1
# E, 8 compassos: palhetada de semicolcheia subindo, e a volta para o começo
for r, n in enumerate((E1, E1, G1, G1, A1, A1, B1, B1)):
    for s in range(16):
        m = n + (12 if s % 8 in (3, 6) else 0); pm(b, s, m, 116 if s % 4 == 0 else 98, 1.1); bx(b, s, 1.1, n, 108 if s % 4 == 0 else 92)
    for s in range(16): d(b, s, K, 112 if s % 4 == 0 else 96)
    for s in (4, 12): d(b, s, SN, 124)
    for s in range(0, 16, 4): d(b, s, RD, 106)
    if r % 2 == 0: d(b, 0, CR, 118)
    if r == 7: bat[:] = [x for x in bat if x[0] != b]; virada(b, 0)
    b += 1
assert b == C
# guitarra solo. L: (semicolcheia corrida, duração, nota)
def frase(b0, l, alvo=solo, terca=0, v=112):
    for s, du, n in l: alvo.append((b0 + s // 16, s % 16, du, n + terca, v))
pent = [64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88]
for r in range(4):                                    # A: oitavas que pontuam o riff
    l = [(12, 2, 79), (14, 2, 81), (24, 2, 82 if r % 2 == 0 else 86), (26, 2, 81 if r % 2 == 0 else 84), (28, 4, 79 if r % 2 == 0 else 83)]
    frase(r * 2, l); frase(r * 2, l, solo2, -12)
mel = [(0, 6, 71), (6, 2, 74), (8, 8, 76), (16, 6, 79), (22, 2, 78), (24, 4, 76), (28, 4, 74), (32, 6, 76), (38, 2, 74), (40, 8, 71), (48, 10, 71), (58, 2, 69), (60, 4, 67)]   # B
frase(8, mel); frase(8, mel, solo2, -12); mel2 = mel[:-3] + [(48, 4, 75), (52, 4, 78), (56, 8, 83)]; frase(12, mel2); frase(12, mel2, solo2, -12)
for r in range(4):                                    # C: guincho que cai de meio em meio tom
    l = [(12, 4, 89), (24, 4, 82 if r % 2 == 0 else 79), (28, 4, 81 if r % 2 == 0 else 78)]; frase(16 + r * 2, l); frase(16 + r * 2, [(s, x, n - 5) for s, x, n in l], solo2)
ref = [(0, 6, 79), (6, 2, 76), (8, 4, 79), (12, 4, 84), (16, 8, 83), (24, 4, 79), (28, 4, 74), (32, 6, 78), (38, 2, 76), (40, 4, 78), (44, 4, 81), (48, 12, 79), (60, 2, 78), (62, 2, 76)]   # refrão em terças
ter = {84: 88, 83: 86, 81: 84, 79: 83, 78: 81, 76: 79, 74: 78}
for r in range(4):
    l = ref if r % 2 == 0 else ref[:-3] + [(48, 4, 76), (52, 4, 79), (56, 4, 83), (60, 4, 88)]; frase(24 + r * 4, l, v=118); frase(24 + r * 4, [(s, x, ter.get(n, n + 3)) for s, x, n in l], solo2, v=112)
seq = []                                              # E: corrida de semicolcheias
for r in range(8):
    base = [0, 0, 2, 2, 3, 3, 4, 5][r]
    for s in range(16):
        k = base + [0, 1, 2, 3, 2, 1, 2, 3, 4, 3, 2, 3, 4, 5, 4, 3][s]; seq.append((r * 16 + s, 1.1, pent[min(k, 10)]))
frase(40, seq, v=114); frase(40, [(s, x, n) for s, x, n in seq if s % 2 == 0], solo2, -12)

# ---------------- MIDI -> som ----------------
def grava(nome, ev, prog, canal=0, hum=.0, seed=0, cents=0, oit=0):
    r = random.Random(seed); m = mido.MidiFile(ticks_per_beat=TP); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM))); l = []
    t.append(mido.Message('program_change', channel=canal, program=prog))
    if cents: t.append(mido.Message('pitchwheel', channel=canal, pitch=int(cents / 200 * 8191)))
    for volta in (0, 1, 2):
        for b_, s, du, n, v in ev:
            j = r.gauss(0, hum) if hum else 0; ini = ((volta * C + b_) * 16 + s) * T16 + j * TP * BPM / 60; ini = max(0, ini); vv = int(min(127, max(20, v + r.gauss(0, 4)))); l.append((ini, 1, n + oit, vv)); l.append((ini + du * T16 * .97, 0, n + oit, 0))
    l.sort(key=lambda x: (x[0], x[1])); ant = 0
    for tt, on, n, v in l: q = int(round(tt)); t.append(mido.Message('note_on' if on else 'note_off', channel=canal, note=int(n), velocity=v, time=max(0, q - ant))); ant = max(ant, q)
    p = f'{tmp}/{nome}.mid'; w = f'{tmp}/{nome}.wav'; m.save(p); subprocess.run(['fluidsynth', '-ni', '-R', '0', '-C', '0', '-g', '.5', '-r', str(SR), '-F', w, SF, p], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', w, '-f', 'f32le', '-ac', '2', '-'], check=True, stdout=subprocess.PIPE).stdout, np.float32).reshape(-1, 2).astype(np.float64); N = int(3 * DUR * SR) + SR
    return np.pad(a, ((0, max(0, N - len(a))), (0, 0)))[:N]
def hp(x, f, o=2): return S.sosfilt(S.butter(o, f, 'hp', fs=SR, output='sos'), x, axis=0)
def lp(x, f, o=2): return S.sosfilt(S.butter(o, f, 'lp', fs=SR, output='sos'), x, axis=0)
def pico(x, f, g, q=1.0, fs=SR):
    A = 10 ** (g / 40); w = 2 * np.pi * f / fs; al = np.sin(w) / (2 * q); c = np.cos(w); return S.lfilter([(1 + al * A) / (1 + al / A), -2 * c / (1 + al / A), (1 - al * A) / (1 + al / A)], [1, -2 * c / (1 + al / A), (1 - al / A) / (1 + al / A)], x, axis=0)
def env(x, at, rel):
    e = np.abs(x) if x.ndim == 1 else np.abs(x).max(1); d_ = 32; e = e[:len(e) // d_ * d_].reshape(-1, d_).max(1); a, r = np.exp(-d_ / SR / at), np.exp(-d_ / SR / rel); o = np.zeros_like(e); y = 0.
    for i, v in enumerate(e): y = (a if v > y else r) * y + (1 - (a if v > y else r)) * v; o[i] = y
    return np.interp(np.arange(len(x)), np.arange(len(o)) * d_ + d_, o)
def comp(x, lim_db, raz, at=.004, rel=.09, ganho=0):
    e = 20 * np.log10(env(x, at, rel) + 1e-6); g = np.minimum(0, (lim_db - e) * (1 - 1 / raz)); g = 10 ** ((g + ganho) / 20); return x * (g if x.ndim == 1 else g[:, None])
rms = lambda x: np.sqrt(np.mean(x ** 2) + 1e-12); nv = lambda x, db: x * (10 ** (db / 20) / rms(x[int(DUR * SR):int(2 * DUR * SR)]))
def amp(x, ganho=26, meio=-2.5, brilho=1., corpo=4., corte=4300):   # pré, duas válvulas, equalização e caixa de 12 polegadas
    x = x / (np.abs(x).max() + 1e-9); x = hp(x, 95); x = x + .9 * hp(x, 720, 1); u = S.resample_poly(x, 4, 1); f = SR * 4
    u = np.tanh(u * ganho + .12) - np.tanh(.12); u = S.sosfilt(S.butter(1, [130, 7500], 'bp', fs=f, output='sos'), u); u = np.tanh(u * 5.5 - .08) + np.tanh(.08); y = S.resample_poly(u, 1, 4)[:len(x)]
    y = pico(y, 560, meio, .8); y = pico(y, 115, corpo, 1.1); y = pico(y, 2700, brilho, 1.1); y = pico(y, 1500, 1.5, 1.4); y = lp(y, corte, 4); y = pico(y, 4200, -3, 2.5); return hp(y, 78, 2)
def guit(seed, cents, g, **k):
    m = grava(f'm{seed}', mute, 28, 0, .0035, seed, cents).mean(1); a = grava(f'a{seed}', aberta, 27, 0, .0045, seed + 50, cents).mean(1); m = m / np.abs(m).max(); a = a / np.abs(a).max(); return nv(amp(m, g * .9, **k), -20) * 1.0, nv(amp(a, g, **k), -18.5)
print('guitarras'); e1, e2 = guit(1, -5, 26); d1, d2 = guit(2, 6, 22, meio=-1.5, brilho=1.8, corte=4700); esq, dir_ = e1 + e2, d1 + d2
G = np.stack([esq * .95 + dir_ * .13, dir_ * .95 + esq * .13], 1); G = comp(G, -13, 2.5, .006, .1)
print('baixo'); B = grava('b', baixo, 34, 0, .002, 9).mean(1); B = B / np.abs(B).max(); gr = lp(np.tanh(B * 3), 170, 2); me = hp(lp(np.tanh(B * 14), 2600, 2), 170, 2); B = comp(nv(gr, -16) + nv(me, -23), -14, 4, .005, .12); B = np.stack([B, B], 1)
print('bateria')
def peca(nome, notas, prog=16): return grava(nome, [x for x in bat if x[3] in notas], prog, 9, .0015, 5)
k = peca('k', (K,)); sn = peca('s', (SN,)); tt = peca('t', (T1, T2, T3)); pr = peca('p', (HH, HO, CR, CR2, RD, CH))
kn = grava('k0', [x for x in bat if x[3] == K], 0, 9, .0015, 5); k = nv(k, -19) + nv(hp(kn, 1800), -30)
k = pico(pico(pico(k, 62, 5, 1.2), 330, -7, .9), 3800, 7, 1.0); k = np.tanh(comp(k, -14, 4, .003, .06) * 1.8) * .62
sn = pico(pico(pico(nv(sn, -19), 210, 4, 1.2), 700, -3, 1), 4600, 5, .9); sn = np.tanh(comp(sn, -16, 4, .004, .08) * 2) * .62
ruido = np.random.default_rng(3).standard_normal((int(.55 * SR), 2)) * np.exp(-np.arange(int(.55 * SR)) / SR / .11)[:, None]; ruido = lp(hp(ruido, 320), 6500); ruido /= np.sqrt((ruido ** 2).sum(0)); sala = np.stack([S.fftconvolve((sn + .6 * tt)[:, i], ruido[:, i])[:len(sn)] for i in (0, 1)], 1)
pr = hp(pr, 420, 2); D = nv(k, -17.5) + nv(sn, -18.5) + nv(tt, -26) + nv(lp(pr, 9500, 1), -29.5) + nv(lp(sala, 4500), -29); D = D + .35 * nv(np.tanh(comp(D, -26, 8, .002, .05) * 6), -20)
print('mistura'); a, z = int((DUR - .25) * SR), int((2 * DUR + .6) * SR)
def fecha(M, alvo):
    M = comp(M, -10, 2.2, .012, .16); M = M / np.abs(M).max(); M = np.tanh(M * 2.1) / np.tanh(2.1); return nv(M, alvo)
BANDA = nv(D, -16.5) + nv(G, -16.0) + nv(B, -19.5); BANDA = pico(pico(pico(BANDA, 900, 2.5, .7), 3300, -4, .7), 6500, -3, .8); BANDA = fecha(BANDA, -15.5)
print('solo')
def lead(ev, seed, cents, g): x = grava(f'l{seed}', ev, 27, 0, .003, seed, cents).mean(1); x = x / np.abs(x).max(); x = comp(x, -26, 6, .003, .25, 14); return amp(x / np.abs(x).max(), g, meio=2.5, brilho=2, corpo=-3, corte=4800)
l1, l2 = lead(solo, 21, 0, 34), lead(solo2, 22, 5, 26); at = int(3 * 60 / BPM / 4 * SR * 1.0); eco = lambda x: sum(.30 ** (i + 1) * 1.1 * np.roll(x, at * (i + 1)) for i in range(3)); l1, l2 = nv(l1, -18), nv(l2, -20)
LD = np.stack([l1 * .8 + l2 * .5 + eco(l2), l1 * .8 + l2 * .75 + eco(l1)], 1); LD = fecha(LD, -19.5)
pico_ = max(np.abs(BANDA[a:z] + LD[a:z]).max(), np.abs(BANDA[a:z]).max()); f = .97 / pico_ if pico_ > .97 else 1
for n, M, br in (('a', BANDA, '112k'), ('b', LD, '64k')):
    M = M[a:z] * f; i0, i1, w = int(.25 * SR), int(round((.25 + DUR) * SR)), int(.05 * SR); q = np.linspace(0, 1, w)[:, None]; M[i1 - w:i1] = M[i1 - w:i1] * np.cos(q * np.pi / 2) + M[i0 - w:i0] * np.sin(q * np.pi / 2); M[i1:] = M[i0:i0 + len(M) - i1]  # o fim vira o começo: o laço não estala
    p = f'{tmp}/{n}.f32'; M.astype(np.float32).tofile(p); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', p, '-ac', '2' if n == 'a' else '1', '-b:a', br, f'{OUT}/mus_rock_{n}.mp3'], check=True)
    print(n, 'pico %.2f rms %.1f dB' % (np.abs(M).max(), 20 * np.log10(rms(M))), os.path.getsize(f'{OUT}/mus_rock_{n}.mp3') // 1024, 'KB')
print('duração do ciclo: %.5f' % DUR)
