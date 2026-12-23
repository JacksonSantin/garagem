// Cena 3D do carro. Eixos em metros: +X frente, +Y cima, +Z lado direito da tela.
// As peças mecânicas vêm do pacote CC0 "Scitizia Parts 64" (public/pecas); o resto é desenhado aqui.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

type V3 = [number, number, number];
const EIXO_D = 1.2;
const EIXO_T = -1.2;
const RAIO = 0.29;
const ROXO = new THREE.Color(0x9b6dff);

/** Vista explodida: abre mais na vertical, porque a tela do celular é alta. */
const AFASTAR: Record<string, V3> = {
  oleo: [0.35, -0.75, 0], filtro_oleo: [0.75, -0.4, 0], motor: [0.35, 0.3, 0], velas: [0.35, 0.85, 0], correia: [0.45, 0.25, 0.75], tensor: [0.6, 0.55, 0.75], poly_v: [0.15, -0.15, 1.05], bomba: [0.75, 0, 0.85],
  filtro_ar: [0.3, 1.3, 0], radiador: [1.05, -0.05, 0], liquido: [0.7, 0.7, -0.3], combustivel: [-0.15, 0.15, 0], filtro_comb: [0.1, 0.05, 0.35],
  coletor: [-0.05, -0.6, 0], catalisador: [-0.25, -0.75, 0], escape: [-0.35, -0.75, 0],
  fluido: [-0.2, 1.1, 0.35], freio_mao: [0, 0.6, 0], direcao: [-0.35, -0.35, 0], barras: [-0.35, -0.6, 0], cambio: [0.35, 0, -0.75],
  embreagem: [0.35, 0.25, -0.38], semieixo: [0, -0.55, 0], homocinetica: [0, -0.35, 0], bateria: [0.25, 1, -0.6], volante: [-0.15, 0.55, 0], airbag: [-0.4, 0.75, 0],
  ar: [-0.35, 0.85, -0.25], filtro_cabine: [-0.05, 1.05, -0.25], palhetas: [0.15, 1.45, 0], lataria: [-0.1, 1.85, 0], portas: [-0.1, 1.85, 0], vidros: [-0.1, 2, 0], luzes: [0, 0.1, 0], lanternas: [-0.25, 0.1, 0],
};
/** Parte de fora do carro: some junto quando se vê por dentro. */
const CASCO = ['lataria', 'portas', 'vidros'];

const metal = (color: number, roughness = 0.45, metalness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const plastico = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.05 });

function malha(geo: THREE.BufferGeometry, mat: THREE.Material, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.rotation.set(...rot);
  return m;
}
const caixa = (s: V3, mat: THREE.Material, pos?: V3, rot?: V3) => malha(new THREE.BoxGeometry(...s), mat, pos, rot);
const cilindro = (r: number, h: number, mat: THREE.Material, pos?: V3, rot?: V3, seg = 24) => malha(new THREE.CylinderGeometry(r, r, h, seg), mat, pos, rot);
const DEITADO: V3 = [Math.PI / 2, 0, 0]; // cilindro com eixo em Z

function forma(pontos: [number, number][]) {
  const s = new THREE.Shape();
  pontos.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

/** Largura do teto em relação à base das janelas: afunila linearmente. */
const CINTURA = 0.93;
const afunilar = (y: number) => 1 - Math.max(0, y - CINTURA) * 0.33;

function extrudar(s: THREE.Shape, largura: number, chanfro: number, afunila = false) {
  const g = new THREE.ExtrudeGeometry(s, { depth: largura - chanfro * 2, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 4, curveSegments: 20 });
  g.translate(0, 0, -(largura - chanfro * 2) / 2);
  if (afunila) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * afunilar(p.getY(i)));
    g.computeVertexNormals();
  }
  return g;
}

