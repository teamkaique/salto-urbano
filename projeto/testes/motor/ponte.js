/* Ponte entre o jogo, escrito para o Three r128, e o Three 188 (WebGLRenderer).
   Vira um arquivo só, lib de teste three-novo.min.js, que cria window.THREE com os mesmos nomes de antes. Montado por monta-three.js.
   Cada bloco traz a versão do Migration Guide que pediu a mudança. NOVO marca, para o jogo, que o motor é o novo. */
import {
  ACESFilmicToneMapping, AddEquation, AdditiveBlending, BackSide, Bone, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, ClampToEdgeWrapping, Color, ColorManagement,
  CubeCamera as CubeCameraN, CircleGeometry as CircleN, ConeGeometry as ConeN, Curve, CustomBlending, CylinderGeometry as CylinderN, Data3DTexture, DataArrayTexture, DataTexture, DataUtils, DefaultLoadingManager, DepthTexture, DirectionalLight, DoubleSide,
  DstColorFactor, DynamicDrawUsage, Euler, ExtrudeGeometry as ExtrudeN, Float32BufferAttribute, FogExp2, FrontSide, Frustum, Group, HalfFloatType, HemisphereLight, IcosahedronGeometry, ImageLoader, InstancedBufferAttribute,
  InstancedBufferGeometry, InstancedMesh as InstancedMeshN, LatheGeometry, LineBasicMaterial, LineSegments, LinearFilter, LinearMipmapLinearFilter, MathUtils, Material, Matrix3, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshLambertMaterial,
  MeshStandardMaterial, NearestFilter, NoColorSpace, NoToneMapping, NormalBlending, Object3D, OctahedronGeometry, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PointLight as PointLightN, Points, PointsMaterial, Quaternion, RGBADepthPacking, RGBAFormat, RGFormat, RedFormat, RepeatWrapping, RingGeometry as RingN, SRGBColorSpace, Scene, Shape, ShapeGeometry, Skeleton, SkinnedMesh, Sphere, SphereGeometry as SphereN,
  Sprite, SpriteMaterial, SpotLight as SpotLightN, SrcAlphaFactor, SrcColorFactor, Texture, TextureLoader, TorusGeometry as TorusN, TubeGeometry, UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLCoordinateSystem, ZeroFactor,
} from 'three/src/Three.Core.js';
import { WebGLRenderer } from 'three/src/renderers/WebGLRenderer.js';
import { WebGLRenderTarget as AlvoN } from 'three/src/renderers/WebGLRenderTarget.js';
import { WebGLCubeRenderTarget as CuboN } from 'three/src/renderers/WebGLCubeRenderTarget.js';
import { ShaderLib } from 'three/src/renderers/shaders/ShaderLib.js';
import { ShaderChunk } from 'three/src/renderers/shaders/ShaderChunk.js';
import { PMREMGenerator } from 'three/src/extras/PMREMGenerator.js';
import { pedacos, troca } from './pedacos-novos.js';
import { traduz } from './traduz.js';

/* 139, 152: o jogo já converte as cores à mão (convertSRGBToLinear), então a conversão automática fica desligada: ligada, toda cor passaria duas vezes pela conta */
ColorManagement.enabled = false;
const sRGBEncoding = 3001, LinearEncoding = 3000, RGBFormat = 1022;
/* 152: encoding virou colorSpace. 137: a foto em sRGB agora é aberta pela própria placa, antes do filtro, e não mais dentro do desenho */
const paraEspaco = v => v === sRGBEncoding ? SRGBColorSpace : NoColorSpace;
Object.defineProperty(Texture.prototype, 'encoding', { configurable: true, get() { return this.colorSpace === SRGBColorSpace ? sRGBEncoding : LinearEncoding; }, set(v) { this.colorSpace = paraEspaco(v); } });
/* 135: depois do primeiro uso a imagem não pode mudar de tamanho. O jogo troca a foto pequena pela grande no mesmo material: a cópia antiga da placa é solta antes */
{ const d = Object.getOwnPropertyDescriptor(Texture.prototype, 'image'); Object.defineProperty(Texture.prototype, 'image', { configurable: true, get: d.get, set(v) { if (this.version > 0 && v !== d.get.call(this)) this.dispose(); d.set.call(this, v); } }); }
/* alvo de desenho: aceita encoding nas opções */
const op = o => { if (!o || o.encoding === undefined) return o; const { encoding, ...r } = o; return { ...r, colorSpace: paraEspaco(encoding) }; };
class WebGLRenderTarget extends AlvoN { constructor(w, h, o) { super(w, h, op(o)); } }
/* 138: WebGLMultisampleRenderTarget acabou; é o alvo comum com samples. Quatro era o padrão antigo */
class WebGLMultisampleRenderTarget extends AlvoN { constructor(w, h, o) { super(w, h, { samples: 4, ...op(o) }); } }
class WebGLCubeRenderTarget extends CuboN { constructor(n, o) { super(n, op(o)); } }
/* a sonda do jogo desenha face por face, sem chamar update(): as seis câmeras precisam nascer viradas */
class CubeCamera extends CubeCameraN { constructor(a, b, c) { super(a, b, c); this.coordinateSystem = WebGLCoordinateSystem; this.updateCoordinateSystem(); } }

