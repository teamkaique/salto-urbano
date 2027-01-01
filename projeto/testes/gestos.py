"""Gestos a mais para a gente da cidade, tirados das animações do Microsoft Rocketbox (licença MIT).
   uso: python3 gestos.py <pasta com os .max.fbx> <Male_Adult_01.fbx> <gente.json> <saida gestos.json>
   precisa do módulo bpy. Cada quadro guarda 21 rotações locais e a altura do quadril, no mesmo formato de gente.json."""
import bpy, json, sys, math, base64, os, numpy as np
from mathutils import Matrix, Quaternion
pasta, avatar, gente, saida = sys.argv[1:5]
N = ['Pelvis', 'Spine1', 'Spine2', 'Neck', 'Head', 'L Clavicle', 'L UpperArm', 'L Forearm', 'L Hand', 'R Clavicle', 'R UpperArm', 'R Forearm', 'R Hand', 'L Thigh', 'L Calf', 'L Foot', 'L Toe0', 'R Thigh', 'R Calf', 'R Foot', 'R Toe0']
PAI = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 15, 0, 17, 18, 19]
# nome: (arquivo depois de m_/f_, quadros, segundos de ida, vai e volta)
MODOS = {'senta': ('sit_chair_idle_neutral_01', 6, 5, 1), 'senta2': ('sit_chair_gestic_thoughtful', 8, 4, 1), 'papo': ('gestic_talk_relaxed_01', 12, 5, 1), 'papo2': ('gestic_talk_excited_01', 12, 4.5, 1), 'liga': ('cell_phone_talk_01', 6, 4, 1), 'bebe': ('drink_drinking', 8, 3.2, 1), 'danca': ('dancing_neutral', 14, 3.4, 1), 'danca2': ('dancing_cool', 14, 3.4, 1), 'lida': ('work_mid', 12, 4.2, 1), 'agacha': ('crouch_idle', 4, 3, 1)}
A = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))  # Blender (z para cima) -> jogo (y para cima)
def carrega(f):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f); return [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
g = [x for x in json.load(open(gente))['gente'] if x['n'] == 'ma1'][0]
arm = carrega(avatar); pre = 'Bip01 '
def ortho(m):
    m = m.to_3x3(); m.normalize(); return m
C = []
for i, n in enumerate(N):
    b = arm.data.bones[pre + n]; m = ortho(arm.matrix_world @ b.matrix_local); G = (A @ m).to_quaternion(); R = Quaternion((g['R'][i][3], *g['R'][i][:3])); C.append(G.conjugated() @ R)
quadril = (A @ (arm.matrix_world @ arm.data.bones[pre + 'Pelvis'].matrix_local).translation).y
out = {'modos': {'m': {}, 'f': {}}}; dados = {'m': [], 'f': []}
def amostra(arm, t):
    s = bpy.context.scene; s.frame_set(int(t), subframe=t - int(t)); Gs = []
    for i, n in enumerate(N):
        m = arm.matrix_world @ arm.pose.bones[pre + n].matrix; Gs.append((A @ ortho(m)).to_quaternion() @ C[i])
    y = (A @ (arm.matrix_world @ arm.pose.bones[pre + 'Pelvis'].matrix).translation).y; L = []
    for i in range(21):
        q = Gs[i] if PAI[i] < 0 else Gs[PAI[i]].conjugated() @ Gs[i]; q.normalize(); L += [q.x, q.y, q.z, q.w]
    return L + [0, y * g['esc'] / 2, 0]
if len(sys.argv) > 5:  # confere com um gesto que já existe
    a = carrega(os.path.join(pasta, 'm_claphands_01.max.fbx')); j = json.load(open(gente)); P = np.frombuffer(base64.b64decode(j['poses']), np.int16).reshape(-1, 87) / 32767
    fr = a.animation_data.action.frame_range; T = np.array([amostra(a, t) for t in np.linspace(fr[0], fr[1], 60)]); ini, n = j['modos']['aplaude'][:2]
    for k in range(ini, ini + n, 3): d = np.minimum(np.abs(T[:, :84] - P[k, :84]).reshape(60, 21, 4).max(2), np.abs(T[:, :84] + P[k, :84]).reshape(60, 21, 4).max(2)).max(1); print(k, 'mais perto', d.argmin(), round(d.min(), 3), 'altura', round(T[d.argmin(), 85], 3), round(P[k, 85], 3))
    sys.exit()
for s in 'mf':
    for nome, (arq, n, dur, pp) in MODOS.items():
        f = os.path.join(pasta, f'{s}_{arq}.max.fbx'); f = f if os.path.exists(f) else os.path.join(pasta, f"{'f' if s == 'm' else 'm'}_{arq}.max.fbx")
        a = carrega(f); fr = a.animation_data.action.frame_range; fps = bpy.context.scene.render.fps; lim = min(fr[1], fr[0] + dur * fps); out['modos'][s][nome] = [len(dados[s]), n, round((lim - fr[0]) / fps, 2), pp]; dados[s] += [amostra(a, t) for t in np.linspace(fr[0], lim, n)]; print(s, nome, os.path.basename(f), fr[:], fps, out['modos'][s][nome])
# gestos montados à mão: cada osso aponta para uma direção (x: esquerda da pessoa, y: cima, z: frente)
from mathutils import Vector
JB = [Vector(p) for p in g['J']]; RB = [Quaternion((q[3], *q[:3])) for q in g['R']]; FILHO = {6: 7, 7: 8, 10: 11, 11: 12, 13: 14, 14: 15, 17: 18, 18: 19}
def monta(tronco=(0, 0, 0), quadril=(0, 0, 0), cabeca=(0, 0, 0), geral=None, **d):
    e = lambda r: Quaternion((0, 1, 0), math.radians(r[1])) @ Quaternion((1, 0, 0), math.radians(r[0])) @ Quaternion((0, 0, 1), math.radians(r[2])); Q, Tq = e(quadril), e(tronco); Gs = []
    for i in range(21):
        base = Q if i in (0, 13, 14, 15, 16, 17, 18, 19, 20) else Q.slerp(Tq, .5) if i == 1 else Tq @ e(cabeca) if i == 4 else Tq
        k = {6: 'bE', 7: 'aE', 8: 'aE', 10: 'bD', 11: 'aD', 12: 'aD', 13: 'cE', 14: 'pE', 17: 'cD', 18: 'pD'}.get(i)
        if i in (15, 16, 19, 20): r = Quaternion((0, 1, 0), 0) if not d.get('pe') else Quaternion((1, 0, 0), math.radians(d['pe'][0 if i < 17 else 1]))
        elif k in d: j = i if i in FILHO else i - 1; r = (JB[FILHO[j]] - JB[j]).normalized().rotation_difference(Vector(d[k]).normalized())
        else: r = base
        Gs.append(r @ RB[i])
    if geral: Gs = [e(geral) @ q for q in Gs]
    L = []
    for i in range(21): q = Gs[i] if PAI[i] < 0 else Gs[PAI[i]].conjugated() @ Gs[i]; q.normalize(); L += [q.x, q.y, q.z, q.w]
    return L + [0, .465, 0]
mist = lambda a, b, t: tuple(x + (y - x) * t for x, y in zip(a, b)); sen = lambda t: math.sin(t * 2 * math.pi)
moto = lambda t: monta(tronco=(14, 0, 0), cabeca=(-12, 6 * sen(t), 0), bE=(.30, -.62, .72), aE=(-.10, -.30, .95), bD=(-.30, -.62, .72), aD=(.10, -.30, .95), cE=(.34, -.30, .90), pE=(-.02, -.92, -.38), cD=(-.34, -.30, .90), pD=(.02, -.92, -.38))
pesca = lambda t: monta(tronco=(3, 0, 0), cabeca=(12, 0, 0), bE=(.22, -.92, .30), aE=(-.35, -.15 + .05 * sen(t), .92), bD=(-.20, -.95, .22), aD=(.18, .05 + .10 * sen(t), .98), cE=(.12, -.99, .05), pE=(.02, -1, -.04), cD=(-.16, -.98, .10), pD=(-.04, -1, -.05))
def varre(t): s = math.cos(t * math.pi); return monta(tronco=(20, 22 * s, 0), quadril=(4, 8 * s, 0), cabeca=(14, 0, 0), bE=(.35 + .25 * s, -.80, .45), aE=(-.25 + .45 * s, -.55, .75), bD=(-.30 + .25 * s, -.70, .60), aD=(.30 + .40 * s, .10, .80), cE=(.16, -.97, .16), pE=(.04, -.99, -.14), cD=(-.18, -.97, -.06), pD=(-.06, -.98, -.18))
def ginga(t):  # vai de uma perna atrás para a outra, passando agachado no meio
    s = math.cos(t * math.pi); k = abs(s); A1 = dict(cF=(.22, -.72, .62), pF=(.04, -.96, -.26), cT=(-.30, -.78, -.52), pT=(-.06, -.62, -.78)); meio = dict(c=(.42, -.62, .60), p=(.02, -.94, -.34)); esp = lambda v: (-v[0], v[1], v[2])
    fr, tr = (mist(meio['c'], A1['cF'], k), mist(meio['p'], A1['pF'], k)), (mist(esp(meio['c']), A1['cT'], k), mist(esp(meio['p']), A1['pT'], k)); bG, aG = mist((.55, -.45, .55), (.42, -.10, .85), k), mist((-.40, .55, .60), (-.62, .60, .38), k); bS, aS = mist((.55, -.45, .55), (.62, -.62, -.35), k), mist((-.40, .55, .60), (.18, -.55, .55), k)
    if s >= 0: E, D, be, ae, bd, ad = fr, tr, bS, aS, esp(bG), esp(aG)
    else: E, D, be, ae, bd, ad = (esp(tr[0]), esp(tr[1])), (esp(fr[0]), esp(fr[1])), bG, aG, esp(bS), esp(aS)
    return monta(tronco=(26, 20 * s, 0), quadril=(12, 14 * s, 0), cabeca=(-16, -14 * s, 0), bE=be, aE=ae, bD=bd, aD=ad, cE=E[0], pE=E[1], cD=D[0], pD=D[1], pe=(0 if s >= 0 else 34 * k, 34 * k if s >= 0 else 0))
deita = lambda t: monta(geral=(-88, 0, 0), cabeca=(18, 0, 0), bE=(.75, -.30, .1), aE=(-.55, .75, -.1), bD=(-.45, -.88, 0), aD=(-.12, -.98, .1), cE=(.10, -.80, .58), pE=(.02, -.72, -.68), cD=(-.10, -.99, 0), pD=(-.03, -1, 0))
for s in 'mf':
    for nome, f, n, dur, pp in (('moto', moto, 2, 3, 1), ('pesca', pesca, 4, 2.4, 1), ('varre', varre, 8, 1.1, 1), ('ginga', ginga, 12, 1.0, 1), ('deita', deita, 1, 9, 1)): out['modos'][s][nome] = [len(dados[s]), n, dur, pp]; dados[s] += [f(i / max(1, n - 1)) for i in range(n)]
for s in 'mf': out[s] = base64.b64encode((np.clip(np.array(dados[s]), -1, 1) * 32767).round().astype('<i2').tobytes()).decode()
json.dump(out, open(saida, 'w'), separators=(',', ':')); print(len(dados['m']), len(dados['f']), os.path.getsize(saida))
