// 섬 아래(바닷속)와 섬 위(그날 밤 별하늘). island.js에 함께 묶인다.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import SKY from "./sky.json";

const calm = matchMedia("(prefers-reduced-motion: reduce)"), ss = T.MathUtils.smoothstep, PI = Math.PI;
const seed = n => () => (n = (n * 16807) % 2147483647) / 2147483647;

/* 둘러보기: 끌면 고개를 돌리고, 짧게 누르면 onTap */
function stage(canvas, fov, onTap, pad = () => [0, 0]) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); let dpr = Math.min(devicePixelRatio || 1, 1.75); R.setPixelRatio(dpr);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(fov, 1, .05, 400); cam.rotation.order = "YXZ";
  const g = { R, S, cam, yaw: 0, pitch: 0, vy: 0, vp: 0, drag: false, idle: 0, W: 1, H: 1, on: true, t: 0, lim: [-1, 1], aim: null };
  const size = () => { const [, py] = pad(); g.bot = canvas.clientHeight - (py ? py * 2 + 66 : 0); g.W = canvas.clientWidth; g.H = canvas.clientHeight; if (!g.W || !g.H) return; R.setSize(g.W, g.H, false); cam.aspect = g.W / g.H; cam.fov = g.W > g.H ? fov * .8 : fov; if (g.fov) cam.fov = g.fov; cam.setViewOffset(g.W, g.H, ...pad(), g.W, g.H); cam.updateProjectionMatrix(); g.k = 2 * Math.tan(cam.fov * PI / 360) / g.H };
  g.fit = size; const ro = new ResizeObserver(size); ro.observe(canvas); size();
  let px, py, sx, sy, mv;
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); px = sx = e.clientX; py = sy = e.clientY; mv = 0; g.drag = true; g.aim = null; g.vy = g.vp = 0 };
  canvas.onpointermove = e => { if (!g.drag) return; const dx = (e.clientX - px) * g.k, dy = (e.clientY - py) * g.k; px = e.clientX; py = e.clientY; mv = Math.max(mv, Math.hypot(px - sx, py - sy)); g.yaw += dx; g.pitch += dy; g.vy = dx; g.vp = dy; g.idle = 0 };
  canvas.onpointerup = canvas.onpointercancel = e => { if (!g.drag) return; g.drag = false; if (mv < 8 && e.type === "pointerup") onTap(e.clientX - canvas.getBoundingClientRect().left, e.clientY - canvas.getBoundingClientRect().top) };
  g.run = step => { let prev = 0, slow = 0, n = 0; const f = t => { if (!g.on) return; const raw = prev ? (t - prev) / 1000 : .016, dt = Math.min(.05, raw); prev = t; g.t += calm.matches ? 0 : dt; g.idle += dt;
    if (n++ > 20 && raw < .5 && raw > .036) { if (++slow === 40 && dpr > .8) { dpr *= .75; R.setPixelRatio(dpr); size(); slow = 0 } } else if (slow) slow -= .5;
    if (g.aim) { const k = calm.matches ? 1 : 1 - Math.exp(-dt * 3), [y, p] = g.aim(); let d = (y - g.yaw) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; g.yaw += d * k; g.pitch += (p - g.pitch) * k } else if (!g.drag) { g.yaw += g.vy; g.pitch += g.vp; g.vy *= .93; g.vp *= .93 }
    g.pitch = T.MathUtils.clamp(g.pitch, ...g.lim); if (g.fov) { const f = cam.fov + (g.fov - cam.fov) * (calm.matches ? 1 : 1 - Math.exp(-dt * 2.2)); if (Math.abs(f - cam.fov) > .01) { cam.fov = f; cam.updateProjectionMatrix(); g.k = 2 * Math.tan(f * PI / 360) / g.H } } step(dt); cam.updateMatrixWorld(); R.render(S, cam); if (n === 2) canvas.classList.add("ready"); requestAnimationFrame(f) }; requestAnimationFrame(f) };
  g.stop = () => { g.on = false; ro.disconnect(); canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = canvas.onpointercancel = null; S.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => m.dispose()) }); R.dispose(); R.forceContextLoss() };
  const v = new T.Vector3(); g.screen = p => { v.copy(p).project(cam); return v.z > 1 ? null : [(v.x + 1) / 2 * g.W, (1 - v.y) / 2 * g.H] };
  return g;
}