/* 131, 148 e 133: número de lados que cada forma usa quando o jogo não diz. Valem os da 128, senão o jogo desenha mais triângulos */
const v = (a, b) => a === undefined ? b : a;
class CylinderGeometry extends CylinderN { constructor(a, b, c, d, ...r) { super(a, b, c, v(d, 8), ...r); } }
class ConeGeometry extends ConeN { constructor(a, b, c, ...r) { super(a, b, v(c, 8), ...r); } }
class CircleGeometry extends CircleN { constructor(a, b, ...r) { super(a, v(b, 8), ...r); } }
class RingGeometry extends RingN { constructor(a, b, c, d, ...r) { super(a, b, v(c, 8), v(d, 1), ...r); } }
class TorusGeometry extends TorusN { constructor(a, b, c, d, ...r) { super(a, b, v(c, 8), v(d, 6), ...r); } }
class SphereGeometry extends SphereN { constructor(a, b, c, ...r) { super(a, v(b, 8), v(c, 6), ...r); } }
class ExtrudeGeometry extends ExtrudeN { constructor(s, o = {}) { const t = v(o.bevelThickness, 6); super(s, { ...o, depth: v(o.depth, 100), bevelThickness: t, bevelSize: v(o.bevelSize, t - 2) }); } }
/* 144: getX() e companhia passaram a devolver o número já dividido (0 a 1) nas listas compactadas. O jogo lê o número cru para fazer o cabelo e a roupa */
for (const [n, k] of [['X', 0], ['Y', 1], ['Z', 2], ['W', 3]]) { BufferAttribute.prototype['get' + n] = function (i) { return this.array[i * this.itemSize + k]; }; BufferAttribute.prototype['set' + n] = function (i, x) { this.array[i * this.itemSize + k] = x; return this; }; }
/* 147: a queda da luz com a distância passou de 1 para 2 quando ninguém diz */
class PointLight extends PointLightN { constructor(a, b, c, d) { super(a, b, c, v(d, 1)); } }
class SpotLight extends SpotLightN { constructor(a, b, c, d, e, f) { super(a, b, c, d, e, v(f, 1)); } }
/* 151: cópias de uma peça passaram a sumir quando a caixa da peça sai da tela, e a caixa só é medida uma vez. O jogo mexe as cópias o tempo todo */
class InstancedMesh extends InstancedMeshN { constructor(...a) { super(...a); this.frustumCulled = false; } }

/* 129 e 131: skinning, morphTargets e vertexTangents deixaram de existir nos materiais */
{ const f = Material.prototype.setValues; Material.prototype.setValues = function (o) { if (o && (o.skinning !== undefined || o.morphTargets !== undefined || o.vertexTangents !== undefined)) { const { skinning, morphTargets, vertexTangents, ...r } = o; o = r; } return f.call(this, o); }; }
/* 152: outputEncoding virou outputColorSpace */
Object.defineProperty(WebGLRenderer.prototype, 'outputEncoding', { configurable: true, get() { return this.outputColorSpace === SRGBColorSpace ? sRGBEncoding : LinearEncoding; }, set(x) { this.outputColorSpace = x === sRGBEncoding ? SRGBColorSpace : 'srgb-linear'; } });

pedacos.base(ShaderChunk);
/* chamado de dentro do motor, logo depois do onBeforeCompile de cada material */
globalThis.__traduzMotor = (p, m, r) => traduz(p, m, r, SRGBColorSpace);

const THREE = {
  NOVO: { versao: '188', pedacos: pedacos.jogo, troca }, REVISION: '188',
  ACESFilmicToneMapping, AddEquation, AdditiveBlending, BackSide, Bone, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, ClampToEdgeWrapping, Color, ColorManagement, ConeGeometry, CubeCamera, Curve, CustomBlending,
  CylinderGeometry, Data3DTexture, DataTexture, DataTexture2DArray: DataArrayTexture, DataUtils, DefaultLoadingManager, DepthTexture, DirectionalLight, DoubleSide, DstColorFactor, DynamicDrawUsage, Euler, ExtrudeGeometry, Float32BufferAttribute, FogExp2, FrontSide, Frustum, Group,
  HalfFloatType, HemisphereLight, IcosahedronGeometry, ImageLoader, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LatheGeometry, LineBasicMaterial, LineSegments, LinearEncoding, LinearFilter, LinearMipmapLinearFilter,
  LinearMipMapLinearFilter: LinearMipmapLinearFilter, MathUtils, Matrix3, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshLambertMaterial, MeshStandardMaterial, NearestFilter, NoToneMapping, NormalBlending, Object3D, OctahedronGeometry, OneFactor,
  OneMinusSrcAlphaFactor, OrthographicCamera, /* 182: a sombra macia separada acabou; a comum agora é macia, com a comparação feita pela placa */ PCFSoftShadowMap: PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, Points, PointsMaterial, Quaternion,
  RGBADepthPacking, RGBAFormat, RGBFormat, RGFormat, RedFormat, RepeatWrapping, RingGeometry, Scene, ShaderChunk, ShaderLib, ShaderMaterial, Shape, ShapeGeometry, Skeleton, SkinnedMesh, Sphere, SphereGeometry, SpotLight, Sprite, SpriteMaterial, SrcAlphaFactor, SrcColorFactor,
  Texture, TextureLoader, TorusGeometry, TubeGeometry, UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLCubeRenderTarget, WebGLMultisampleRenderTarget, WebGLRenderTarget, WebGLRenderer, ZeroFactor, sRGBEncoding,
};
globalThis.THREE = THREE;
import { ShaderMaterial } from 'three/src/materials/ShaderMaterial.js';