function carroceria() {
  const g = new THREE.Group();
  const portas: THREE.Group[] = [];
  const vidros: THREE.Mesh[] = [];
  const pintura = new THREE.MeshPhysicalMaterial({ color: 0xd5d9e2, roughness: 0.32, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
  const vidro = new THREE.MeshPhysicalMaterial({ color: 0x10131b, roughness: 0.08, metalness: 0.2, clearcoat: 1, side: THREE.DoubleSide });
  const preto = plastico(0x17181d);

  const baixo = new THREE.Shape();
  baixo.moveTo(-1.7, 0.24);
  baixo.lineTo(EIXO_T - 0.35, 0.24);
  baixo.absarc(EIXO_T, RAIO, 0.355, Math.PI + 0.14, -0.14, true);
  baixo.lineTo(EIXO_D - 0.35, 0.24);
  baixo.absarc(EIXO_D, RAIO, 0.355, Math.PI + 0.14, -0.14, true);
  baixo.lineTo(1.7, 0.24);
  baixo.quadraticCurveTo(1.78, 0.42, 1.74, 0.62);
  baixo.quadraticCurveTo(1.68, 0.78, 1.42, 0.84);
  baixo.lineTo(0.95, CINTURA);
  baixo.lineTo(-1.66, 0.95);
  baixo.quadraticCurveTo(-1.77, 0.6, -1.7, 0.24);
  g.add(new THREE.Mesh(extrudar(baixo, 1.62, 0.07), pintura));

  const cabine = forma([[0.98, CINTURA - 0.03], [0.42, 1.36], [0.22, 1.43], [-0.2, 1.46], [-1.1, 1.43], [-1.32, 1.36], [-1.6, CINTURA - 0.03]]);
  g.add(new THREE.Mesh(extrudar(cabine, 1.5, 0.045, true), pintura));

  // Vidros laterais: duas faixas por lado, acompanhando a inclinação da cabine.
  const lado = (z: number, pts: [number, number][]) => {
    const geo = new THREE.ShapeGeometry(forma(pts));
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, z * 0.757 * afunilar(p.getY(i)));
    geo.computeVertexNormals();
    vidros.push(new THREE.Mesh(geo, vidro));
  };
  for (const z of [1, -1]) {
    lado(z, [[0.8, 0.98], [0.36, 1.33], [-0.28, 1.38], [-0.28, 0.98]]);
    lado(z, [[-0.35, 0.98], [-0.35, 1.38], [-1.02, 1.36], [-1.2, 1.3], [-1.34, 0.98]]);
  }
  // Para-brisa e vidro traseiro: quadriláteros logo acima da superfície da cabine.
  const quad = (a: [number, number], b: [number, number]) => {
    const n = new THREE.Vector2(a[1] - b[1], b[0] - a[0]).normalize().multiplyScalar(-0.053);
    const w = (y: number) => 0.67 * afunilar(y);
    const [ax, ay, bx, by] = [a[0] + n.x, a[1] + n.y, b[0] + n.x, b[1] + n.y];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([ax, ay, -w(ay), ax, ay, w(ay), bx, by, w(by), bx, by, -w(by)], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    vidros.push(new THREE.Mesh(geo, vidro));
  };
  quad([0.9, 0.99], [0.46, 1.33]);
  quad([-1.36, 1.33], [-1.55, 1.0]);

  for (const z of [1, -1]) {
    g.add(caixa([0.1, 0.09, 0.15], pintura, [0.7, 1.0, z * 0.87]));
    // Vincos, folhas das portas e maçanetas.
    for (const x of [0.78, -0.31, -1.0]) g.add(caixa([0.008, x === -1 ? 0.28 : 0.6, 0.006], preto, [x, x === -1 ? 0.8 : 0.63, z * 0.811]));
    const folhas = new THREE.Group();
    for (const pts of [[[0.77, 0.34], [0.77, 0.92], [-0.3, 0.92], [-0.3, 0.34]], [[-0.32, 0.34], [-0.32, 0.92], [-0.99, 0.92], [-0.99, 0.66], [-0.84, 0.5], [-0.8, 0.34]]] as [number, number][][])
      folhas.add(malha(new THREE.ExtrudeGeometry(forma(pts), { depth: 0.008, bevelEnabled: false }), pintura, [0, 0, z * 0.812 - 0.004]));
    for (const x of [-0.12, -0.8]) folhas.add(caixa([0.13, 0.025, 0.03], preto, [x, 0.84, z * 0.818]));
    folhas.userData.afastar = [0, 0, z * 0.25];
    portas.push(folhas);
  }
  g.add(caixa([0.04, 0.12, 0.95], preto, [1.8, 0.38, 0]));
  g.add(caixa([0.03, 0.03, 0.7], preto, [1.795, 0.62, 0]));
  g.add(caixa([0.02, 0.1, 0.42], plastico(0xf2f2f2), [-1.815, 0.55, 0]));
  return { casco: g, portas, vidros };
}

function roda(): [pneu: THREE.Group, aro: THREE.Group] {
  const pneu = new THREE.Group();
  const g = new THREE.Group();
  const perfil = [[0.19, -0.08], [0.265, -0.088], [0.288, -0.06], [RAIO, 0], [0.288, 0.06], [0.265, 0.088], [0.19, 0.08]].map(([x, y]) => new THREE.Vector2(x, y));
  pneu.add(malha(new THREE.LatheGeometry(perfil, 40), plastico(0x24262d), [0, 0, 0], DEITADO));
  const aro = metal(0xc4c9d4, 0.3, 0.85);
  g.add(malha(new THREE.CylinderGeometry(0.195, 0.195, 0.15, 36, 1, true), metal(0x9aa0ae, 0.4), [0, 0, 0], DEITADO));
  (g.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material.side = THREE.DoubleSide;
  g.add(cilindro(0.05, 0.03, aro, [0, 0, 0.065], DEITADO));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.add(caixa([0.16, 0.045, 0.022], aro, [Math.cos(a) * 0.115, Math.sin(a) * 0.115, 0.062], [0, 0, a]));
  }
  return [pneu, g];
}

/** Copia só parte de um modelo pronto que traz mais de uma peça. `x` e `vertice` são do arquivo original. */
type Corte = (malha: number, vertice: number, x: number) => boolean;
function recortar(o: THREE.Object3D, manter: Corte) {
  const malhas: THREE.Mesh[] = [];
  o.traverse((m) => m instanceof THREE.Mesh && malhas.push(m));
  malhas.forEach((m, n) => {
    const geo = m.geometry.clone();
    const pos = geo.attributes.position;
    const indice = [...geo.index!.array];
    const fica = indice.filter((_, i) => {
      const v = indice[i - (i % 3)];
      return manter(n, v, pos.getX(v));
    });
    if (!fica.length) return m.removeFromParent();
    geo.setIndex(fica);
    // Sem índice, a caixa da peça considera só os vértices que ficaram.
    m.geometry = geo.toNonIndexed();
  });
}

export interface Cena {
  selecionar: (id: string | null) => void;
  filtrar: (ids: string[] | null) => void;
  desmontar: (aberto: boolean) => void;
  /** Cor do estado de cada peça, em hexadecimal; sem cor = aparência natural. */
  colorir: (cores: Record<string, string>) => void;
  lataria: (visivel: boolean) => void;
  destruir: () => void;
}

/** `camada` contém um botão [data-peca] e uma linha [data-linha] por peça; a cena só os posiciona. */
export async function criarCena(tela: HTMLElement, camada: HTMLElement, aoTocar: (id: string | null) => void): Promise<Cena> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Carro em 3D. Arraste para girar e toque em uma peça. As mesmas peças estão na lista abaixo.');

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const luz = new THREE.DirectionalLight(0xfff1e2, 2.2);
  luz.position.set(3, 5, 4);
  cena.add(luz);
  cena.add(malha(new THREE.CircleGeometry(2.3, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.045, depthWrite: false }), [0, 0, 0], [-Math.PI / 2, 0, 0]));

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 40);
  const VISTA = new THREE.Vector3(4.3, 2.5, 5.1);
  const CENTRO = new THREE.Vector3(0, 0.55, 0);
  camera.position.copy(VISTA);
  const orbita = new OrbitControls(camera, canvas);
  orbita.target.copy(CENTRO);
  orbita.enablePan = false;
  orbita.minDistance = 1.1;
  orbita.maxDistance = 13;
  orbita.maxPolarAngle = Math.PI * 0.56;

  const pecas = new Map<string, THREE.Group>();
  const grupo = (id: string) => {
    let g = pecas.get(id);
    if (!g) {
      g = new THREE.Group();
      g.userData.id = id;
      pecas.set(id, g);
      cena.add(g);
    }
    return g;
  };
  const por = (id: string, ...o: THREE.Object3D[]) => grupo(id).add(...o);

  // ── Peças desenhadas ──
  const aluminio = metal(0xa9afbb);
  const escuro = metal(0x3b3f49, 0.55, 0.5);
  por('motor',
    caixa([0.34, 0.3, 0.46], aluminio, [1.22, 0.5, 0.12]),
    caixa([0.3, 0.12, 0.46], metal(0x8a909d), [1.22, 0.71, 0.12]),
    caixa([0.24, 0.05, 0.42], plastico(0x23262e), [1.22, 0.795, 0.12]),
    caixa([0.09, 0.05, 0.4], metal(0x767c89), [1.42, 0.62, 0.12]));
  for (const z of [-0.02, 0.12, 0.26]) por('velas', cilindro(0.022, 0.1, plastico(0xfa7d1e), [1.22, 0.86, z]), cilindro(0.012, 0.05, metal(0xf0f0f0, 0.2), [1.22, 0.93, z]));
  const borracha = plastico(0x111216);
  for (const [x, y, r] of [[1.22, 0.42, 0.075], [1.16, 0.7, 0.06]] as V3[]) por('correia', cilindro(r, 0.035, aluminio, [x, y, 0.385], DEITADO));
  por('tensor', cilindro(0.045, 0.035, aluminio, [1.32, 0.68, 0.385], DEITADO), cilindro(0.016, 0.06, escuro, [1.32, 0.68, 0.385], DEITADO));
  const volta = new THREE.CatmullRomCurve3([[1.3, 0.4], [1.22, 0.34], [1.14, 0.42], [1.095, 0.7], [1.16, 0.765], [1.32, 0.73], [1.37, 0.68]].map(([x, y]) => new THREE.Vector3(x, y, 0.385)), true);
  const fita = new THREE.TubeGeometry(volta, 60, 0.014, 6, true);
  por('correia', malha(fita, borracha));
  const voltaPoly = new THREE.CatmullRomCurve3([[1.22, 0.33], [1.14, 0.4], [1.2, 0.49], [1.4, 0.45], [1.48, 0.38], [1.42, 0.31]].map(([x, y]) => new THREE.Vector3(x, y, 0.43)), true);
  por('poly_v', malha(new THREE.TubeGeometry(voltaPoly, 60, 0.016, 6, true), borracha), cilindro(0.06, 0.03, aluminio, [1.22, 0.41, 0.43], DEITADO), cilindro(0.05, 0.03, aluminio, [1.42, 0.38, 0.43], DEITADO));
  por('filtro_oleo', cilindro(0.045, 0.1, plastico(0xf0b429), [1.44, 0.36, 0.08]), cilindro(0.03, 0.02, escuro, [1.44, 0.42, 0.08]));
  por('liquido', caixa([0.12, 0.12, 0.14], new THREE.MeshStandardMaterial({ color: 0xf08fb8, roughness: 0.4 }), [1.4, 0.74, -0.33]), cilindro(0.03, 0.03, plastico(0x15161a), [1.4, 0.815, -0.33]));
  por('bomba', cilindro(0.055, 0.09, metal(0x6f8fb5), [1.38, 0.5, 0.36], DEITADO), cilindro(0.028, 0.12, metal(0x5c7899), [1.44, 0.5, 0.33], [0, 0, Math.PI / 2]));
  por('fluido', caixa([0.11, 0.08, 0.13], new THREE.MeshStandardMaterial({ color: 0xf0dfa0, roughness: 0.4 }), [0.93, 0.83, 0.46]), cilindro(0.032, 0.03, plastico(0x15161a), [0.93, 0.885, 0.46]), cilindro(0.1, 0.05, escuro, [0.82, 0.8, 0.46], [0, 0, Math.PI / 2]));
  por('bateria', caixa([0.18, 0.17, 0.24], plastico(0x20242e), [1.12, 0.72, -0.5]), caixa([0.185, 0.03, 0.245], plastico(0x3f6fd8), [1.12, 0.79, -0.5]), cilindro(0.015, 0.035, metal(0xe05548), [1.12, 0.82, -0.42]), cilindro(0.015, 0.035, metal(0xd7dae0), [1.12, 0.82, -0.58]));
  por('combustivel', malha(new THREE.CapsuleGeometry(0.13, 0.6, 6, 20), metal(0x555b69, 0.6, 0.4), [-0.78, 0.36, 0], DEITADO));
  por('filtro_comb', cilindro(0.035, 0.16, metal(0xd9dce3, 0.25), [-0.52, 0.3, 0.42], [0, 0, Math.PI / 2]));
  const ferrugem = metal(0x8d6f5c, 0.6, 0.6);
  por('catalisador', cilindro(0.025, 1.15, ferrugem, [0.32, 0.2, -0.12], [0, 0, Math.PI / 2]), malha(new THREE.CapsuleGeometry(0.06, 0.16, 6, 16), ferrugem, [0.62, 0.2, -0.12], [0, 0, Math.PI / 2]));
  por('direcao', cilindro(0.028, 0.75, escuro, [0.98, 0.36, 0], DEITADO), cilindro(0.012, 0.75, aluminio, [0.75, 0.62, 0.36], [0, 0, 0.75]));
  por('barras', cilindro(0.014, 1.25, aluminio, [0.98, 0.36, 0], DEITADO), ...[0.62, -0.62].map((z) => malha(new THREE.SphereGeometry(0.026, 16, 12), escuro, [0.98, 0.36, z])));
  const eixoVolante: V3 = [0, -Math.PI / 2, 0];
  por('volante', malha(new THREE.TorusGeometry(0.17, 0.016, 10, 36), plastico(0x2c2f38), [0.42, 0.93, 0.36], eixoVolante), cilindro(0.06, 0.05, plastico(0x3a3e49), [0.43, 0.93, 0.36], [0, 0, Math.PI / 2]), caixa([0.02, 0.03, 0.32], plastico(0x3a3e49), [0.42, 0.93, 0.36]));
  por('airbag', cilindro(0.055, 0.03, plastico(0x767d8c), [0.39, 0.93, 0.36], [0, 0, Math.PI / 2]));
  por('ar', cilindro(0.06, 0.13, aluminio, [1.42, 0.38, 0.3], DEITADO), caixa([0.14, 0.18, 0.28], plastico(0x2b303b), [0.69, 0.72, -0.2]));
  por('filtro_cabine', caixa([0.05, 0.16, 0.24], plastico(0xe6e9ef), [0.8, 0.72, -0.2]));
  for (const z of [0.05, -0.5]) por('palhetas', caixa([0.015, 0.012, 0.5], borracha, [0.93, 1.03, z + 0.2], [0.12, 0, 0]));
  const lente = new THREE.MeshPhysicalMaterial({ color: 0xfff3d6, emissive: 0xffd58a, emissiveIntensity: 0.35, roughness: 0.1, clearcoat: 1 });
  const lanterna = new THREE.MeshPhysicalMaterial({ color: 0xd8322c, emissive: 0x9c120d, emissiveIntensity: 0.5, roughness: 0.2, clearcoat: 1 });
  for (const z of [0.6, -0.6]) {
    const farol = malha(new THREE.SphereGeometry(0.11, 24, 16), lente, [1.7, 0.66, z]);
    farol.scale.set(0.75, 0.8, 1.25);
    por('luzes', farol);
    por('lanternas', caixa([0.06, 0.3, 0.1], lanterna, [-1.76, 0.76, z * 1.12]));
  }
  for (const x of [EIXO_D, EIXO_T])
    for (const z of [0.72, -0.72]) {
      roda().forEach((r, aro) => {
        r.position.set(x, RAIO, z);
        if (z < 0) r.rotation.y = Math.PI;
        r.userData.afastar = [0, 0, Math.sign(z) * (aro ? 1 : 0.7)];
        por(aro ? 'rodas' : 'pneus', r);
      });
    }
  for (const z of [0.6, -0.6]) {
    const t = cilindro(0.125, 0.075, escuro, [EIXO_T, RAIO, z], DEITADO, 32);
    t.userData.afastar = [0, 0, Math.sign(z) * 0.4];
    por('tambores', t);
    const lonas = new THREE.Group();
    for (const a of [0.25, Math.PI + 0.25]) lonas.add(malha(new THREE.TorusGeometry(0.095, 0.016, 8, 20, 2.6), plastico(0xb08a5a), [0, 0, 0], [0, 0, a]));
    lonas.position.set(EIXO_T, RAIO, z * 0.95);
    lonas.userData.afastar = [0, 0, Math.sign(z) * 0.15];
    por('freio_t', lonas);
    // Triângulo com a ponta para a roda.
    const bandeja = malha(new THREE.ExtrudeGeometry(forma([[0, z * 0.33], [-0.16, -z * 0.25], [0.12, -z * 0.25]]), { depth: 0.02, bevelSize: 0.008, bevelThickness: 0.006 }), escuro, [EIXO_D, 0.22, z * 0.65], DEITADO);
    bandeja.userData.afastar = [0, -0.15, Math.sign(z) * 0.15];
    por('bandejas', bandeja);
  }
  por('eixo_t', cilindro(0.035, 1.15, escuro, [EIXO_T + 0.08, 0.28, 0], DEITADO));
  const { casco, portas, vidros } = carroceria();
  por('lataria', casco);
  por('portas', ...portas);
  por('vidros', ...vidros);
  // Peças espalhadas: o número aponta para uma unidade, não para o vazio entre elas.
  for (const id of ['luzes', 'lanternas', 'ar', 'direcao', 'vidros']) for (const o of grupo(id).children) o.userData.afastar = [0, 0, 0];

  // ── Peças prontas (CC0): nome, posição da base, giro, escala, afastamento, corte ──
  const loader = new GLTFLoader();
  const glb = async (nome: string) => {
    const { scene } = await loader.loadAsync(`./pecas/${nome}.glb`);
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      // O pacote é quase preto; clareia para aparecer no fundo escuro.
      const m = o.material as THREE.MeshStandardMaterial;
      m.color.setScalar(1.8);
      m.roughness = 0.5;
      m.metalness = 0.25;
    });
    return scene;
  };
  const LADO = Math.PI / 2;
  const PINCA = 338; // no arquivo do disco, os vértices da pinça começam aqui
  const prontas: [string, string, V3, V3, number | V3, V3?, Corte?][] = [
    ['oleo', 'oil_pan', [1.22, 0.21, 0.12], [0, LADO, 0], [0.9, 0.95, 1.05]],
    ['filtro_ar', 'air_filter', [1.02, 0.84, 0.05], [0, LADO, 0], 0.62],
    ['radiador', 'radiator', [1.6, 0.28, 0], [0, LADO, 0], 0.95],
    ['coletor', 'exhaust_header', [1.0, 0.32, 0.1], [0, LADO, 0], 0.85],
    ['escape', 'exhaust_system', [-1.2, 0.13, -0.42], [0, 0, 0], 0.85],
    ['cambio', 'gearbox', [1.2, 0.24, -0.36], [0, 0, 0], 0.62],
    ['embreagem', 'clutch', [1.22, 0.46, -0.125], DEITADO, 0.95],
    ['semieixo', 'driveshafts_cv_joints', [1.2, RAIO - 0.06, 0], [0, LADO, 0], [1.36, 1, 1], undefined, (m) => m === 0],
    ['freio_mao', 'handbrake', [-0.15, 0.4, 0], [0, LADO, 0], 0.6],
  ];
  for (const z of [1, -1]) {
    prontas.push(
      ['homocinetica', 'driveshafts_cv_joints', [1.2, RAIO - 0.06, 0], [0, LADO, 0], [1.36, 1, 1], [0, 0, 0], (m, _v, x) => m === 1 && x * z < 0],
      ['discos', 'brake_discs_calipers', [EIXO_D, RAIO - 0.13, z * 0.63], [0, z * LADO, 0], 0.95, [0, 0, z * 0.4], (_m, v) => v < PINCA],
      ['pincas', 'brake_discs_calipers', [EIXO_D, RAIO - 0.13, z * 0.63], [0, z * LADO, 0], 0.95, [-0.05, 0.25, z * 0.4], (_m, v) => v >= PINCA],
      ['freio_d', 'brake_pads', [EIXO_D + 0.02, RAIO + 0.07, z * 0.6], [0, 0, 0], 0.7, [0.12, 0.2, z * 0.3]],
      ['susp_d', 'shock_absorbers', [EIXO_D - 0.02, 0.32, z * 0.5], [z * -0.12, 0, 0], [1.4, 1, 1.4], [0, 0.35, z * 0.25]],
      ['molas_d', 'springs', [EIXO_D - 0.02, 0.52, z * 0.48], [z * -0.12, 0, 0], 1, [0, 0.55, z * 0.25]],
      ['susp_t', 'shock_absorbers', [EIXO_T - 0.12, 0.28, z * 0.5], [0, 0, 0], [1.4, 0.95, 1.4], [-0.15, 0.3, z * 0.25]],
      ['molas_t', 'springs', [EIXO_T + 0.08, 0.31, z * 0.46], [0, 0, 0], 0.9, [0.05, 0.4, z * 0.25]],
    );
  }
  const cache = new Map<string, Promise<THREE.Group>>();
  try {
    await Promise.all(
      prontas.map(async ([id, nome, pos, rot, escala, afastar, corte]) => {
        if (!cache.has(nome)) cache.set(nome, glb(nome));
        const o = (await cache.get(nome)!).clone();
        if (corte) recortar(o, corte);
        o.position.set(...pos);
        o.rotation.set(...rot);
        if (typeof escala === 'number') o.scale.setScalar(escala);
        else o.scale.set(...escala);
        o.userData.afastar = afastar;
        por(id, o);
      }),
    );
  } catch (e) {
    orbita.dispose();
    renderer.dispose();
    throw e;
  }

  // Cada peça ganha materiais próprios, para destacar uma sem afetar as outras.
  const materiais = new Map<string, THREE.MeshStandardMaterial[]>();
  for (const [id, g] of pecas) {
    const trocas = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const antigo = o.material as THREE.MeshStandardMaterial;
      if (!trocas.has(antigo)) {
        const novo = antigo.clone();
        novo.userData = { cor: novo.color.clone(), emissive: novo.emissive.clone(), intensidade: novo.emissiveIntensity };
        trocas.set(antigo, novo);
      }
      o.material = trocas.get(antigo)!;
    });
    materiais.set(id, [...trocas.values()]);
    for (const o of g.children) o.userData.base = o.position.clone();
  }

  // ── Estado e animação ──
  let selecionada: string | null = null;
  let filtro: string[] | null = null;
  let mostrarLataria = false;
  let abertura = 0;
  let aberturaAlvo = 0;
  let foco: { alvo: THREE.Vector3; dist: number } | null = null;
  let quadro = 0;
  let vivo = true;

  const opacidade = (id: string) => {
    if (id === selecionada) return 1;
    if (CASCO.includes(id)) return mostrarLataria && !selecionada && !filtro ? 1 : 0.1;
    if (selecionada) return 0.16;
    return !filtro || filtro.includes(id) ? 1 : 0.1;
  };

  let cores: Record<string, string> = {};
  const tinta = new THREE.Color();
  const pintar = () => {
    for (const [id, mats] of materiais) {
      const op = opacidade(id);
      for (const m of mats) {
        m.transparent = op < 1;
        m.opacity = op;
        m.depthWrite = op === 1;
        const destaque = id === selecionada;
        const cor = cores[id];
        m.color.copy(m.userData.cor);
        if (destaque && !cor) m.color.lerp(ROXO, 0.7);
        else if (cor && !CASCO.includes(id)) m.color.lerp(tinta.set(cor), 0.72);
        m.emissive.copy(destaque || cor ? tinta.set(cor ?? '#9b6dff') : m.userData.emissive);
        m.emissiveIntensity = destaque ? 0.4 : cor ? 0.14 : m.userData.intensidade;
        m.needsUpdate = true;
      }
    }
  };

  const posicionar = () => {
    for (const [id, g] of pecas) {
      const [x, y, z] = AFASTAR[id] ?? [0, 0, 0];
      g.position.set(x, y, z).multiplyScalar(abertura);
      for (const o of g.children) {
        const a = o.userData.afastar as V3 | undefined;
        if (a) o.position.copy(o.userData.base).addScaledVector(new THREE.Vector3(...a), abertura);
      }
    }
  };

  const enquadrar = () => {
    if (!selecionada) {
      foco = { alvo: CENTRO.clone().setY(CENTRO.y + aberturaAlvo * 0.42), dist: distanciaTotal() };
      return;
    }
    const g = pecas.get(selecionada)!;
    const antes = abertura;
    abertura = aberturaAlvo;
    posicionar();
    const caixa3 = new THREE.Box3().setFromObject(g);
    abertura = antes;
    posicionar();
    const raio = caixa3.getSize(new THREE.Vector3()).length() / 2;
    foco = { alvo: caixa3.getCenter(new THREE.Vector3()), dist: Math.min(distanciaTotal(), Math.max(1.9, raio * 4.2)) };
  };
  // Em tela estreita o carro inteiro só cabe com a câmera mais longe.
  const distanciaTotal = () => (5.4 + aberturaAlvo * 2.6) * Math.max(1, 1.42 / camera.aspect);

  // Números nas margens, ligados por uma linha ao centro da peça, como em um desenho técnico.
  const caixaPeca = new THREE.Box3();
  const ponto = new THREE.Vector3();
  const numerar = () => {
    const mostrar = abertura > 0.6 && !selecionada;
    camada.style.opacity = mostrar ? '1' : '0';
    camada.style.visibility = mostrar ? 'visible' : 'hidden';
    if (!mostrar) return;
    const { clientWidth: w, clientHeight: h } = tela;
    const itens = [...camada.querySelectorAll<HTMLElement>('[data-peca]')].map((botao) => {
      const id = botao.dataset.peca!;
      const g = pecas.get(id)!;
      // Peças repetidas (rodas, freios) apontam para a unidade mais próxima da câmera.
      let alvo: THREE.Object3D = g;
      if (g.children[0]?.userData.afastar) alvo = g.children.reduce((a, o) => (o.position.distanceTo(camera.position) < a.position.distanceTo(camera.position) ? o : a));
      caixaPeca.setFromObject(alvo).getCenter(ponto).project(camera);
      return { id, botao, x: ((ponto.x + 1) / 2) * w, y: ((1 - ponto.y) / 2) * h };
    });
    itens.sort((a, b) => a.x - b.x);
    const meio = Math.ceil(itens.length / 2);
    [itens.slice(0, meio), itens.slice(meio)].forEach((lado, direita) => {
      lado.sort((a, b) => a.y - b.y);
      const passoY = (h - 24) / Math.max(lado.length, 1);
      lado.forEach((it, i) => {
        // Muitos números: duas colunas alternadas para não se sobreporem.
        const recuo = passoY < 30 && i % 2 ? 52 : 20;
        const x = direita ? w - recuo : recuo;
        const y = 12 + passoY * (i + 0.5);
        it.botao.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        const linha = camada.querySelector(`[data-linha="${it.id}"]`)!;
        for (const [k, v] of Object.entries({ x1: x + (direita ? -13 : 13), y1: y, x2: it.x, y2: it.y })) linha.setAttribute(k, v.toFixed(1));
      });
    });
  };

  const pedir = () => {
    if (!quadro && vivo) quadro = requestAnimationFrame(passo);
  };
  function passo() {
    quadro = 0;
    let animando = false;
    if (Math.abs(abertura - aberturaAlvo) > 0.002) {
      abertura += (aberturaAlvo - abertura) * 0.1;
      animando = true;
    } else abertura = aberturaAlvo;
    posicionar();
    if (foco) {
      const dir = camera.position.clone().sub(orbita.target);
      const d = dir.length();
      orbita.target.lerp(foco.alvo, 0.14);
      camera.position.copy(orbita.target).add(dir.setLength(d + (foco.dist - d) * 0.14));
      if (orbita.target.distanceTo(foco.alvo) < 0.005 && Math.abs(d - foco.dist) < 0.01) foco = null;
      else animando = true;
    }
    orbita.update();
    renderer.render(cena, camera);
    numerar();
    if (animando) pedir();
  }
  orbita.addEventListener('start', () => (foco = null));
  orbita.addEventListener('change', pedir);

  // ── Toque: só conta se o dedo não arrastou ──
  const raio = new THREE.Raycaster();
  let inicio: [number, number] | null = null;
  canvas.addEventListener('pointerdown', (e) => (inicio = e.isPrimary ? [e.clientX, e.clientY] : null));
  canvas.addEventListener('pointerup', (e) => {
    if (!inicio || Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) > 8) return;
    const r = canvas.getBoundingClientRect();
    const tocaveis = [...pecas].filter(([id]) => (CASCO.includes(id) ? opacidade(id) === 1 : !filtro || filtro.includes(id))).map(([, g]) => g);
    let o: THREE.Object3D | null = null;
    // O dedo é grosso: se errar por pouco, procura em volta do ponto tocado.
    for (const folga of [0, 10, 20])
      for (let i = 0; i < (folga ? 8 : 1) && !o; i++) {
        const x = e.clientX - r.left + Math.cos((i * Math.PI) / 4) * folga;
        const y = e.clientY - r.top + Math.sin((i * Math.PI) / 4) * folga;
        raio.setFromCamera(new THREE.Vector2((x / r.width) * 2 - 1, 1 - (y / r.height) * 2), camera);
        o = raio.intersectObjects(tocaveis)[0]?.object ?? null;
      }
    while (o && !o.userData.id) o = o.parent;
    aoTocar(o ? (o.userData.id as string) : null);
  });

  const ajustar = () => {
    const { clientWidth: w, clientHeight: h } = tela;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    enquadrar();
    pedir();
  };
  const observador = new ResizeObserver(ajustar);
  tela.appendChild(canvas);
  observador.observe(tela);
  pintar();
  ajustar();

  return {
    selecionar(id) {
      selecionada = id;
      pintar();
      enquadrar();
      pedir();
    },
    filtrar(ids) {
      filtro = ids;
      pintar();
      pedir();
    },
    colorir(novas) {
      cores = novas;
      pintar();
      pedir();
    },
    desmontar(aberto) {
      aberturaAlvo = aberto ? 1 : 0;
      enquadrar();
      pedir();
    },
    lataria(v) {
      mostrarLataria = v;
      pintar();
      pedir();
    },
    destruir() {
      vivo = false;
      cancelAnimationFrame(quadro);
      observador.disconnect();
      orbita.dispose();
      cena.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        const m = o.material as THREE.MeshStandardMaterial;
        m.map?.dispose();
        m.dispose();
      });
      cena.environment?.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