/* ---------- 바닷속 ---------- */
const PAT = { // 물고기 무늬. p는 몸길이를 1로 본 자리(머리가 +x)
  clown: `c=vec3(1.,.42,.06);float b=min(abs(p.x-.2),min(abs(p.x+.03),abs(p.x+.3)));c=mix(vec3(.05),c,smoothstep(.05,.062,b));c=mix(vec3(1.),c,smoothstep(.034,.046,b));`,
  bars: `c=mix(vec3(.93,.95,.72),vec3(.75,.93,.9),smoothstep(.1,-.12,p.y));float b=abs(fract(p.x*6.2+.3)-.5);c=mix(vec3(.06,.08,.12),c,smoothstep(.13,.2,b));`,
  parrot: `vec2 q=p.xy*vec2(17.,17.);q.x+=step(1.,mod(q.y,2.))*.5;float s=length(fract(q)-.5);c=mix(vec3(.05,.62,.66),vec3(.98,.45,.6),smoothstep(.34,.5,s)*.75);c=mix(c,vec3(.98,.72,.3),smoothstep(.34,.4,p.x));`,
  damsel: `c=mix(vec3(.02,.2,.95),vec3(.15,.55,1.),smoothstep(-.2,.2,p.y));`,
  bat: `c=vec3(.8,.83,.8);float b=min(abs(p.x-.3),abs(p.x-.08));c=mix(vec3(.16,.15,.14),c,smoothstep(.03,.06,b));c=mix(c,vec3(.35,.32,.28),smoothstep(.33,.6,abs(p.y)));`,
  butter: `c=vec3(1.,.82,.1);c=mix(vec3(1.),c,smoothstep(-.1,.25,p.y-p.x*.5+.1));float l=abs(fract((p.x+p.y)*9.)-.5);c*=mix(.72,1.,smoothstep(.05,.16,l));c=mix(vec3(.05),c,smoothstep(.03,.05,abs(p.x-.3)));`,
  shark: `float top=smoothstep(-.045,.005,p.y);vec3 d=vec3(.1,.24,.36);vec2 q=vec2(p.x*30.,atan(p.y+.02,abs(p.z)+.0001)*5.5);float s=length(fract(q)-.5),big=smoothstep(.27,.19,s);float ln=smoothstep(.44,.49,abs(fract(q.x)-.5))*.35;d=mix(d,vec3(.82,.93,.96),max(big*.95,ln));c=mix(vec3(1.,1.05,1.06),d,top);`,
  tuna: `c=mix(vec3(.86,.91,.95),vec3(.05,.13,.33),smoothstep(-.02,.05,p.y));c=mix(c,vec3(1.,.8,.1),smoothstep(.12,.15,abs(p.y))*step(-.42,p.x));`,
  turtle: `vec2 q=p.xz*vec2(4.6,5.2);q.x+=step(1.,mod(q.y,2.))*.5;vec2 f=abs(fract(q)-.5);float e=max(f.x,f.y);c=mix(vec3(.36,.3,.14),vec3(.72,.62,.34),smoothstep(.38,.47,e));c=mix(vec3(.9,.86,.62),c,step(-.02,p.y));`
};
const CAUS = `float caus(vec2 p,float t){float v=0.,a=1.;for(int i=0;i<3;i++){p=mat2(.8,-.6,.6,.8)*p*1.45+vec2(t*.21,-t*.17);v+=a*abs(sin(p.x+sin(p.y*1.3+t*.8))+cos(p.y+cos(p.x*1.1-t*.6)))*.5;a*=.62;}return pow(clamp(1.-v*.72,0.,1.),3.);}`;
function wet(U, { pat, eye = 0, swim = 0, freq = 5, speed = 7, color = 0xffffff, caus = 1, flap = 0, ...o } = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness: .62, side: T.DoubleSide, flatShading: !pat, ...o });
  m.onBeforeCompile = s => { s.uniforms.uT = U.t;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;varying vec3 vP;varying vec3 vWp;").replace("#include <begin_vertex>", `#include <begin_vertex>
      vP=position; float ph=0.;
      #ifdef USE_INSTANCING
      ph=instanceMatrix[3].x*3.+instanceMatrix[3].y*5.;
      #endif
      ${swim ? `float w=.5-position.x;transformed.z+=sin(position.x*${freq.toFixed(1)}+uT*${speed.toFixed(1)}+ph)*w*w*${swim.toFixed(3)};` : ""}
      ${flap ? `float q=abs(position.z);transformed.y+=sin(uT*1.5-q*1.5)*pow(q,1.7)*${flap.toFixed(2)};` : ""}`).replace("#include <project_vertex>", `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vWp=(modelMatrix*wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uT;varying vec3 vP;varying vec3 vWp;" + CAUS)
      .replace("#include <color_fragment>", `#include <color_fragment>
      ${pat ? `{vec3 p=vP,c=vec3(1.);${PAT[pat]}${eye ? `float e=length(p.xy-vec2(${eye.map(v => v.toFixed(3)).join()}));c=mix(vec3(1.),c,smoothstep(${(eye.r || .03).toFixed(3)},${((eye.r || .03) * 1.15).toFixed(3)},e));c=mix(vec3(.02),c,smoothstep(${((eye.r || .03) * .6).toFixed(3)},${((eye.r || .03) * .7).toFixed(3)},e));` : ""}diffuseColor.rgb*=c;}` : ""}`)
      .replace("#include <opaque_fragment>", caus ? `outgoingLight+=diffuseColor.rgb*vec3(.75,1.,.95)*caus(vWp.xz*.9,uT)*${(caus * 1.5).toFixed(2)}*smoothstep(-.2,.8,(vec4(normal,0.)*viewMatrix).y+.25);\n#include <opaque_fragment>` : "#include <opaque_fragment>") };
  m.customProgramCacheKey = () => [pat, eye, swim, freq, speed, caus, flap].join(); return m;
}
/* 고리로 몸통을 만들고 지느러미를 붙인다. 길이 1, 머리가 +x */
function fishGeo({ h, w, tail = [.2, .16, .06], fins = [], seg = 18, ring = 12, py, pw }) {
  const f = [], P = (x, y, z) => [x, y, z], prof = py || (t => Math.sin(PI * Math.pow(t, .72)) ** .8), wide = pw || prof, rings = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, x = .5 - t * .86, a = []; for (let j = 0; j < ring; j++) { const q = j / ring * 2 * PI; a.push(P(x, Math.sin(q) * h * Math.max(.012 / h, prof(t)), Math.cos(q) * w * Math.max(.008 / w, wide(t)))) } rings.push(a) }
  for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = rings[i][j], b = rings[i][(j + 1) % ring], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % ring]; f.push(a, c, b, b, c, d) }
  const [tl, th, notch] = tail; f.push([-.33, .02, 0], [-.36 - tl, th, 0], [-.36 - notch, 0, 0], [-.33, -.02, 0], [-.36 - notch, 0, 0], [-.36 - tl, -(tail[3] ?? th), 0], [-.33, .02, 0], [-.36 - notch, 0, 0], [-.33, -.02, 0]);
  fins.forEach(q => { for (let i = 2; i < q.length; i++) f.push(q[0], q[i - 1], q[i]) });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(f.flat(), 3)); g.computeVertexNormals();
  // 몸통은 매끈하게
  const pos = g.attributes.position, nor = g.attributes.normal, map = new Map(), n = seg * ring * 6; for (let i = 0; i < n; i++) { const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => v.toFixed(4)).join(); const s = map.get(k) || map.set(k, new T.Vector3()).get(k); s.x += nor.getX(i); s.y += nor.getY(i); s.z += nor.getZ(i) }
  for (let i = 0; i < n; i++) { const s = map.get([pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => v.toFixed(4)).join()).clone().normalize(); nor.setXYZ(i, s.x, s.y, s.z) } return g;
}
const eye = (x, y, r) => Object.assign([x, y], { r });
const pec = (x, y, z, l, d) => [1, -1].map(s => [[x, y, z * s], [x - l, y - d, (z + l * .55) * s], [x - l * .8, y - d * .2, (z + l * .1) * s]]);
const GEO = {
  clown: () => fishGeo({ h: .2, w: .1, tail: [.17, .13, .15], fins: [[[.2, .17, 0], [.05, .28, 0], [-.18, .24, 0], [-.3, .1, 0]], [[-.05, -.17, 0], [-.2, -.27, 0], [-.3, -.09, 0]], ...pec(.12, -.04, .09, .16, .06)] }),
  bars: () => fishGeo({ h: .25, w: .09, tail: [.2, .17, .07], fins: [[[.18, .2, 0], [0, .33, 0], [-.2, .28, 0], [-.3, .08, 0]], [[-.02, -.22, 0], [-.18, -.31, 0], [-.3, -.08, 0]], ...pec(.14, -.04, .08, .16, .05)] }),
  parrot: () => fishGeo({ h: .18, w: .1, tail: [.17, .16, .12], fins: [[[.22, .15, 0], [.1, .23, 0], [-.25, .2, 0], [-.31, .07, 0]], [[-.05, -.16, 0], [-.22, -.21, 0], [-.31, -.06, 0]], ...pec(.18, -.02, .09, .2, .05)] }),
  damsel: () => fishGeo({ h: .2, w: .09, tail: [.2, .14, .07], fins: [[[.15, .17, 0], [-.05, .27, 0], [-.28, .12, 0]]] }),
  bat: () => fishGeo({ h: .38, w: .07, tail: [.16, .16, .13], fins: [[[.12, .33, 0], [-.18, .74, 0], [-.42, .66, 0], [-.28, .1, 0]], [[.12, -.33, 0], [-.18, -.72, 0], [-.42, -.64, 0], [-.28, -.1, 0]]] }),
  butter: () => fishGeo({ h: .34, w: .07, tail: [.13, .12, .12], fins: [[[.15, .28, 0], [-.05, .42, 0], [-.28, .36, 0], [-.33, .1, 0]], [[0, -.32, 0], [-.18, -.42, 0], [-.3, -.33, 0], [-.33, -.1, 0]]] }),
  tuna: () => fishGeo({ h: .13, w: .1, tail: [.12, .19, .02], fins: [[[.12, .11, 0], [.02, .2, 0], [-.02, .11, 0]], [[-.08, .1, 0], [-.2, .24, 0], [-.16, .07, 0]], [[-.08, -.1, 0], [-.2, -.24, 0], [-.16, -.07, 0]], ...pec(.2, -.01, .08, .2, .05)] }),
  shark: () => fishGeo({ h: .085, w: .1, seg: 56, ring: 40, tail: [.15, .2, .05, .11], py: t => Math.min(1, .45 + t * 4.5) * Math.pow(Math.max(0, 1 - ss(t, .35, 1.02)), .75), pw: t => Math.min(1, .8 + t * 1.6) * Math.pow(Math.max(0, 1 - ss(t, .25, 1.0)), .8),
    fins: [[[-.02, .08, 0], [-.13, .17, 0], [-.15, .06, 0]], [[-.2, .045, 0], [-.27, .085, 0], [-.27, .035, 0]], ...[1, -1].map(s => [[.2, -.04, .09 * s], [.03, -.085, .27 * s], [.03, -.07, .22 * s], [.1, -.045, .09 * s]])] })
};
function mantaGeo() {
  const N = 28, M = 12, f = [], p = (i, j, top) => { const s = i / N * 2 - 1, a = Math.abs(s), c = .95 * Math.pow(1 - a, .72) + .03, fr = .48 - a * .42 - .06 * Math.sin(a * PI), t = j / M; return [fr - t * c, (top ? 1 : -.7) * .085 * Math.pow(1 - a, 1.6) * Math.sin(PI * Math.min(1, t * .92 + .06)), s] };
  for (const top of [1, 0]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = p(i, j, top), b = p(i + 1, j, top), c = p(i, j + 1, top), d = p(i + 1, j + 1, top); top ? f.push(a, b, c, b, d, c) : f.push(a, c, b, b, c, d) }
  for (const s of [1, -1]) f.push([.44, 0, .13 * s], [.66, -.05, .15 * s], [.42, -.02, .22 * s]); f.push([-.46, .01, 0], [-1.3, 0, .012], [-1.3, 0, -.012]);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(f.flat(), 3)); g.computeVertexNormals(); return g;
}
PAT.manta = `vec2 q=vec2(p.x-.2,abs(p.z)-.3);float w=smoothstep(.17,.1,length(q*vec2(1.,.62)));c=mix(vec3(.08,.1,.14),vec3(.9),w*step(0.,p.y));c=mix(vec3(.95),c,step(-.001,p.y));`;
const tint = (g, c) => { const a = new Float32Array(g.attributes.position.count * 3), k = new T.Color(c); for (let i = 0; i < a.length; i += 3) a.set([k.r, k.g, k.b], i); g.setAttribute("color", new T.BufferAttribute(a, 3)); return g };
const raw = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute("uv"); return g };

