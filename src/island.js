// 오키나와 섬 모형. three.js로 그리며 `npm run build`로 island.js를 만든다.
import * as T from "three";
import Delaunator from "delaunator";
export { dive, sky, altaz, STAR } from "./wonder.js";

const X = lon => (lon - 127.95) * 89.5, Z = lat => -(lat - 26.47) * 100;
const pt = ([lat, lon]) => new T.Vector2(X(lon), Z(lat));
const COAST = [[26.872,128.264],[26.846,128.25],[26.81,128.232],[26.775,128.21],[26.745,128.178],[26.715,128.16],[26.69,128.128],[26.665,128.105],[26.64,128.09],[26.628,128.06],[26.645,128.03],[26.662,128.0],[26.685,127.975],[26.69,127.94],[26.705,127.91],[26.70,127.88],[26.675,127.878],[26.65,127.875],[26.63,127.885],[26.615,127.92],[26.60,127.945],[26.59,127.975],[26.57,127.985],[26.545,127.965],[26.535,127.935],[26.515,127.90],[26.51,127.87],[26.505,127.845],[26.49,127.845],[26.475,127.83],[26.45,127.80],[26.447,127.77],[26.43,127.745],[26.442,127.712],[26.415,127.713],[26.39,127.73],[26.36,127.738],[26.335,127.745],[26.31,127.752],[26.285,127.735],[26.265,127.71],[26.24,127.68],[26.215,127.665],[26.20,127.635],[26.17,127.638],[26.14,127.652],[26.105,127.66],[26.08,127.672],[26.082,127.70],[26.11,127.745],[26.13,127.785],[26.155,127.82],[26.175,127.83],[26.185,127.795],[26.21,127.765],[26.245,127.785],[26.28,127.81],[26.30,127.84],[26.295,127.90],[26.33,127.915],[26.35,127.87],[26.385,127.86],[26.42,127.845],[26.435,127.875],[26.445,127.92],[26.435,127.95],[26.465,127.975],[26.49,128.01],[26.525,128.045],[26.53,128.08],[26.56,128.09],[26.59,128.14],[26.63,128.185],[26.67,128.235],[26.72,128.285],[26.76,128.32],[26.80,128.32],[26.845,128.285]].map(pt);
const ISLES = [ // 고우리, 야가지, 이에, 세소코
  [[26.713,128.015],[26.708,128.035],[26.692,128.03],[26.690,128.008],[26.70,128.002]],
  [[26.672,128.005],[26.668,128.045],[26.652,128.045],[26.654,128.01]],
  [[26.728,127.765],[26.735,127.80],[26.72,127.835],[26.705,127.825],[26.703,127.775]],
  [[26.655,127.853],[26.652,127.867],[26.637,127.866],[26.64,127.852]]].map(a => a.map(pt));