export function dive(canvas, kind, { onFind, pad }) {
  const reef = kind === "reef", U = { t: { value: 0 } }, r = seed(77), spots = {}, acts = [];
  const g = stage(canvas, 68, (x, y) => { let best = null, bd = 1e9; for (const id in spots) { const s = spots[id]; for (const q of s.at()) { const c = g.screen(q); if (!c) continue; const rad = Math.max(40, s.r / q.distanceTo(cam.position) / g.k), d = Math.hypot(c[0] - x, c[1] - y) / rad; if (d < 1 && d < bd) { bd = d; best = id } } } if (best) { pop(spots[best].at()[0]); onFind(best) } else burst(new T.Vector3((x / g.W * 2 - 1), 1 - y / g.H * 2, .5).unproject(cam).sub(cam.position).normalize().multiplyScalar(4).add(cam.position), 5) }, pad);
  const { S, cam } = g, deep = reef ? 0x1aa3c4 : 0x0b4f96; S.background = new T.Color(deep); S.fog = new T.FogExp2(deep, reef ? .062 : .032); g.lim = [-.75, .9];
  S.add(new T.HemisphereLight(reef ? 0xd8fbff : 0x9fd4ff, reef ? 0x4fa0a0 : 0x4a86b4, reef ? 1.75 : 1.5)); const sun = new T.DirectionalLight(0xfff6e0, reef ? 1.7 : 1.6); sun.position.set(2, 9, 3); S.add(sun);
  const top = reef ? 5 : 8, floor = reef ? -2.6 : -4.4, bed = (x, z) => floor + (reef ? Math.sin(x * .5) * .22 + Math.cos(z * .42 + x * .2) * .25 : 0);
  // 바닥
  const fg = new T.PlaneGeometry(90, 90, 70, 70).rotateX(-PI / 2), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) fp.setY(i, bed(fp.getX(i), fp.getZ(i))); fg.computeVertexNormals();
  S.add(new T.Mesh(fg, wet(U, { color: reef ? 0xd9c48e : 0x6f97b0, caus: reef ? .5 : .32, flatShading: false })));
  // 수면: 바로 위가 밝고, 멀수록 물빛
  S.add(new T.Mesh(new T.PlaneGeometry(120, 120).rotateX(PI / 2).translate(0, top, 0), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT: U.t, d: { value: new T.Color(deep) } }, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: `uniform float uT;uniform vec3 d;varying vec3 w;${CAUS}void main(){float r=length(w.xz);float c=caus(w.xz*.55,uT*1.2)+caus(w.xz*.23+4.,uT*.8);vec3 k=mix(d*1.9+vec3(.12,.2,.2),d*1.1,smoothstep(1.,15.,r));k+=c*vec3(.75,1.,.95)*exp(-r*.13)*.8;k+=exp(-length(w.xz-vec2(2.,-3.))*.55)*.95;gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}` })));
  // 빛줄기
  const ray = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: U.t }, vertexShader: "attribute float s;varying vec2 u;varying float k;void main(){u=uv;k=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float uT;varying vec2 u;varying float k;void main(){float a=smoothstep(0.,.5,u.x)*smoothstep(1.,.5,u.x)*pow(u.y,1.5)*(.55+.45*sin(uT*.6+k*9.));gl_FragColor=vec4(.7,1.,1.,a*.2);}" });
  const rays = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI + r() * .2, d = 3.5 + r() * 9, q = new T.PlaneGeometry(.5 + r() * 1.3, top - floor + 1).rotateZ(-.2).rotateY(-a + PI / 2 + (r() - .5)).translate(Math.cos(a) * d + 1, (top + floor) / 2, Math.sin(a) * d); q.setAttribute("s", new T.BufferAttribute(new Float32Array(4).fill(r()), 1)); rays.push(q) } S.add(new T.Mesh(mergeGeometries(rays), ray));
  // 떠다니는 알갱이
  const pn = 420, pp = new Float32Array(pn * 3); for (let i = 0; i < pn; i++) pp.set([(r() - .5) * 18, floor + r() * (top - floor), (r() - .5) * 18], i * 3);
  const soft = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, "#fff"); q.addColorStop(1, "#fff0"); x.fillStyle = q; x.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c) })();
  const dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(pp, 3)), new T.PointsMaterial({ map: soft, size: .045, transparent: true, opacity: .55, depthWrite: false })); S.add(dust); acts.push(() => { dust.position.set(Math.sin(g.t * .1) * .6, Math.sin(g.t * .17) * .3, 0) });
  // 공기 방울
  const BN = 70, bub = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshPhysicalMaterial({ color: 0xeafcff, transparent: true, opacity: .5, roughness: .05, emissive: 0x9fe8ff, emissiveIntensity: .35 }), BN), bs = Array.from({ length: BN }, () => ({ p: new T.Vector3(0, 99, 0), s: 0, v: 0 })), M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), E = new T.Euler(); let bi = 0; bub.frustumCulled = false; S.add(bub);
  function burst(p, n = 9) { for (let i = 0; i < n; i++) { const b = bs[bi++ % BN]; b.p.copy(p).add(V.set((r() - .5) * .6, (r() - .5) * .5, (r() - .5) * .6)); b.s = .02 + r() * .055; b.v = .8 + r() * .9 } }
  acts.push(dt => bs.forEach((b, i) => { if (b.s) { b.p.y += b.v * dt; b.p.x += Math.sin(g.t * 5 + i) * dt * .15; if (b.p.y > top) b.s = 0 } M.compose(b.p, Q.identity(), V.setScalar(b.s || .0001)); bub.setMatrixAt(i, M); bub.instanceMatrix.needsUpdate = true }));
  const ring = new T.Mesh(new T.RingGeometry(.93, 1, 48), new T.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0, depthTest: false, fog: false })); ring.renderOrder = 9; S.add(ring); let rk = 0, rp = null;
  const pop = p => { ring.hold = 0; g.aim = null; rp = () => p; rk = 1; burst(p, 14) };
  acts.push(dt => { if (rk <= 0) { ring.material.opacity = 0; return } if (!ring.hold) rk -= dt * 1.1; const p = rp(); ring.position.copy(p); ring.quaternion.copy(cam.quaternion); const d = p.distanceTo(cam.position); ring.scale.setScalar(d * (ring.hold ? .13 + Math.sin(g.t * 6) * .012 : .1 + (1 - rk) * .22)); ring.material.opacity = Math.max(0, Math.min(1, rk * 1.6)) });
  // 헤엄
  const put = (o, p, q) => { V.copy(q).sub(p); o.position.copy(p); o.rotation.set(0, Math.atan2(-V.z, V.x), Math.atan2(V.y, Math.hypot(V.x, V.z)) * .7, "YXZ") };
  const swim = (o, path, sp, ph = 0) => { const a = new T.Vector3(), b = new T.Vector3(); acts.push(() => { const t = g.t * sp + ph; path(t, a); path(t + .02, b); put(o, a, b) }); path(ph, a); path(ph + .02, b); put(o, a, b) };
  const ell = (cx, cy, cz, rx, rz, w = .3) => (t, o) => o.set(cx + Math.cos(t) * rx, cy + Math.sin(t * 2.3) * w, cz + Math.sin(t) * rz);
  const school = (name, n, size, mat, at, spread, sp) => { const m = new T.InstancedMesh(GEO[name](), mat, n), s = Array.from({ length: n }, () => [(r() - .5) * 2, (r() - .5) * 2, (r() - .5) * 2, r() * 6.3, .8 + r() * .4]), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); m.frustumCulled = false; S.add(m); m.c = c;
    const pos = (q, t, o) => { at(t, o); o.x += q[0] * spread[0] + Math.sin(t * 2.1 + q[3]) * .18; o.y += q[1] * spread[1] + Math.sin(t * 1.7 + q[3] * 2) * .1; o.z += q[2] * spread[2] + Math.cos(t * 1.9 + q[3]) * .18 };
    acts.push(() => { const t = g.t * sp; at(t, c); s.forEach((q, i) => { pos(q, t, a); pos(q, t + .03, b); V.copy(b).sub(a); E.set(0, Math.atan2(-V.z, V.x), Math.atan2(V.y, Math.hypot(V.x, V.z)) * .5, "YXZ"); M.compose(a, Q.setFromEuler(E), V.setScalar(size * q[4])); m.setMatrixAt(i, M) }); m.instanceMatrix.needsUpdate = true }); return m };
  const one = (name, size, mat) => { const m = new T.Mesh(GEO[name](), mat); m.scale.setScalar(size); S.add(m); return m };

  if (reef) {
    // 산호
    const parts = [], pal = [0xff4d6d, 0xff8a1f, 0xa34df0, 0x18c08f, 0xffc41f, 0xff6fa8, 0x4a6cf5, 0xf0482e], put2 = (q, x, z, s, c, ry = 0) => { q = raw(q); q.scale(s, s, s); q.rotateY(ry); q.translate(x, bed(x, z) - .05, z); parts.push(tint(q, c)) };
    const branch = () => { const b = []; for (let i = 0; i < 13; i++) { const l = .5 + r() * .7, q = new T.CylinderGeometry(.025, .06, l, 5).translate(0, l / 2, 0); q.rotateZ((r() - .5) * 1.5); q.rotateY(r() * 6.3); b.push(raw(q)); const t = new T.SphereGeometry(.045, 5, 4); b.push(raw(t.applyMatrix4(new T.Matrix4().makeTranslation(0, l, 0)).applyMatrix4(new T.Matrix4().identity()))); b.pop() } return mergeGeometries(b) };
    const brain = () => { const q = new T.IcosahedronGeometry(.5, 4), p = q.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const k = 1 + Math.sin(V.x * 26 + Math.sin(V.z * 14) * 2) * .045; p.setXYZ(i, V.x * k, Math.max(-.1, V.y * .75 * k), V.z * k) } q.computeVertexNormals(); return q };
    const table = () => mergeGeometries([raw(new T.CylinderGeometry(.06, .12, .5, 7).translate(0, .25, 0)), raw(new T.CylinderGeometry(.85, .6, .09, 15).translate(0, .53, 0)), ...Array.from({ length: 34 }, () => { const a = r() * 6.3, d = Math.sqrt(r()) * .78; return raw(new T.ConeGeometry(.04, .13, 5).translate(Math.cos(a) * d, .63, Math.sin(a) * d)) })]);
    const tube = () => mergeGeometries(Array.from({ length: 6 }, () => { const l = .4 + r() * .6; return raw(new T.CylinderGeometry(.12, .08, l, 9, 1, true).translate((r() - .5) * .5, l / 2, (r() - .5) * .5)) }));
    const rock = () => { const q = new T.IcosahedronGeometry(1, 2), p = q.attributes.position, a = r() * 9; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const k = 1 + Math.sin(V.x * 3 + a) * .16 + Math.cos(V.y * 4 + V.z * 3 + a) * .14; p.setXYZ(i, V.x * k, V.y * k * .8, V.z * k) } q.computeVertexNormals(); return q };
    const kinds = [branch, brain, table, tube, branch]; for (let i = 0; i < 84; i++) { const a = r() * 2 * PI, d = 2.6 + Math.pow(r(), .8) * 11; if (Math.abs(a - 1.9) < .34 && d > 4) continue; put2(kinds[Math.floor(r() * 5)](), Math.cos(a) * d, Math.sin(a) * d, .6 + r() * 1.1, pal[Math.floor(r() * pal.length)], r() * 6) }
    for (let i = 0; i < 17; i++) { const a = r() * 2 * PI, d = 9 + r() * 7; if (Math.abs(a - 1.9) < .4) continue; put2(rock(), Math.cos(a) * d, Math.sin(a) * d, .8 + r() * 1.7, 0x5e8f92, r() * 6) }
    S.add(new T.Mesh(mergeGeometries(parts), wet(U, { vertexColors: true, caus: 1 })));
    // 푸른 동굴: 어두운 바위 안쪽에서 빛이 올라온다
    const cv = new T.Group(), ca = 1.9; cv.position.set(Math.cos(ca) * 8.5, floor + 1.6, Math.sin(ca) * 8.5); cv.lookAt(0, floor + 1.6, 0); const rk2 = []; for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 1.16 - .25, q = raw(rock()), d = 2.9 + r() * .5; q.scale(1.05 + r() * .5, 1 + r() * .5, 1.4); q.translate(Math.cos(a) * d, Math.sin(a) * d * .82 - .3, (r() - .5) * 1.2); rk2.push(q) } for (let i = 0; i < 16; i++) { const a = i / 16 * PI, q = raw(rock()); q.scale(1.9, 1.7, 1.6); q.translate(Math.cos(a) * 4.7, Math.sin(a) * 3.9 - .6, -.4); rk2.push(q) }
    cv.add(new T.Mesh(mergeGeometries(rk2), wet(U, { color: 0x1f4d5e, caus: .25 })));
    cv.add(new T.Mesh(new T.CircleGeometry(3.1, 40).translate(0, .1, -.9), new T.ShaderMaterial({ uniforms: { uT: U.t }, vertexShader: "varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform float uT;varying vec2 u;${CAUS}void main(){float d=length(u-vec2(0.,-1.1));vec3 c=mix(vec3(.55,.97,1.),vec3(.0,.28,.95),smoothstep(0.,1.9,d));c=mix(c,vec3(.0,.05,.22),smoothstep(1.7,3.1,d));c+=caus(u*1.7,uT)*vec3(.3,.8,1.)*smoothstep(2.4,.2,d);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })));
    const glow = new T.Sprite(new T.SpriteMaterial({ map: soft, color: 0x2f9dff, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false, fog: false })); glow.scale.setScalar(7.5); glow.position.set(0, -.6, .8); cv.add(glow); S.add(cv); spots.cave = { r: 2.6, at: () => [cv.position] };
    // 말미잘과 흰동가리
    const ax = 1.15, az = -3.3, ay = bed(ax, az), tn = new T.InstancedMesh(new T.CylinderGeometry(.028, .045, .55, 6, 5).translate(0, .27, 0), wet(U, { color: 0xc9f06a, emissive: 0x3d5a10, emissiveIntensity: .5 }), 130); const tm = Array.from({ length: 130 }, () => { const a = r() * 6.3, d = Math.sqrt(r()) * .56; return [Math.cos(a) * d, Math.sin(a) * d, r() * 6] }); S.add(tn); S.add(new T.Mesh(new T.SphereGeometry(.62, 18, 8).scale(1, .35, 1).translate(ax, ay + .02, az), wet(U, { color: 0x9a5fb0 })));
    acts.push(() => { tm.forEach((q, i) => { const s = Math.sin(g.t * 1.4 + q[2] * .3 + q[0] * 2) * .22; M.compose(V.set(ax + q[0], ay + .14, az + q[1]), Q.setFromEuler(E.set(q[1] * 1.1 + s * .5, 0, -q[0] * 1.1 + s)), new T.Vector3(1, 1, 1)); tn.setMatrixAt(i, M) }); tn.instanceMatrix.needsUpdate = true });
    const cm = wet(U, { pat: "clown", eye: eye(.36, .035, .035), swim: .3, speed: 9 }), cl = [.42, .34, .26].map((s, i) => { const o = one("clown", s, cm); swim(o, ell(ax, ay + .72 + i * .13, az + .12, .3 + i * .1, .24, .07), .9 - i * .2, i * 2.2); return o }); spots.clown = { r: .5, at: () => cl.map(o => o.position) };
    const sg = school("bars", 26, .42, wet(U, { pat: "bars", eye: eye(.34, .05, .035), swim: .25 }), ell(-1.6, .5, -5, 1.6, 1), [1.6, .8, .9], .35); spots.bars = { r: 1.3, at: () => [sg.c] };
    school("damsel", 44, .17, wet(U, { pat: "damsel", swim: .3, speed: 10, emissive: 0x0a2bff, emissiveIntensity: .35 }), ell(2.9, -1.35, -3.2, .5, .5, .1), [1.3, .5, 1], .5); school("damsel", 34, .16, wet(U, { pat: "damsel", swim: .3, speed: 10, emissive: 0x0a2bff, emissiveIntensity: .35 }), ell(-3.4, -1.3, 1.2, .5, .5, .1), [1.2, .5, 1], .5);
    const pm = wet(U, { pat: "parrot", eye: eye(.36, .04, .02), swim: .3, speed: 5 }), pr = [0, 1].map(i => { const o = one("parrot", 1 - i * .2, pm); swim(o, ell(3.4 + i * .5, -1 + i * .35, .6, 1.5, 2.6, .15), .22, i * .55 + 4); return o }); spots.parrot = { r: .7, at: () => pr.map(o => o.position) };
    const bm = wet(U, { pat: "bat", eye: eye(.36, .06, .035), swim: .12, speed: 3 }), bt = [0, 1, 2, 3].map(i => { const o = one("bat", .72 - i * .05, bm); swim(o, ell(-4.6 + i * .5, 1.3 + (i % 2) * .8, .5 + i * .3, .9, 2.1, .2), .2, i * .5); return o }); spots.bat = { r: .8, at: () => bt.map(o => o.position) };
    const um = wet(U, { pat: "butter", eye: eye(.33, .04, .03), swim: .2, speed: 6 }), bf = [0, 1].map(i => { const o = one("butter", .42, um); swim(o, ell(-1.1, -1.5, -3.1, .7, .5, .14), .4, i * .45); return o }); spots.butter = { r: .45, at: () => bf.map(o => o.position) };
    // 바다거북
    const tu = new T.Group(), sk = wet(U, { color: 0x8a9a5b }); const sh = new T.Mesh(new T.SphereGeometry(.5, 26, 16).scale(1.18, .42, .95), wet(U, { pat: "turtle" })); tu.add(sh); const hd = new T.Mesh(new T.SphereGeometry(.15, 14, 10).scale(1.35, .9, .9).translate(.74, .04, 0), sk); tu.add(hd); for (const s of [1, -1]) { const e2 = new T.Mesh(new T.SphereGeometry(.028, 8, 6).translate(.82, .09, .115 * s), new T.MeshBasicMaterial({ color: 0x101512 })); tu.add(e2) }
    const flip = (x, z, l, w, s) => { const h = new T.Group(), sp = new T.Shape(); sp.moveTo(0, -w); sp.quadraticCurveTo(l * .7, -w * 1.5, l, -w * 1.9); sp.quadraticCurveTo(l * .75, w * .5, 0, w); const m = new T.Mesh(new T.ExtrudeGeometry(sp, { depth: .035, bevelEnabled: false }).rotateX(-PI / 2).rotateY(-s * PI / 2), sk); h.add(m); h.position.set(x, -.03, z * s); tu.add(h); return h }; const f1 = [1, -1].map(s => [flip(.36, .34, .85, .13, s), s]), f2 = [1, -1].map(s => [flip(-.44, .28, .36, .1, s), s]); acts.push(() => { f1.forEach(([h, s]) => { h.rotation.x = s * Math.sin(g.t * 1.5) * .55; h.rotation.y = s * (.35 + Math.cos(g.t * 1.5) * .22) }); f2.forEach(([h, s]) => { h.rotation.x = s * Math.sin(g.t * 1.5 + 1) * .2; h.rotation.y = s * .8 }) }); tu.scale.setScalar(1.15); S.add(tu); swim(tu, ell(0, .55, -.3, 4.6, 4.3, .3), .13, 4.15); spots.turtle = { r: 1, at: () => [tu.position] };
    // 파란 불가사리
    const st = new T.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * PI, d = .1 + .24 * Math.pow(Math.abs(Math.cos(a * 2.5)), 2.6); i ? st.lineTo(Math.cos(a) * d, Math.sin(a) * d) : st.moveTo(Math.cos(a) * d, Math.sin(a) * d) } const sg2 = new T.ExtrudeGeometry(st, { depth: .035, bevelThickness: .03, bevelSize: .025, bevelSegments: 2 }).rotateX(-PI / 2), sm = wet(U, { color: 0x1f5dff, emissive: 0x0a2fbf, emissiveIntensity: .5 }), stars = [[-.35, -2.5], [2.2, 1.7], [-2.4, 2.3]].map(([x, z]) => { const m = new T.Mesh(sg2, sm); m.position.set(x, bed(x, z) + .05, z); m.rotation.y = r() * 6; S.add(m); return m }); spots.star = { r: .4, at: () => stars.map(o => o.position) };
  } else {
    const ws = one("shark", 7.4, wet(U, { pat: "shark", eye: eye(.435, -.005, .006), swim: .1, freq: 3, speed: 1.6 })); swim(ws, ell(0, 1.1, -2.2, 8.2, 5.6, .4), .1, 4.12); spots.shark = { r: 2.6, at: () => [ws.position] };
    const w2 = one("shark", 5.4, ws.material); swim(w2, ell(2, 3.6, -9, 9, 5, .5), .09, 1.2);
    const mt = wet(U, { pat: "manta", flap: .3 }), mg = mantaGeo(), ms = [0, 1, 2].map(i => { const o = new T.Mesh(mg, mt); o.scale.setScalar(1.9 - i * .3); S.add(o); swim(o, ell(i - 1, 2.6 + i * .8, -9 - i, 6.4 - i, 3.2, .6), .16, 3.9 + i * 1.5); return o }); spots.manta = { r: 1.7, at: () => ms.map(o => o.position) };
    const tn = school("tuna", 16, 1.3, wet(U, { pat: "tuna", eye: eye(.42, .015, .016), swim: .12, speed: 9 }), ell(0, 3, -4, 9, 6.5, .6), [1.8, .7, 1.4], .28); spots.tuna = { r: 1.8, at: () => [tn.c] };
    school("bars", 60, .3, wet(U, { color: 0xc8e6ff, swim: .3, speed: 9 }), ell(-2, -1.6, -8, 4, 2.6), [2.2, .8, 1.4], .22);
    const rk = []; for (let i = 0; i < 26; i++) { const a = r() * 2 * PI, d = 15 + r() * 9, q = new T.IcosahedronGeometry(1, 2), s = 1.2 + r() * 2.2; q.scale(s, s * (.7 + r() * .9), s); q.translate(Math.cos(a) * d, floor + .3, Math.sin(a) * d); rk.push(raw(q)) } S.add(new T.Mesh(mergeGeometries(rk), wet(U, { color: 0x2a5f86, caus: .4 })));
    // 유리 앞에 선 네 사람
    const fam = new T.Group(), black = new T.MeshBasicMaterial({ color: 0x04162c, fog: false }), who = [[-.62, 1.0], [-.22, .84], [.13, .76], [.52, .92]]; who.forEach(([x, h], i) => { const p = new T.Group(), add = (q, X, Y, rz = 0) => { const m = new T.Mesh(q, black); m.position.set(X, Y, 0); m.rotation.z = rz; p.add(m) }, w = .1 * h + .015;
      for (const s of [1, -1]) { add(new T.CapsuleGeometry(w * .46, h * .4, 5, 10), s * w * .5, h * .26, s * .03); const up = i === 2 && s === 1; add(new T.CapsuleGeometry(w * .27, h * .32, 4, 8), s * (w * 1.28 + (up ? .05 : 0)), h * (up ? .93 : .62), up ? -.5 : s * .2) }
      add(new T.CapsuleGeometry(w, h * .24, 8, 16), 0, h * .64); add(new T.CylinderGeometry(w * .4, w * .5, h * .14, 10), 0, h * .87); add(new T.SphereGeometry(.088 + .012 * h, 18, 14).scale(.9, 1.08, .9), 0, h * .9 + .1);
      if (i === 1 || i === 2) { const hair = new T.Mesh(new T.SphereGeometry(.105, 14, 12).scale(1, 1.35, .8), black); hair.position.set(0, h * .9 + .05, .03); p.add(hair) } p.position.x = x; fam.add(p); acts.push(() => { p.rotation.z = Math.sin(g.t * .8 + i * 2) * .02 }) });
    const hall = new T.Mesh(new T.CircleGeometry(3.7, 60).rotateX(-PI / 2), black); hall.position.y = -2.1; S.add(hall);
    fam.position.set(0, -2.1, -3.1); S.add(fam); spots.family = { r: .8, at: () => [new T.Vector3(0, -1.5, -3.1)] }; g.pitch = .06;
  }
  let y0 = calm.matches ? 0 : 1; cam.position.y = y0 * (top - .4);
  if (y0) for (let i = 0; i < 60; i++) { const b = bs[bi++ % BN], a = r() * 6.3, d = 1 + r() * 2.6; b.p.set(Math.cos(a) * d, r() * (top + 1) - 2, -Math.abs(Math.sin(a) * d) - .3); b.s = .02 + r() * .1; b.v = 1.2 + r() * 1.6 }
  g.run(dt => { U.t.value = g.t; if (y0 > 0) { y0 = Math.max(0, y0 - dt / 2.4); const e = y0 * y0 * (3 - 2 * y0); cam.position.y = e * (top - .4) } if (!g.drag && !g.aim && g.idle > 3 && !calm.matches) g.yaw += dt * .025 * Math.min(1, g.idle - 3); acts.forEach(f => f(dt)); cam.rotation.set(g.pitch + Math.sin(g.t * .7) * .012 - y0 * .35, g.yaw, Math.sin(g.t * .5) * .014); if (Math.random() < dt * .5) burst(V.set((r() - .5) * 8, floor, -2 - r() * 6).clone(), 3) });
  return { stop: g.stop, point(id) { const s = spots[id]; g.aim = () => { const p = s.at()[0], dx = p.x - cam.position.x, dy = p.y - cam.position.y, dz = p.z - cam.position.z; return [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)) - .06] }; ring.hold = 1; rk = 1; rp = () => s.at()[0]; clearTimeout(g.at); g.at = setTimeout(() => { g.aim = null; g.idle = 0 }, 20000) }, g };
}

/* ---------- 별하늘 ---------- */
const LAT = 26.5 * PI / 180, LON = 127.85;
export const lst = ms => ((18.697374558 + 24.06570982441908 * (ms / 864e5 + 2440587.5 - 2451545)) % 24 * 15 + LON) * PI / 180;
/* 적도 좌표 → 땅에서 본 좌표(x 동쪽, y 위, -z 북쪽) */
const turnTo = (m, L) => { const c = Math.cos(L), s = Math.sin(L), f = Math.cos(LAT), h = Math.sin(LAT); return m.set(-s, c, 0, 0, f * c, f * s, h, 0, h * c, h * s, -f, 0, 0, 0, 0, 1) };
export const altaz = (v, ms) => { const p = new T.Vector3(...v).applyMatrix4(turnTo(new T.Matrix4(), lst(ms))); return [Math.asin(p.y) * 180 / PI, (Math.atan2(p.x, -p.z) * 180 / PI + 360) % 360] };
export const STAR = { cru: SKY.con.Cru.flatMap(l => l.length ? [l.slice(0, 3), l.slice(3, 6)] : []).sort((a, b) => b[2] - a[2]), jup: SKY.body.Jupiter, sun: SKY.body.Sun };

export function sky(canvas, layer, { names, pad }) {
  const g = stage(canvas, 64, () => {}, pad), { S, cam } = g; g.lim = [-.32, 1.45]; let ms = 0; const D = 100, G = new T.Group(); G.matrixAutoUpdate = false; S.add(G);
  const U = { t: { value: 0 }, sun: { value: new T.Vector3(0, -1, 0) }, px: { value: 1 } };
  // 하늘빛: 해가 진 쪽이 끝까지 붉다
  S.add(new T.Mesh(new T.SphereGeometry(300, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform vec3 sun;varying vec3 d;void main(){vec3 n=normalize(d);float s=asin(sun.y)*57.3,day=smoothstep(-15.,-1.,s),h=max(n.y,0.);vec2 a=normalize(sun.xz+1e-5),b=normalize(n.xz+1e-5);float w=pow(max(0.,dot(a,b)*.5+.5),2.5);vec3 c=mix(vec3(.004,.008,.03),vec3(.02,.05,.13),exp(-h*3.5));c=mix(c,vec3(.03,.1,.33),day*.8);c+=vec3(1.,.36,.12)*w*exp(-h*7.)*day*.95;c+=vec3(.55,.16,.4)*w*exp(-h*3.)*day*.5;c+=vec3(.03,.05,.07)*exp(-h*11.);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })));
  // 별
  const s = SKY.stars, n = s.length / 5, P = new Float32Array(n * 3), K = new Float32Array(n * 3), Z = new Float32Array(n), col = new T.Color(); for (let i = 0; i < n; i++) { const [x, y, z, m, bv] = s.slice(i * 5, i * 5 + 5); P.set([x * D, y * D, z * D], i * 3); Z[i] = Math.pow(1.45, 3.4 - m) * 3.8 + 2.5; const t = T.MathUtils.clamp((bv + .2) / 1.7, 0, 1); col.setRGB(.72 + t * .55, .84 + t * .02, 1.15 - t * .62); K.set([col.r, col.g, col.b], i * 3) }
  const vs = `attribute float s;attribute vec3 c;uniform float t;uniform float px;uniform vec3 sun;varying vec3 k;varying float a;void main(){vec4 w=modelMatrix*vec4(position,1.);float h=normalize(w.xyz).y,night=smoothstep(-3.,-14.,asin(sun.y)*57.3);k=c;float tw=1.+.22*sin(t*(3.+fract(position.x*7.)*4.)+position.y*9.)*(1.3-h);a=smoothstep(-.012,.12,h)*.35+.65*step(-.012,h);a*=mix(smoothstep(7.,14.,s),1.,night);gl_PointSize=s*px*tw;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const dots = (P, K, Z, fs) => { const q = new T.BufferGeometry(); q.setAttribute("position", new T.BufferAttribute(P, 3)); q.setAttribute("c", new T.BufferAttribute(K, 3)); q.setAttribute("s", new T.BufferAttribute(Z, 1)); const m = new T.Points(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U, vertexShader: vs, fragmentShader: fs })); m.frustumCulled = false; G.add(m); return m };
  dots(P, K, Z, "varying vec3 k;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(k,a*(smoothstep(.42,.12,d)+pow(max(0.,1.-d),2.6)*.55));}");
  dots(new Float32Array([...SKY.body.Jupiter, ...SKY.body.Mars].map(v => v * D * .99)), new Float32Array([1, .95, .8, 1, .55, .35]), new Float32Array([22, 13]), "varying vec3 k;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(k,a*(smoothstep(.36,.16,d)+pow(max(0.,1.-d),2.2)*.6));}");
  // 은하수
  const r = seed(9), gn = 9000, gp = new Float32Array(gn * 3), gc = new Float32Array(gn * 3), gs = new Float32Array(gn), [ga, gb, gz] = SKY.gal, nrm = () => (r() + r() + r() + r() - 2); for (let i = 0; i < gn; i++) { const l = r() < .5 ? nrm() * 1.1 : r() * 2 * PI, b = nrm() * (.1 + .09 * Math.exp(-l * l * 2)), cb = Math.cos(b); for (let j = 0; j < 3; j++) gp[i * 3 + j] = D * (cb * Math.cos(l) * ga[j] + cb * Math.sin(l) * gb[j] + Math.sin(b) * gz[j]); const q = .1 + r() * .13; gc.set([q * .95, q * .95, q * 1.15], i * 3); gs[i] = r() < .22 ? 16 + r() * 22 : 1.5 + r() * 1.6 } dots(gp, gc, gs, "varying vec3 k;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(k,a*.42*pow(max(0.,1.-d),2.));}");
  // 별자리 선
  const lines = {}, mid = {}; for (const id in SKY.con) { if (!names[id]) continue; const q = [], c = new T.Vector3(); let m = 0; SKY.con[id].forEach(l => { for (let i = 0; i + 5 < l.length; i += 3) q.push(...l.slice(i, i + 6).map(v => v * D)); for (let i = 0; i < l.length; i += 3) { c.add(new T.Vector3(...l.slice(i, i + 3))); m++ } }); const o = new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(q, 3)), new T.LineBasicMaterial({ color: id === "Cru" ? 0xffd34d : 0x7fb4ff, transparent: true, opacity: .4, depthWrite: false })); o.frustumCulled = false; G.add(o); lines[id] = o; mid[id] = c.normalize() }
  mid.Dip = new T.Vector3(...(() => { const a = 12.35 * PI / 12, d = 56 * PI / 180; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)] })()); mid.Jup = new T.Vector3(...SKY.body.Jupiter);
  // 바다: 수평선 아래를 덮고, 하늘빛을 받아 일렁인다
  S.add(new T.Mesh(new T.CircleGeometry(280, 64).rotateX(-PI / 2).translate(0, -.6, 0), new T.ShaderMaterial({ uniforms: U, vertexShader: "varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform vec3 sun;uniform float t;varying vec3 w;void main(){float r=length(w.xz),s=asin(sun.y)*57.3,day=smoothstep(-15.,-1.,s);vec2 q=w.xz;float v=sin(q.x*1.7+t*.9+sin(q.y*2.3+t*.6)*1.4)*sin(q.y*2.1-t*.7+sin(q.x*.9)*1.7);float g=pow(max(0.,v),7.)*smoothstep(45.,8.,r)*smoothstep(2.,9.,r);float far=smoothstep(2.,60.,r),wv=pow(max(0.,dot(normalize(q),normalize(sun.xz+1e-5))*.5+.5),2.5);vec3 c=mix(vec3(.002,.008,.02),vec3(.02,.045,.09),far);c=mix(c,vec3(.03,.09,.2),day*.6);c+=vec3(.6,.22,.1)*wv*far*day*.7;c+=g*vec3(.12,.22,.34)*(.35+day);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })));
  // 야자수 그림자
  const palm = (az, d, h, lean) => { const b = new T.MeshBasicMaterial({ color: 0x01040b, side: T.DoubleSide }), o = new T.Group(), c = new T.CatmullRomCurve3([[0, -1.4, 0], [lean * .25, h * .4, 0], [lean, h, 0]].map(p => new T.Vector3(...p))); o.add(new T.Mesh(new T.TubeGeometry(c, 14, .09, 7), b)); for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI, f = [], l = 2.1 + (i % 3) * .3; for (let k = 0; k < 9; k++) { const x = k / 8 * l, y = .45 * Math.sin(k / 8 * PI * .75) * 1.6 - x * x * .23, w = .3 * Math.sin((k + .6) / 9 * PI); f.push([x, y, -w], [x, y - w * .3, w]) } const v = []; for (let k = 0; k < 8; k++) { const [p, q, s2, t2] = f.slice(k * 2, k * 2 + 4); v.push(...p, ...q, ...s2, ...q, ...t2, ...s2) } const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(v, 3)); const m = new T.Mesh(q, b); m.position.set(lean, h, 0); m.rotation.y = a; o.add(m); o.leaves = (o.leaves || []).concat(m) } o.position.set(Math.sin(az) * d, 0, -Math.cos(az) * d); o.rotation.y = -az; S.add(o); return o }; const palms = [palm(2.45, 11, 5.2, .9), palm(2.62, 13, 4.2, -.7), palm(5.5, 12, 5.4, -1), palm(.9, 13, 4.8, .8)];
  // 별똥별
  const mt = new T.Line(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(new Float32Array(6), 3)).setAttribute("color", new T.Float32BufferAttribute([1, 1, 1, 0, 0, 0], 3)), new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); mt.frustumCulled = false; S.add(mt); let mk = 0, mw = 6, ma = new T.Vector3(), mb = new T.Vector3();
  // 이름표
  const tag = {}, mkTag = (id, text, cls = "") => { const e = document.createElement("span"); e.className = "sk " + cls; e.textContent = text; layer.append(e); tag[id] = e }; layer.replaceChildren(); for (const id in names) if (mid[id]) mkTag(id, names[id], id === "Cru" ? "hot" : ""); const nesw = { n: [0, "북"], e: [PI / 2, "동"], s: [PI, "남"], w: [-PI / 2, "서"] }; for (const k in nesw) mkTag(k, nesw[k][1], "dir");
  const v = new T.Vector3(); let sel = "Cru", gy = null, off = 0;
  const show = (e, c) => { const ok = c && c[0] > -40 && c[0] < g.W + 40 && c[1] > 80 && c[1] < g.bot; e.style.opacity = ok ? 1 : 0; if (ok) e.style.transform = `translate(${c[0]}px,${c[1]}px) translate(-50%,-50%)` };
  const dirOf = id => v.copy(mid[id]).applyMatrix4(G.matrix).clone();
  // 휴대폰 방향: 화면이 바라보는 하늘을 그대로 보여 준다
  const qx = new T.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), eu = new T.Euler(), qq = new T.Quaternion(), zq = new T.Quaternion(), zz = new T.Vector3(0, 0, 1); let got = 0;
  const ori = e => { if (e.alpha === null) return; if (e.webkitCompassHeading !== undefined) { const want = 360 - e.webkitCompassHeading - e.alpha; if (!got) off = want } else if (!e.absolute && e.type === "deviceorientation" && got !== 2) { if (!("ondeviceorientationabsolute" in window)) off = 0; else return } got = got || 1; const a = (e.alpha + off) * PI / 180, so = (screen.orientation?.angle || 0) * PI / 180; g.fov = 60; gy = [a, e.beta * PI / 180, e.gamma * PI / 180, so] };
  const evs = ["deviceorientationabsolute", "deviceorientation"];
  g.run(dt => { U.t.value = g.t; U.px.value = g.R.getPixelRatio() * (g.H > 700 ? 1 : .9);
    if (gy) { eu.set(gy[1], gy[0] , -gy[2], "YXZ"); qq.setFromEuler(eu).multiply(qx).multiply(zq.setFromAxisAngle(zz, -gy[3])); cam.quaternion.slerp(qq, 1 - Math.exp(-dt * 9)) } else { if (!g.drag && !g.aim && g.idle > 9 && !calm.matches) g.yaw -= dt * .008; cam.rotation.set(g.pitch, g.yaw, 0) } cam.updateMatrixWorld();
    for (const id in lines) lines[id].material.opacity += ((id === sel || (sel === "Dip" && id === "UMa") ? .6 : id === "Cru" ? .5 : .24) * ss(-U.sun.value.y, .05, .2) - lines[id].material.opacity) * Math.min(1, dt * 5);
    for (const id in names) if (mid[id]) { const p = dirOf(id); show(tag[id], p.y > (id === "Cru" ? -.02 : .05) ? g.screen(p.multiplyScalar(90).add(id === "Cru" ? v.set(0, 7.5, 0) : v.set(0, -4, 0))) : null) }
    for (const k in nesw) { const a = nesw[k][0]; show(tag[k], g.screen(v.set(Math.sin(a) * 90, -5.5, -Math.cos(a) * 90))) }
    palms.forEach((p, i) => p.leaves.forEach((m, k) => { m.rotation.z = Math.sin(g.t * 1.1 + i + k) * .05 }));
    if (!calm.matches) { mw -= dt; if (mw < 0 && U.sun.value.y < -.15) { mw = 7 + r() * 9; mk = 1; const a = -g.yaw + (r() - .5) * 1.1, e = .5 + r() * .5; ma.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(95); mb.set((r() - .5) * 50, -20 - r() * 14, (r() - .5) * 20) } if (mk > 0) { mk -= dt * 1.3; const q = mt.geometry.attributes.position, h = 1 - mk; q.setXYZ(0, ma.x + mb.x * h, ma.y + mb.y * h, ma.z + mb.z * h); const l = Math.max(0, h - .28); q.setXYZ(1, ma.x + mb.x * l, ma.y + mb.y * l, ma.z + mb.z * l); q.needsUpdate = true } mt.material.opacity = Math.max(0, Math.sin(PI * Math.max(0, mk))) } });
  const api = { stop() { evs.forEach(e => removeEventListener(e, ori)); g.stop() }, set(t) { ms = t; turnTo(G.matrix, lst(ms)); G.matrixWorldNeedsUpdate = true; U.sun.value.set(...SKY.body.Sun).applyMatrix4(G.matrix) },
    aim(id, jump) { sel = id; g.fov = { Cru: 40, Jup: 50, Dip: 62 }[id] || 60; const f = () => { const p = dirOf(id), low = id === "Cru" ? .07 : -.06; return [Math.atan2(-p.x, -p.z), Math.max(.04, Math.asin(p.y) + low)] }; if (jump) { [g.yaw, g.pitch] = f() } else { g.aim = f; clearTimeout(g.at); g.at = setTimeout(() => { g.aim = null; g.idle = 0 }, 2600) } },
    async gyro() { if (gy || got) { evs.forEach(e => removeEventListener(e, ori)); const d = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); g.yaw = Math.atan2(-d.x, -d.z); g.pitch = Math.asin(d.y); gy = null; got = 0; return false } const D2 = window.DeviceOrientationEvent; if (!D2) throw 0; if (D2.requestPermission && await D2.requestPermission() !== "granted") throw 1; evs.forEach(e => addEventListener(e, ori)); await new Promise(q => setTimeout(q, 1200)); if (!gy) { evs.forEach(e => removeEventListener(e, ori)); throw 0 } return true }, g };
  return api;
}