const POLY = [COAST, ...ISLES];
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c } return c };
const segd = (p, x, y) => { let m = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(x - a.x - t * dx, y - a.y - t * dy)) } return m };
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242);
const noise = (x, y) => Math.sin(x * .55 + y * .31) * .5 + Math.sin(x * .23 - y * .47 + 2) * .5;
function height(x, y) { // 땅 위면 높이, 바다면 0
  let d = 0; for (const p of POLY) if (inside(p, x, y)) d = Math.max(d, segd(p, x, y));
  if (!d) return 0;
  const north = T.MathUtils.smoothstep(-y, 2, 22), k = T.MathUtils.smoothstep(d, .25, 5);
  let h = .42 + k * (.5 + north * 3.6) * (1 + .35 * noise(x, y));
  const mt = Math.hypot(x - X(127.945), y - Z(26.645)); h += Math.max(0, 1 - mt / 6) * 2 * k;   // 야에다케
  const ta = Math.hypot(x - X(127.80), y - Z(26.715)); h += Math.max(0, 1 - ta / 1.2) * 1.7;    // 이에섬 탓추
  return h;
}
export const PLACES = {
  airport:[26.188,127.652], rent:[26.165,127.672], naha:[26.222,127.694], shuri:[26.205,127.742], chatan:[26.318,127.764],
  mall:[26.335,127.80], yachi:[26.408,127.745], maeda:[26.444,127.768], resort:[26.482,127.853], manza:[26.507,127.858],
  mura:[26.43,127.782], busena:[26.542,127.95], nago:[26.592,127.985], pine:[26.622,127.972], churaumi:[26.69,127.885], bise:[26.702,127.89],
  motobu:[26.655,127.90], kouri:[26.698,128.012]
};
const via = { // 두 곳 사이의 길 모양
  "airport>rent":[], "rent>resort":[[26.22,127.735],[26.30,127.79],[26.38,127.82],[26.43,127.825]], "yachi>manza":[[26.43,127.765],[26.455,127.812],[26.475,127.84]], "shuri>rent":[], "resort>mall":[[26.43,127.825],[26.38,127.82]], "rent>mall":[[26.22,127.735],[26.28,127.78]],
  "mall>resort":[[26.38,127.82],[26.43,127.825]], "resort>manza":[], "manza>resort":[], "resort>maeda":[[26.462,127.822]], "maeda>resort":[[26.462,127.822]],
  "resort>yachi":[[26.455,127.812],[26.43,127.765]], "yachi>resort":[[26.43,127.765],[26.455,127.812]],
  "resort>churaumi":[[26.515,127.905],[26.54,127.965],[26.585,127.995],[26.612,127.95],[26.632,127.905],[26.66,127.895]], "churaumi>bise":[], "bise>motobu":[[26.68,127.905]], "churaumi>motobu":[],
  "motobu>kouri":[[26.655,127.955],[26.645,128.0],[26.655,128.03],[26.67,128.032],[26.682,128.022]], "kouri>resort":[[26.682,128.022],[26.67,128.032],[26.645,128.03],[26.61,128.0],[26.585,127.995],[26.54,127.965],[26.515,127.905]],
  "resort>busena":[[26.515,127.905]], "busena>nago":[], "nago>mura":[[26.54,127.965],[26.515,127.905],[26.482,127.86],[26.455,127.812]], "mura>resort":[[26.455,127.812]],
  "motobu>pine":[[26.632,127.905],[26.612,127.95]], "pine>resort":[[26.585,127.995],[26.54,127.965],[26.515,127.905]],
  "resort>chatan":[[26.455,127.812],[26.42,127.755],[26.37,127.752]], "chatan>naha":[[26.28,127.75],[26.25,127.712]], "mall>naha":[[26.28,127.78],[26.24,127.74]],
  "naha>shuri":[], "shuri>naha":[], "naha>rent":[], "rent>airport":[]
};
const C = { car:0xe6324b, white:0xffffff, red:0xc93a2b, sand:0xf6e3b4 };
const M = {}; const mat = (c, o) => M[c + JSON.stringify(o || "")] ||= new T.MeshStandardMaterial({ color: c, roughness: .8, flatShading: true, ...o });
const mesh = (g, c, x = 0, y = 0, z = 0, o) => { const m = new T.Mesh(g, mat(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m };
const box = (w, h, d, c, x, y, z) => mesh(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z);
const cyl = (a, b, h, n, c, x, y, z) => mesh(new T.CylinderGeometry(a, b, h, n), c, x, y + h / 2, z);
const group = (...m) => { const g = new T.Group(); g.add(...m); return g };
const palm = (x, z, s = 1) => { const g = group(cyl(.05, .09, 1.1, 5, 0x9b7653, 0, 0, 0)); for (let i = 0; i < 6; i++) { const l = mesh(new T.ConeGeometry(.13, .8, 3), 0x2f9e5b); l.position.set(Math.cos(i * 1.047) * .32, 1.08, Math.sin(i * 1.047) * .32); l.rotation.set(Math.sin(i * 1.047) * 1.9, 0, -Math.cos(i * 1.047) * 1.9); g.add(l) } g.position.set(x, 0, z); g.scale.setScalar(s); return g };
const roof = (w, h, d, c, x, y, z) => { const m = mesh(new T.CylinderGeometry(.55, 1, 1, 4), c, x, y + h / 2, z); m.geometry.rotateY(Math.PI / 4); m.scale.set(w * .72, h, d * .72); return m };
function car() {
  const g = group(box(1.5, .34, .78, C.car, 0, .2, 0), box(.82, .32, .68, 0xdff6f7, -.08, .54, 0), box(.86, .07, .72, C.car, -.08, .86, 0), box(1.25, .06, .26, 0xffc53d, -.08, .97, 0));
  for (const a of [-.46, .46]) for (const b of [-.38, .38]) { const w = mesh(new T.CylinderGeometry(.2, .2, .14, 10), 0x1d2b33, a, .2, b); w.rotation.x = Math.PI / 2; g.add(w) }
  return g;
}
function plane() { const b = mesh(new T.CylinderGeometry(.24, .2, 2.6, 8), C.white); b.rotation.z = Math.PI / 2; const n = mesh(new T.ConeGeometry(.24, .5, 8), C.white, 1.55); n.rotation.z = -Math.PI / 2; const w = box(.6, .06, 3, 0xdce8ee, .1, -.05, 0), t = box(.4, .7, .06, C.car, -1.15, .1, 0); return group(b, n, w, t, box(.35, .05, 1, 0xdce8ee, -1.15, .1, 0)) }
let whale;
const LAND = {
  airport: () => group(box(4.6, .06, .8, 0x64757c, -.4, 0, 1.1), box(3.8, .02, .07, C.white, -.4, .07, 1.1), box(2, .55, .7, C.white, 0, 0, -.2), box(2.1, .1, .8, 0x7fc4cf, 0, .55, -.2), cyl(.12, .16, 1.3, 6, C.white, 1.4, 0, -.2), cyl(.3, .2, .3, 8, 0x3c8fa0, 1.4, 1.3, -.2)),
  shuri: () => group(box(3.2, .5, 2.4, 0xd8d2c2, 0, 0, 0), box(2.3, .7, 1.2, C.red, 0, .5, 0), roof(2.9, .4, 1.8, 0x8f2b22, 0, 1.2, 0), box(1.5, .45, .8, C.red, 0, 1.55, 0), roof(2, .5, 1.3, 0x8f2b22, 0, 2, 0), box(.7, .5, .5, 0xffc53d, 0, .5, .72)),
  naha: () => { const g = new T.Group(); for (let i = 0; i < 26; i++) { const x = (i % 6) * .62 - 1.6, z = (i / 6 | 0) * .62 - 1.3; g.add(box(.42, .4 + rnd() * 1.5, .42, [0xffffff, 0xf4f7f8, 0xe7eef0, 0xffd7a8][rnd() * 4 | 0], x, 0, z)) } return g },
  chatan: () => { const g = new T.Group(); [0xff8f6b, 0xffc53d, 0x5cc8c4, 0xf27aa0, 0xffffff, 0x8ecf6b].forEach((c, i) => g.add(box(.7, .7 + (i * 37 % 5) * .22, .7, c, (i % 3) * .85 - .8, 0, (i / 3 | 0) * .9 - .3))); g.add(palm(-1.7, .8), palm(1.6, -.2)); return g },
  mall: () => group(box(2.3, .7, 1.4, 0xf3ede2, 0, 0, 0), roof(1.6, .4, 1.1, 0xa9563c, 0, .7, 0)),
  yachi: () => { const g = new T.Group(); for (let i = 0; i < 5; i++) { const r = mesh(new T.CylinderGeometry(.5, .5, .55, 10, 1, false, 0, Math.PI), 0xc4623f, i * .5 - 1, i * .13 + .05, 0); r.rotation.set(0, 0, Math.PI / 2); g.add(r) } g.add(cyl(.28, .16, .6, 8, 0x2f6fb0, 1.7, 0, .7)); return g },
  maeda: () => { const g = group(mesh(new T.DodecahedronGeometry(1), 0x8d8a78, -.2, .5, .5), mesh(new T.TorusGeometry(.75, .32, 5, 9, Math.PI), 0xa39d86, -.5, .1, -.6), box(1, .05, 1, 0x27d3f0, -.5, .02, -.9)); return g },
  resort: () => group(box(2.7, 1.9, .7, C.white, 0, 0, 0), box(2.2, .5, .65, C.white, 0, 1.9, 0), ...[0, 1, 2].map(i => box(2.5, .12, .74, 0x7fd0d6, 0, .4 + i * .5, 0)), box(1.5, .06, .7, 0x35c6e8, 0, .02, 1.1), palm(-1.6, .9), palm(1.6, .8, 1.2), palm(1.1, 1.6, .8)),
  manza: () => { const g = group(mesh(new T.TorusGeometry(.75, .36, 5, 8, Math.PI * 1.05), 0x9a9680, -.4, .15, 0), box(1.7, 1.15, 1, 0x9a9680, 1, 0, 0), box(1.9, .16, 1.1, 0x6fbf5c, .95, 1.15, 0)); return g },
  mura: () => group(box(1.3, .5, .9, 0xc9a77c, 0, 0, 0), roof(1.8, .6, 1.4, 0xc4553a, 0, .5, 0)),
  busena: () => group(cyl(.2, .2, 1.3, 8, C.white, -1.3, 0, 0), cyl(.42, .42, .4, 10, C.white, -1.3, 1.3, 0), mesh(new T.ConeGeometry(.45, .35, 10), 0x2f8fb8, -1.3, 1.87, 0), box(1.3, .08, .16, C.white, -.55, .7, 0)),
  nago: () => { const g = new T.Group(); for (let i = 0; i < 7; i++) g.add(box(.4, .4 + rnd() * .5, .4, 0xf6f7f4, (i % 4) * .55 - .8, 0, (i / 4 | 0) * .6)); return g },
  pine: () => { const g = group(mesh(new T.IcosahedronGeometry(.6, 1), 0xf5b32c, 0, .6, 0)); g.children[0].scale.y = 1.3; for (let i = 0; i < 6; i++) { const l = mesh(new T.ConeGeometry(.12, .8, 4), 0x3f9a4a, Math.cos(i) * .15, 1.6, Math.sin(i) * .15); l.rotation.set(Math.sin(i) * .5, 0, -Math.cos(i) * .5); g.add(l) } return g },
  churaumi: () => { const g = group(box(4, .3, 2.4, 0xe9edec, 0, 0, 0), box(4, .16, 2.4, C.white, 0, 2.35, 0)); const w = mesh(new T.BoxGeometry(3.6, 2.05, 2), 0x1482c4, 0, 1.32, 0, { transparent: true, opacity: .42, roughness: .1 }); w.castShadow = false; g.add(w);
    whale = new T.Group(); const b = mesh(new T.SphereGeometry(.5, 10, 7), 0x35566b); b.scale.set(1.9, .62, .7); const be = mesh(new T.SphereGeometry(.46, 10, 6), 0xe8f1f3, .05, -.09, 0); be.scale.set(1.8, .5, .66); const t = mesh(new T.ConeGeometry(.3, .8, 3), 0x35566b, -1.05, .08, 0); t.rotation.z = -1.3; t.scale.z = .25; const f = mesh(new T.ConeGeometry(.16, .4, 3), 0x35566b, -.1, .42, 0); f.scale.z = .3; whale.add(b, be, t, f); whale.scale.setScalar(.72); g.add(whale); return g },
  bise: () => { const g = new T.Group(); for (let i = 0; i < 12; i++) g.add(mesh(new T.ConeGeometry(.28, .95, 6), 0x1f7a44, (i % 6) * .42 - 1, .48, i < 6 ? -.38 : .38)); return g },
  kouri: () => group(mesh(new T.DodecahedronGeometry(.45), 0x7fb35f, 0, .3, 0), palm(.6, .3, .8), palm(-.6, .2, .7))
};
const OFF = { airport:[-1.3,0], naha:[-.2,-1.6], shuri:[1.2,-1], chatan:[-1.6,-.2], mall:[1.4,.4], yachi:[-1.6,.6], maeda:[-.3,-1.4], resort:[-2.3,.7], manza:[.5,-1.9], mura:[1.2,1], busena:[-1.2,-.3], nago:[1.1,.9], pine:[1.2,-.4], churaumi:[-1.7,1.9], bise:[.3,-1.2], kouri:[.6,-1.2] };

// 하루의 빛: [시각, 해 색, 해 세기, 하늘빛, 땅빛, 하늘 세기, 바다에 곱할 색, 하늘(안개), 불빛]
const LIGHT = [
  [6, 0xffb98a, 1.7, 0xffe0d0, 0x5a8f9a, 1.15, 0xf0d2d2, 0xffdcc6, .3], [8.5, 0xfff0cf, 2.5, 0xeafcff, 0x4fa89b, 1.6, 0xffffff, 0xd6f4f2, 0], [13, 0xffffff, 2.9, 0xeafcff, 0x4fa89b, 1.7, 0xffffff, 0xbfeef2, 0],
  [16.5, 0xffe0a0, 2.7, 0xfff4e0, 0x5aa08f, 1.45, 0xfff0d8, 0xf8ebcf, 0], [18.4, 0xffa266, 2.3, 0xffd6c4, 0x8078b0, 1.45, 0xd3aacb, 0xffc6a8, .4], [19.5, 0x9a86d8, 1.0, 0xa99ade, 0x33406f, 1.0, 0x7a78b8, 0x6f66a3, 1], [21, 0x9db4ff, .95, 0x6d86d0, 0x18294f, .85, 0x3f5d9c, 0x1b2f5e, 1]
].map(r => r.map((v, i) => [1, 3, 4, 6, 7].includes(i) ? new T.Color(v) : v));
const RAIN = { sun: new T.Color(0xc9d6da), sky: new T.Color(0xa9bdc4), sea: new T.Color(0x9fb6bd) };
export function mount(canvas, layer, { onPick, pad = () => ({ t: 0, b: 0 }) } = {}) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  let dpr = Math.min(devicePixelRatio, 2); R.setPixelRatio(dpr); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const S = new T.Scene(); S.fog = new T.Fog(0x0b7f97, 95, 190);
  const cam = new T.PerspectiveCamera(32, 1, 1, 400);
  const hemi = new T.HemisphereLight(0xeafcff, 0x4fa89b, 1.7); S.add(hemi);
  const sun = new T.DirectionalLight(0xfff0d0, 2.7); sun.position.set(-38, 58, 22); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -56, right: 56, top: 56, bottom: -56, near: 5, far: 190 }); sun.shadow.bias = -.0012; S.add(sun);

  // 땅
  const land = [];
  for (const p of POLY) { for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], n = Math.ceil(a.distanceTo(b) / .9); for (let k = 0; k < n; k++) land.push([a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, .1]) } }
  for (let x = -32; x < 36; x += 1.05) for (let y = -42; y < 42; y += 1.05) { const a = x + (rnd() - .5) * .7, b = y + (rnd() - .5) * .7; if (height(a, b) > .43) land.push([a, b, height(a, b)]) }
  const tri = Delaunator.from(land).triangles, pos = [], col = [], c = new T.Color();
  for (let i = 0; i < tri.length; i += 3) { const v = [tri[i], tri[i + 1], tri[i + 2]].map(n => land[n]), cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cy = (v[0][1] + v[1][1] + v[2][1]) / 3; if (!POLY.some(p => inside(p, cx, cy))) continue;
    const h = (v[0][2] + v[1][2] + v[2][2]) / 3; c.set(h < .34 ? 0xfbeac0 : h < .95 ? 0xa5d876 : h < 2.2 ? 0x63b85a : 0x2f8f55).offsetHSL(0, 0, (rnd() - .5) * .035);
    for (const q of v) { pos.push(q[0], q[2], q[1]); col.push(c.r, c.g, c.b) } }
  const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); lg.setAttribute("color", new T.Float32BufferAttribute(col, 3)); lg.computeVertexNormals();
  const lm = new T.Mesh(lg, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9, side: T.DoubleSide })); lm.castShadow = lm.receiveShadow = true; S.add(lm);

  // 바다: 해안에서 멀수록 깊은 색
  const wg = new T.PlaneGeometry(300, 300, 150, 150); wg.rotateX(-Math.PI / 2); const wp = wg.attributes.position, wc = [], base = [];
  const deep = new T.Color(0x0b7f97), mid = new T.Color(0x18b4bd), sh = new T.Color(0x9cf0e0);
  for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), y = wp.getZ(i); let d = 1e9; if (Math.abs(x) < 50 && Math.abs(y) < 58) for (const p of POLY) d = Math.min(d, inside(p, x, y) ? 0 : segd(p, x, y)); d += noise(x * 1.7, y * 1.7) * .5; base.push(rnd() * 6.28);
    c.copy(sh).lerp(mid, T.MathUtils.smoothstep(d, .3, 3)).lerp(deep, T.MathUtils.smoothstep(d, 2.5, 13)); wc.push(c.r, c.g, c.b) }
  wg.setAttribute("color", new T.Float32BufferAttribute(wc, 3));
  const water = new T.Mesh(wg, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .35, metalness: .05 })); water.receiveShadow = true; S.add(water);

  // 고우리대교
  const A = pt([26.690, 128.018]), B = pt([26.670, 128.032]);
  const len = A.distanceTo(B), br = group(box(len + 1, .12, .5, C.white, 0, .95, 0)); for (let i = 0; i < 6; i++) br.add(box(.12, 1, .4, 0xe4ecec, -len / 2 + i * len / 5, 0, 0));
  br.position.set((A.x + B.x) / 2, 0, (A.y + B.y) / 2); br.rotation.y = -Math.atan2(B.y - A.y, B.x - A.x); S.add(br);

  // 나무와 구름
  const tg = new T.ConeGeometry(.24, .75, 5), trees = new T.InstancedMesh(tg, mat(0x237a48), 260), o = new T.Object3D(); let n = 0;
  while (n < 260) { const x = -28 + rnd() * 62, y = -40 + rnd() * 78, h = height(x, y); if (h > 1.3 || (h > .7 && rnd() < .12)) { o.position.set(x, h + .3, y); o.scale.setScalar(.7 + rnd() * .8); o.updateMatrix(); trees.setMatrixAt(n++, o.matrix) } } trees.castShadow = true; S.add(trees);
  const clouds = [[-34, -14], [24, 14], [32, -34], [-14, -44], [10, 34]].map(([x, z], i) => { const g = new T.Group(); for (let k = 0; k < 4; k++) { const m = mesh(new T.IcosahedronGeometry(1 + rnd(), 1), C.white, k * 1.5 - 2, rnd() * .5, rnd()); m.scale.y = .6; m.receiveShadow = false; g.add(m) } g.position.set(x, 9 + i % 2 * 2, z); S.add(g); return g });

  const W = {}; for (const k in PLACES) { const p = pt(PLACES[k]); W[k] = new T.Vector3(p.x, Math.max(height(p.x, p.y), .5), p.y) }
  for (const k in LAND) { const g = LAND[k](), f = OFF[k] || [0, 0]; g.position.set(W[k].x + f[0], Math.max(.12, height(W[k].x + f[0], W[k].z + f[1]) - .08), W[k].z + f[1]); g.scale.setScalar(1.08); S.add(g) }
  const ap = plane(); S.add(ap); const cr = car(); cr.scale.setScalar(1.05); S.add(cr);
  const ground = (x, z) => { const h = height(x, z); const bd = Math.hypot(x - (A.x + B.x) / 2, z - (A.y + B.y) / 2); return bd < len / 2 + .5 ? Math.max(h, 1.08) : Math.max(h, .3) };

  // 밤 불빛과 비
  const cv = document.createElement("canvas"); cv.width = cv.height = 64; const cx = cv.getContext("2d"), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "#fff"); gr.addColorStop(.25, "#ffe9b0"); gr.addColorStop(1, "#ffb84000"); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const dot = new T.CanvasTexture(cv), lp = []; dot.colorSpace = T.SRGBColorSpace;
  for (const [k, n, r, h] of [["naha", 60, 2, 1.6], ["chatan", 30, 1.5, 1], ["resort", 26, 1.4, 2], ["airport", 22, 2.2, .6], ["shuri", 20, 1.5, 1.8], ["mall", 14, 1.2, .8], ["nago", 14, 1.2, .8], ["churaumi", 16, 2, 1.6], ["mura", 6, .9, .6], ["busena", 6, 1.2, 1.4], ["yachi", 6, 1, .5]]) { const f = OFF[k] || [0, 0], x = W[k].x + f[0], z = W[k].z + f[1], g = height(x, z); for (let i = 0; i < n; i++) lp.push(x + (rnd() - .5) * 2 * r, g + .25 + rnd() * h, z + (rnd() - .5) * 2 * r) }
  for (let i = 0; i < 90; i++) { const a = COAST[(rnd() * COAST.length) | 0]; const x = a.x * .93 + (rnd() - .5) * 3, z = a.y * .95 + (rnd() - .5) * 3, h = height(x, z); if (h > .4 && h < 1.6) lp.push(x, h + .2, z) }
  const lpg = new T.BufferGeometry(); lpg.setAttribute("position", new T.Float32BufferAttribute(lp, 3));
  const lamps = new T.Points(lpg, new T.PointsMaterial({ map: dot, size: .95, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); S.add(lamps);
  const beam = new T.Sprite(new T.SpriteMaterial({ map: dot, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); beam.scale.setScalar(4.5); S.add(beam);
  const RN = 420, rp = new Float32Array(RN * 6), rs = []; for (let i = 0; i < RN; i++) rs.push([(rnd() - .5) * 70, rnd() * 30, (rnd() - .5) * 70, .7 + rnd() * .5]);
  const rg = new T.BufferGeometry(); rg.setAttribute("position", new T.BufferAttribute(rp, 3)); const drops = new T.LineSegments(rg, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })); drops.frustumCulled = false; S.add(drops);

  // 하루의 빛
  let hour = 10, wantHour = 10, wet = 0, wantWet = 0; const L = { sun: new T.Color(), sky: new T.Color(), sea: new T.Color(), a: new T.Color(), b: new T.Color() }, cloudMat = mat(C.white);
  function light() {
    const h = T.MathUtils.clamp(hour, 6, 21); let i = LIGHT.findIndex(r => r[0] >= h); if (i < 1) i = 1; const a = LIGHT[i - 1], b = LIGHT[i], t = (h - a[0]) / (b[0] - a[0]), n = k => a[k] + (b[k] - a[k]) * t, q = wet;
    L.sun.lerpColors(a[1], b[1], t).lerp(RAIN.sun, q * .8); sun.color.copy(L.sun); sun.intensity = n(2) * (1 - q * .62); hemi.color.lerpColors(a[3], b[3], t); hemi.groundColor.lerpColors(a[4], b[4], t); hemi.intensity = n(5) * (1 - q * .12);
    const dim = 1 - n(8) * .55; L.sea.lerpColors(a[6], b[6], t); L.a.copy(RAIN.sea).multiplyScalar(dim); water.material.color.copy(L.sea.lerp(L.a, q * .75)); L.sky.lerpColors(a[7], b[7], t); water.material.emissive.copy(L.sky).multiplyScalar(.3 * T.MathUtils.smoothstep(h, 16.5, 18.4) * (1 - .55 * T.MathUtils.smoothstep(h, 19, 20.5))); L.b.copy(RAIN.sky).multiplyScalar(dim); L.sky.lerp(L.b, q * .85); S.fog.color.copy(L.sky); R.setClearColor(L.sky, 1);
    const p = Math.min(.9, (h - 5) / 15.2), m = T.MathUtils.smoothstep(h, 19, 20.4), an = Math.PI * p; sun.position.set(T.MathUtils.lerp(Math.cos(an) * 62, -26, m), T.MathUtils.lerp(Math.max(17, Math.sin(an) * 64), 56, m), 26);
    const glow = n(8); lamps.material.opacity = glow; beam.material.opacity = glow * .75; drops.material.opacity = q * .5;
  }

  // 하루 동선. at = -1이면 하루 전체를 내려다본다.
  let day = null, u = 0, line = 1, at = -1, mv = null, tube, ghost, labels = [], yaw = 0, turn = 0, fly = 1, el = .8, fresh = true;
  const look = new T.Vector3(), tgt = new T.Vector3(); let dist = 100, tdist = 100, inset = { t: 0, b: 0 }, VW = 1, VH = 1;
  function build(stops, kind) {
    for (const m of [tube, ghost]) if (m) { S.remove(m); m.geometry.dispose() }
    const pts = [], ix = [];
    stops.forEach((s, i) => { if (i) { const a = stops[i - 1].k, b = s.k; if (a === b) { ix.push(pts.length - 1); return } (via[a + ">" + b] || []).forEach(q => pts.push(pt(q))) } pts.push(new T.Vector2(W[s.k].x, W[s.k].z)); ix.push(pts.length - 1) });
    const c2 = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p.x, 0, p.y)), false, "centripetal"), N = 420, P = [];
    for (let i = 0; i <= N; i++) { const q = c2.getPoint(i / N); q.y = ground(q.x, q.z) + .22; P.push(q) }
    for (let r = 0; r < 6; r++) for (let i = 1; i < N; i++) P[i].y = Math.max(P[i].y, (P[i - 1].y + P[i + 1].y) / 2);
    const curve = new T.CatmullRomCurve3(P);
    tube = new T.Mesh(new T.TubeGeometry(curve, 700, .15, 6, false), new T.MeshStandardMaterial({ color: C.car, roughness: .5, emissive: 0xb01838, emissiveIntensity: .4 })); tube.castShadow = true;
    ghost = new T.Mesh(new T.TubeGeometry(curve, 400, .07, 5, false), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 })); S.add(tube, ghost);
    day = { curve, stops, us: ix.map(i => i / Math.max(1, pts.length - 1)), kind };
    const bb = new T.Box3().setFromPoints(P); bb.getCenter(tgt); day.size = bb.getSize(new T.Vector3());
    layer.replaceChildren(); labels = [];
    stops.forEach((s, i) => { const l = labels.find(q => q.k === s.k); if (l) { l.idx.push(i); return } const e = document.createElement("button"); e.type = "button"; e.className = "pin"; e.innerHTML = `<i></i><b>${s.name}</b>`; const n = { k: s.k, e, idx: [i], v: W[s.k] }; e.onclick = () => onPick && onPick(n.idx.find(q => q > at) ?? n.idx[0]); layer.append(e); labels.push(n) });
    labels.forEach(l => { l.all = l.idx.map(q => q + 1).join("·"); l.e.firstChild.textContent = l.all; l.e.setAttribute("aria-label", `${l.all}번 ${l.e.lastChild.textContent}`) }); frame();
  }
  function frame() { if (!day) return; const uh = Math.max(160, VH - inset.t - inset.b), w = Math.max(day.size.x, 9) + 9, h = Math.max(day.size.z, 9) * .85 + 9, f = 2 * Math.tan(cam.fov * Math.PI / 360); tdist = T.MathUtils.clamp(Math.max(h / (f * uh / VH), w / (f * VW / VH)), 42, 170) }
  const place = back => { const q = day.curve.getPoint(Math.min(u, 1)), d = day.curve.getTangent(Math.min(Math.max(u, .001), .999)); if (back) d.negate(); cr.position.copy(q).y += .1; cr.rotation.set(0, -Math.atan2(d.z, d.x), Math.asin(T.MathUtils.clamp(d.y, -.5, .5)) * .7, "YXZ"); beam.position.copy(cr.position).addScaledVector(d, 2.1).y += .35; tube.geometry.setDrawRange(0, Math.floor(line * 700) * 36) };
  const mark = () => { layer.classList.toggle("near", at >= 0); labels.forEach(l => { const on = l.idx.includes(at); l.e.classList.toggle("now", on); l.e.firstChild.textContent = on ? at + 1 : l.all; l.e.tabIndex = at >= 0 && !on ? -1 : 0 }) };
  const size = () => { VW = canvas.clientWidth; VH = canvas.clientHeight; if (!VW || !VH) return; inset = pad(); R.setSize(VW, VH, false); cam.aspect = VW / VH; cam.setViewOffset(VW, VH, 0, (inset.b - inset.t) / 2, VW, VH); cam.updateProjectionMatrix(); frame() };
  new ResizeObserver(size).observe(canvas.parentElement);
  let dx = null; canvas.addEventListener("pointerdown", e => { dx = e.clientX; canvas.setPointerCapture(e.pointerId) }); canvas.addEventListener("pointermove", e => { if (dx !== null) { yaw = T.MathUtils.clamp(yaw - (e.clientX - dx) * .006, -2, 2); dx = e.clientX } }); for (const k of ["pointerup", "pointercancel"]) canvas.addEventListener(k, () => dx = null);
  const v = new T.Vector3(); let vis = false, prev = 0, tt = 0, slow = 0, seen = 0, looping = false; const still = matchMedia("(prefers-reduced-motion: reduce)");
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis && !looping) { prev = 0; looping = true; requestAnimationFrame(tick) } }).observe(canvas);
  function tick(t) {
    if (!vis) { looping = false; return }
    if (document.body.classList.contains("deep")) { prev = 0; requestAnimationFrame(tick); return } // 바닷속이나 별하늘을 보는 동안 쉰다
    const raw = prev ? (t - prev) / 1000 : .016, dt = Math.min(.05, raw), calm = still.matches, ease = k => calm ? 1 : 1 - Math.exp(-dt * k); prev = t; if (!calm) tt += dt;
    if (seen++ > 20 && raw < .5 && raw > .034) { if (++slow === 45 && dpr > 1) { dpr = Math.max(1, dpr * .7); R.setPixelRatio(dpr); size(); slow = 0 } } else if (slow) slow -= .5; // 느린 휴대폰에서는 해상도를 낮춘다
    hour += (wantHour - hour) * ease(1.9); wet += (wantWet - wet) * ease(2); light();
    if (day) {
      let back = false; if (mv) { mv.t = calm ? 1 : Math.min(1, mv.t + dt / mv.d); const e = mv.t < .5 ? 2 * mv.t * mv.t : 1 - (2 - 2 * mv.t) ** 2 / 2; u = mv.a + (mv.b - mv.a) * e; back = mv.b < mv.a; if (mv.t >= 1) mv = null }
      line += ((at < 0 ? 1 : u) - line) * (at < 0 ? ease(2.5) : line > u + .002 ? ease(6) : 1); place(back && mv);
      const near = at >= 0; v.copy(near ? cr.position : tgt); look.lerp(v, fresh ? 1 : ease(near ? 3 : 2)); dist += ((near ? Math.min(tdist, 44) : tdist) - dist) * (fresh ? 1 : ease(1.9)); el += ((near ? .56 : .86) - el) * ease(1.9); turn += ((near ? (at % 2 ? .32 : -.26) : 0) - turn) * ease(1.4); fresh = false;
      if (day.kind === "in" && fly < 1) { const k = fly = calm ? 1 : Math.min(1, fly + dt / 3.2), e = 1 - (1 - k) ** 2; ap.position.set(W.airport.x - 22 * (1 - e) - 1.6, .55 + 12 * (1 - e), W.airport.z + 1.1 - 9 * (1 - e)); ap.rotation.set(0, -.38 * (1 - e), -.2 * (1 - e)) }
      else if (day.kind === "out" && at >= day.stops.length - 1 && !mv && !calm) { fly += dt / 4; const e = Math.min(1, fly) ** 2; ap.position.set(W.airport.x - 1.6 + 5 * fly + 24 * e, .55 + 14 * e, W.airport.z + 1.1 - 12 * e); ap.rotation.set(0, .3 * e, .32 * Math.min(1, fly * 2)); ap.visible = fly < 1.15 }
      else { ap.visible = true; ap.position.set(W.airport.x - 1.6, .55, W.airport.z + 1.1); ap.rotation.set(0, 0, 0); if (day.kind === "out") fly = 0 }
    }
    const ya = yaw + turn; cam.position.set(look.x + Math.sin(ya) * Math.cos(el) * dist, look.y + Math.sin(el) * dist, look.z + Math.cos(ya) * Math.cos(el) * dist); cam.lookAt(look);
    const lo = T.MathUtils.smoothstep(el, .56, .86); S.fog.near = dist * (1.02 + .04 * lo); S.fog.far = dist * (1.95 - .42 * lo);
    if (!calm) { for (let i = 0; i < wp.count; i++) wp.setY(i, Math.sin(tt * (1.1 + wet) + base[i]) * (.07 + wet * .07)); wp.needsUpdate = true; if (whale) { const a = tt * .6; whale.position.set(Math.cos(a) * 1, 1.3 + Math.sin(a * 2) * .15, Math.sin(a) * .5); whale.rotation.y = -a - Math.PI / 2 } clouds.forEach(g => { g.position.x += dt * .35; if (g.position.x > 60) g.position.x = -60 }) }
    clouds.forEach(g => g.visible = at < 0); drops.visible = wet > .02; if (drops.visible) { rs.forEach((r, i) => { if (!calm) { r[1] -= dt * 34 * r[3]; if (r[1] < 0) r[1] += 30 } const x = look.x + r[0], y = r[1], z = look.z + r[2]; rp.set([x, y, z, x + .16, y + 1.5 * r[3], z], i * 6) }); rg.attributes.position.needsUpdate = true }
    R.render(S, cam); if (seen === 2) canvas.classList.add("ready");
    const used = [], top = inset.t, bot = VH - inset.b;
    labels.map(l => { v.copy(l.v); v.y += 2.7; v.project(cam); return { l, x: (v.x + 1) / 2 * VW, y: (1 - v.y) / 2 * VH, p: l.idx.includes(at) ? 1 : 0 } }).sort((a, b) => b.p - a.p || a.y - b.y).forEach(q => { if (at >= 0 && !q.p) return; const bw = q.l.e.offsetWidth / 2 + 3, bh = q.l.e.offsetHeight + 3; q.x = T.MathUtils.clamp(q.x, bw + 4, VW - bw - 4); q.y = T.MathUtils.clamp(q.y, top + bh + 3, bot - 3); let x = q.x, y = q.y; const free = (a, b) => b > top + bh + 2 && b < bot - 2 && a > bw && a < VW - bw && !used.some(r => Math.abs(r.x - a) < r.w + bw && Math.abs(r.y - b) < bh); if (!free(x, y)) { const c = [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1], [0, -2], [0, 2], [2, 0], [-2, 0]].map(([a, b]) => [q.x + a * (bw * 2 + 8), q.y + b * bh]).find(([a, b]) => free(a, b)); if (c) [x, y] = c } used.push({ x, y, w: bw }); q.l.e.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` });
    requestAnimationFrame(tick);
  }
  return {
    setDay(stops, kind, rain) { build(stops, kind); at = -1; u = 0; line = 0; mv = null; yaw = 0; fly = kind === "in" ? 0 : kind === "out" ? 0 : 1; wantHour = Math.max(8.5, Math.min(16, stops[0].h)); if (fresh) hour = wantHour; wantWet = rain ? 1 : 0; mark() },
    go(i) { at = i; yaw = 0; const b = i < 0 ? 0 : day.us[i]; mv = Math.abs(b - u) < .001 ? null : { a: u, b, t: 0, d: T.MathUtils.clamp(Math.abs(b - u) * 5, .7, 2.4) }; if (day.kind === "in") fly = 1; wantHour = i < 0 ? Math.max(8.5, Math.min(16, day.stops[0].h)) : day.stops[i].h; mark() },
    size
  };
}
