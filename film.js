/* Hero: a 3D film ribbon unspooling from one reel into the other.
   The free span waves and twists in 3D; frames carry looping video and photographs.
   Talks to app.js through window.FILM and "film:*" events. */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const PROJECTS = window.PROJECTS || [];
const STRIP = window.STRIP || [];
const SITE = window.SITE || {};
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const host = document.getElementById("stage");

function fail() { document.documentElement.classList.add("no-gl"); }

try { start(); } catch (e) { console.error(e); fail(); }

function start() {
  const canvas = document.createElement("canvas");
  canvas.className = "stage__gl";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  if (!renderer.getContext()) return fail();
  host.appendChild(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(-3, 10, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 6, bottom: -6, near: 1, far: 30 });
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.25));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.66; ground.receiveShadow = true;
  scene.add(ground);

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);

  /* ---------- Dimensions (world units: film height = 1) ---------- */
  const FH = 1, WH = 0.7, WW = 1.05, P = 1.16;
  const RF = 1.22;                     // flange radius
  const RL = 1.02, RR = 0.82;          // wound film radius, supply / take-up
  let XR = 5;                          // reel centres at ±XR

  /* ---------- Textures: posters first, videos swapped in one by one after load ---------- */
  const loader = new THREE.TextureLoader();
  const videos = [];
  const texCache = new Map();      // src -> { tex, mats:Set, m }
  const pendingVideos = [];
  function prep(t) { t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }
  function mediaTexture(m, mat) {
    const src = m.type === "video" ? (m.frame || m.src) : m.src;
    let e = texCache.get(src);
    if (!e) {
      const url = m.type === "video" ? (m.framePoster || m.poster) : (m.thumb || m.src);
      const tex = prep(loader.load(url, (t) => fit(t, t.image.width / t.image.height, m.focus)));
      fit(tex, 1.5, m.focus);
      e = { tex, mats: new Set(), m, src };
      texCache.set(src, e);
      if (m.type === "video" && !reduced) pendingVideos.push(e);
    }
    if (mat) e.mats.add(mat);
    return e.tex;
  }
  function loadNextVideo() {
    const e = pendingVideos.shift();
    if (!e) return;
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto", crossOrigin: "anonymous" });
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    let done = false;
    const ready = () => {
      if (done) return; done = true;
      const vt = prep(new THREE.VideoTexture(v));
      fit(vt, v.videoWidth ? v.videoWidth / v.videoHeight : 16 / 9, e.m.focus);
      for (const mat of e.mats) { mat.map = vt; }
      videos.push(v);
      if (inView && pageVisible) v.play().catch(() => {});
      loadNextVideo();
    };
    v.addEventListener("canplaythrough", ready, { once: true });
    v.addEventListener("error", () => { done = true; loadNextVideo(); }, { once: true });
    setTimeout(ready, 8000);
    v.src = e.src;
  }
  const startVideos = () => (window.requestIdleCallback || setTimeout)(() => { loadNextVideo(); loadNextVideo(); }, { timeout: 1500 });
  if (document.readyState === "complete") startVideos(); else addEventListener("load", startVideos, { once: true });
  // cover-fit a texture into the WW×WH window
  function fit(t, a, focus = 0.5) {
    const w = WW / WH;
    if (a > w) { t.repeat.set(w / a, 1); t.offset.set((1 - w / a) / 2, 0); }
    else { t.repeat.set(1, a / w); t.offset.set(0, (1 - a / w) * focus); }
  }

  /* ---------- Film base texture: 3 pitches with perforation and edge print ---------- */
  const PX = 256;
  const baseCanvas = document.createElement("canvas");
  baseCanvas.width = Math.round(3 * P * PX); baseCanvas.height = PX;
  const baseTex = new THREE.CanvasTexture(baseCanvas);
  baseTex.wrapS = THREE.RepeatWrapping;
  baseTex.colorSpace = THREE.SRGBColorSpace;
  baseTex.anisotropy = 8;
  function paintBase() {
    const c = baseCanvas.getContext("2d"), W = baseCanvas.width, H = PX;
    c.clearRect(0, 0, W, H);
    c.fillStyle = "#121110"; c.fillRect(0, 0, W, H);
    const per = (P / 8) * PX, hw = per * 0.52, hh = H * 0.07;
    for (let i = 0; i < 24; i++) {
      const x = i * per + (per - hw) / 2;
      for (const y of [H * 0.035, H - H * 0.035 - hh]) {
        c.save(); c.globalCompositeOperation = "destination-out";
        c.beginPath(); c.roundRect(x, y, hw, hh, 3); c.fill(); c.restore();
      }
    }
    c.fillStyle = "#1c1a18";
    for (let k = 0; k < 3; k++) c.fillRect((k * P + (P - WW) / 2) * PX, ((FH - WH) / 2) * PX, WW * PX, WH * PX);
    c.fillStyle = "#8f8981";
    c.font = `500 ${Math.round(H * 0.042)}px "IBM Plex Mono", ui-monospace, monospace`;
    c.textBaseline = "middle";
    const stock = SITE.filmStock || "IVANOV 400";
    for (let k = 0; k < 3; k++) {
      const x0 = k * P * PX;
      if (k === 0) c.fillText(stock, x0 + 0.12 * PX, H * 0.128);
      c.fillText(`${12 + k}  ▸  ${12 + k}A`, x0 + 0.12 * PX, H - H * 0.128);
    }
    baseTex.needsUpdate = true;
  }
  paintBase();
  document.fonts && document.fonts.ready.then(paintBase);

  /* ---------- Reels ---------- */
  const metal = new THREE.MeshStandardMaterial({ color: 0x1a1918, metalness: 0.85, roughness: 0.34 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x8c8780, metalness: 0.9, roughness: 0.28 });
  const rollSide = new THREE.MeshStandardMaterial({ color: 0x0d0c0b, roughness: 0.6, metalness: 0.1 });
  const ringCanvas = document.createElement("canvas");
  ringCanvas.width = ringCanvas.height = 512;
  {
    const c = ringCanvas.getContext("2d");
    c.fillStyle = "#141312"; c.fillRect(0, 0, 512, 512);
    for (let r = 250; r > 60; r -= 2.2) {
      c.strokeStyle = `rgba(${150 + Math.random() * 40},${140 + Math.random() * 40},${130 + Math.random() * 30},${0.05 + Math.random() * 0.09})`;
      c.lineWidth = 1; c.beginPath(); c.arc(256, 256, r, 0, Math.PI * 2); c.stroke();
    }
  }
  const ringTex = new THREE.CanvasTexture(ringCanvas);
  ringTex.colorSpace = THREE.SRGBColorSpace;
  const rollTop = new THREE.MeshStandardMaterial({ map: ringTex, roughness: 0.5, metalness: 0.2 });

  // flange face: lathe grooves, a ring of ticks and the stock printed round the edge
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = faceCanvas.height = 1024;
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 8;
  faceTex.repeat.set(1 / (2 * RF), 1 / (2 * RF));
  faceTex.offset.set(0.5, 0.5);
  function paintFace() {
    const c = faceCanvas.getContext("2d"), C = 512, k = C / RF;
    c.fillStyle = "#1d1c1b"; c.fillRect(0, 0, 1024, 1024);
    for (let r = 0.1; r < RF; r += 0.006) {
      c.strokeStyle = `rgba(255,250,240,${0.015 + 0.03 * Math.abs(Math.sin(r * 91))})`;
      c.lineWidth = 1; c.beginPath(); c.arc(C, C, r * k, 0, Math.PI * 2); c.stroke();
    }
    c.strokeStyle = "rgba(200,192,182,.35)"; c.lineWidth = 2;
    for (const r of [0.955, 0.985]) { c.beginPath(); c.arc(C, C, r * RF * k, 0, Math.PI * 2); c.stroke(); }
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2, r1 = 0.955 * RF * k, r2 = (i % 10 ? 0.935 : 0.915) * RF * k;
      c.beginPath(); c.moveTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); c.lineTo(C + Math.cos(a) * r2, C + Math.sin(a) * r2); c.stroke();
    }
    const text = ` ${SITE.filmStock || "IVANOV 400"} · 35 MM · BARCELONA · PARIS · SAFETY FILM ·`.repeat(2);
    c.fillStyle = "rgba(205,198,188,.62)";
    c.font = `500 26px "IBM Plex Mono", ui-monospace, monospace`;
    c.textAlign = "center"; c.textBaseline = "middle";
    const R = 0.875 * RF * k, step = (Math.PI * 2) / text.length;
    for (let i = 0; i < text.length; i++) {
      const a = i * step - Math.PI / 2;
      c.save(); c.translate(C + Math.cos(a) * R, C + Math.sin(a) * R); c.rotate(a + Math.PI / 2); c.fillText(text[i], 0, 0); c.restore();
    }
    faceTex.needsUpdate = true;
  }
  paintFace();
  document.fonts && document.fonts.ready.then(paintFace);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, color: 0xffffff, metalness: 0.75, roughness: 0.38 });

  function flangeGeo() {
    const s = new THREE.Shape();
    s.absarc(0, 0, RF, 0, Math.PI * 2, false);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3, h = new THREE.Path();
      h.absarc(Math.cos(a) * RF * 0.52, Math.sin(a) * RF * 0.52, RF * 0.21, 0, Math.PI * 2, true);
      s.holes.push(h);
      for (const d of [-1, 1]) {
        const b = a + Math.PI / 3 + d * 0.22, sh = new THREE.Path();
        sh.absarc(Math.cos(b) * RF * 0.7, Math.sin(b) * RF * 0.7, RF * 0.055, 0, Math.PI * 2, true);
        s.holes.push(sh);
      }
    }
    const c = new THREE.Path(); c.absarc(0, 0, 0.07, 0, Math.PI * 2, true); s.holes.push(c);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 72 });
    g.rotateX(-Math.PI / 2);
    return g;
  }
  const fGeo = flangeGeo();
  const rimGeo = new THREE.TorusGeometry(RF + 0.004, 0.014, 8, 128);
  const screwGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16);
  function makeReel(R) {
    const g = new THREE.Group();
    const top = new THREE.Mesh(fGeo, [faceMat, metal]); top.position.y = FH / 2 + 0.035; g.add(top);
    const bot = new THREE.Mesh(fGeo, [faceMat, metal]); bot.position.y = -FH / 2 - 0.075; g.add(bot);
    for (const y of [FH / 2 + 0.035, -FH / 2 - 0.075]) {
      const rim = new THREE.Mesh(rimGeo, hubMat); rim.rotation.x = Math.PI / 2; rim.position.y = y + 0.015; g.add(rim);
    }
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + Math.PI / 3, sc = new THREE.Mesh(screwGeo, hubMat);
      sc.position.set(Math.cos(a) * 0.2, FH / 2 + 0.085, Math.sin(a) * 0.2); g.add(sc);
    }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.012, R - 0.012, FH - 0.01, 96), [rollSide, rollTop, rollTop]);
    g.add(roll);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, FH + 0.04, 48), hubMat); g.add(hub);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, FH + 0.6, 24), hubMat); pin.position.y = 0.12; g.add(pin);
    scene.add(g);
    return g;
  }
  const reelL = makeReel(RL), reelR = makeReel(RR);

  /* ---------- The curve ---------- */
  const NS = 320;
  const fx = new Float32Array(NS + 1), fy = new Float32Array(NS + 1), fz = new Float32Array(NS + 1), fs = new Float32Array(NS + 1), ft = new Float32Array(NS + 1);
  let Ls = 1, sMin = -Math.PI * RL, sMax = 1;
  let tau = 0, amp = reduced ? 0.6 : 0;   // wave clock and amplitude
  let whip = 0;                           // extra bend from dragging

  function rebuildCurve() {
    const ax = -XR, bx = XR;
    // slow, incommensurate drifts: the shape keeps changing and never repeats exactly
    const m1 = 0.75 + 0.25 * Math.sin(tau * 0.071), m2 = 0.65 + 0.35 * Math.sin(tau * 0.053 + 1.3), m3 = Math.sin(tau * 0.037 + 0.4);
    const k1 = 0.55 + 0.07 * Math.sin(tau * 0.043), k2 = 0.42 + 0.06 * Math.sin(tau * 0.029 + 2.1);
    const az = 1.1 * m1 * (1 + whip * 0.5) * amp, ay = 0.5 * m2 * amp, at = 0.95 * m3 * amp;
    const clear = RF * 1.02;               // the film stays flat until it leaves the reel
    let s = 0, px = 0, py = 0, pz = 0;
    for (let i = 0; i <= NS; i++) {
      const t = i / NS, sm = t * t * (3 - 2 * t);
      const x = ax + (bx - ax) * t;
      const e = Math.max(0, Math.min(1, (Math.min(x - ax, bx - x) - clear) / 1.7)), env = e * e * (3 - 2 * e);
      const y = env * ay * Math.sin(k2 * x + tau * 0.27);
      const z = RL + (RR - RL) * sm + env * az * (Math.sin(k1 * x - tau * 0.42) + 0.25 * Math.sin(1.1 * x + tau * 0.6 + 2.0));
      if (i) s += Math.hypot(x - px, y - py, z - pz);
      fx[i] = x; fy[i] = y; fz[i] = z; fs[i] = s;
      ft[i] = env * at * Math.sin(0.5 * x - tau * 0.3 + 1.1);
      px = x; py = y; pz = z;
    }
    Ls = s; sMin = -Math.PI * RL; sMax = Ls + Math.PI * RR;
  }

  // sample(s) → position, tangent T, binormal B (film height), normal N
  const _o = { p: new THREE.Vector3(), T: new THREE.Vector3(), B: new THREE.Vector3(), N: new THREE.Vector3() };
  const UP = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion();
  function sample(s) {
    const o = _o;
    if (s <= 0 || s >= Ls) {
      const left = s <= 0, R = left ? RL : RR, a = left ? s / R : (s - Ls) / R, cx = left ? -XR : XR;
      o.p.set(cx + R * Math.sin(a), 0, R * Math.cos(a));
      o.T.set(Math.cos(a), 0, -Math.sin(a));
      o.B.copy(UP);
      o.N.set(Math.sin(a), 0, Math.cos(a));
      return o;
    }
    let lo = 0, hi = NS;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (fs[m] < s) lo = m; else hi = m; }
    const k = (s - fs[lo]) / (fs[hi] - fs[lo] || 1);
    o.p.set(fx[lo] + (fx[hi] - fx[lo]) * k, fy[lo] + (fy[hi] - fy[lo]) * k, fz[lo] + (fz[hi] - fz[lo]) * k);
    o.T.set(fx[hi] - fx[lo], fy[hi] - fy[lo], fz[hi] - fz[lo]).normalize();
    o.B.copy(UP).addScaledVector(o.T, -o.T.dot(UP)).normalize();
    const tw = ft[lo] + (ft[hi] - ft[lo]) * k;
    o.B.applyQuaternion(_q.setFromAxisAngle(o.T, tw));
    o.N.crossVectors(o.T, o.B);
    return o;
  }

  /* ---------- Film base ribbon ---------- */
  const SEG = 700;
  const baseGeo = new THREE.BufferGeometry();
  const bPos = new Float32Array((SEG + 1) * 2 * 3), bUv = new Float32Array((SEG + 1) * 2 * 2), bIdx = [];
  for (let i = 0; i < SEG; i++) { const a = i * 2; bIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  baseGeo.setIndex(bIdx);
  baseGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
  baseGeo.setAttribute("uv", new THREE.BufferAttribute(bUv, 2));
  const baseMat = new THREE.MeshBasicMaterial({ map: baseTex, side: THREE.DoubleSide, alphaTest: 0.5, toneMapped: false });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.frustumCulled = false;
  baseMesh.castShadow = true;
  scene.add(baseMesh);

  function updateBase() {
    for (let i = 0; i <= SEG; i++) {
      const s = sMin + ((sMax - sMin) * i) / SEG, o = sample(s);
      for (let side = 0; side < 2; side++) {
        const y = side ? -FH / 2 : FH / 2, j = (i * 2 + side) * 3;
        bPos[j] = o.p.x + o.B.x * y; bPos[j + 1] = o.p.y + o.B.y * y; bPos[j + 2] = o.p.z + o.B.z * y;
        bUv[(i * 2 + side) * 2] = s / (3 * P); bUv[(i * 2 + side) * 2 + 1] = side ? 0 : 1;
      }
    }
    baseGeo.attributes.position.needsUpdate = true;
    baseGeo.attributes.uv.needsUpdate = true;
  }

  /* ---------- Frames ---------- */
  const strip = STRIP.map(([id, k]) => {
    const pi = PROJECTS.findIndex((p) => p.id === id);
    return pi < 0 ? null : { pi, k, project: PROJECTS[pi], media: PROJECTS[pi].media[k] };
  }).filter(Boolean);
  const FSEG = 20;
  let cells = [];
  function buildCells() {
    const need = Math.ceil((sMax - sMin) / P / 3) * 3 + 3;
    if (cells.length === need) return;
    for (const c of cells) { scene.remove(c.mesh); c.mesh.geometry.dispose(); }
    cells = [];
    for (let j = 0; j < need; j++) {
      const f = strip[j % strip.length];
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array((FSEG + 1) * 2 * 3), uv = new Float32Array((FSEG + 1) * 2 * 2), idx = [];
      for (let i = 0; i <= FSEG; i++) { uv[i * 4] = i / FSEG; uv[i * 4 + 1] = 1; uv[i * 4 + 2] = i / FSEG; uv[i * 4 + 3] = 0; }
      for (let i = 0; i < FSEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      geo.setIndex(idx);
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      const sat = { value: 0.3 };
      const mat = new THREE.MeshBasicMaterial({ side: THREE.FrontSide, toneMapped: false });
      mat.map = mediaTexture(f.media, mat);
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uSat = sat;
        sh.fragmentShader = "uniform float uSat;\n" + sh.fragmentShader.replace("#include <map_fragment>",
          "#include <map_fragment>\nfloat lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\ndiffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, uSat) * mix(0.86, 1.0, uSat);");
      };
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.userData.j = j;
      scene.add(mesh);
      cells.push({ j, f, mesh, pos, sat, lift: 0, s: 0 });
    }
  }

  let offset = 0;
  const _v = new THREE.Vector3();
  function updateCells() {
    const R = cells.length * P;
    for (const c of cells) {
      const sc = sMin + ((((c.j * P + offset + P / 2 - sMin) % R) + R) % R);
      c.s = sc;
      const vis = sc - WW / 2 > sMin && sc + WW / 2 < sMax;
      c.mesh.visible = vis;
      if (!vis) continue;
      const target = c === hot ? 1 : 0;
      c.lift += (target - c.lift) * 0.14;
      c.sat.value = 0.3 + 0.7 * c.lift;
      for (let i = 0; i <= FSEG; i++) {
        const s = sc + (i / FSEG - 0.5) * WW, o = sample(s);
        const out = 0.014 + c.lift * 0.2;
        for (let side = 0; side < 2; side++) {
          const y = (side ? -WH / 2 : WH / 2) * (1 + c.lift * 0.04), j = (i * 2 + side) * 3;
          _v.copy(o.p).addScaledVector(o.B, y).addScaledVector(o.N, out);
          c.pos[j] = _v.x; c.pos[j + 1] = _v.y; c.pos[j + 2] = _v.z;
        }
      }
      c.mesh.geometry.attributes.position.needsUpdate = true;
      c.mesh.geometry.computeBoundingSphere();
    }
  }

  /* ---------- Layout ---------- */
  let W = 1, H = 1, halfW = 5;
  function layout() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false);
    const aspect = W / H, tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.aspect = aspect;
    // film height ≈ 12% of the stage on desktop; reels sit on the screen edges
    let D = aspect < 1 ? 1.7 / (tan * aspect) : 5.8 / (2 * tan);
    halfW = D * tan * aspect;
    XR = aspect < 1 ? halfW - 0.05 : Math.min(halfW - 0.35, 9);
    const lookY = aspect < 1 ? 0.55 : 0.75;
    camera.position.set(0, D * 0.2, D);
    camera.lookAt(0, lookY, 0.6);
    camera.updateProjectionMatrix();
    reelL.position.set(-XR, 0, 0);
    reelR.position.set(XR, 0, 0);
    rebuildCurve();
    buildCells();
  }

  /* ---------- Interaction ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hot = null, nowCell = null, pointer = null, dragging = false, moved = false, paused = reduced, inView = true, pageVisible = true;
  let speed = 0, nudge = 0, dragDelta = 0, lastVX = 0, px = 0, py = 0, pid = null, lastT = 0;
  const BASE = 0.34;    // units per second

  function pick() {
    if (!pointer || dragging) return null;
    ndc.set((pointer.x / W) * 2 - 1, -(pointer.y / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(cells.filter((c) => c.mesh.visible).map((c) => c.mesh), false);
    return hits.length ? cells[hits[0].object.userData.j] : null;
  }
  function setHot(c) {
    if (c === hot) return;
    hot = c;
    host.classList.toggle("is-hot", !!c);
    if (c) emitNow(c, true);
  }
  function emitNow(c, hover) {
    dispatchEvent(new CustomEvent("film:now", { detail: { index: c.f.pi, k: c.f.k, hover } }));
  }

  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top, type: e.pointerType };
    if (e.pointerId === pid) {
      const dx = e.clientX - px, dy = e.clientY - py;
      if (!dragging) {
        if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
          dragging = true; moved = true; host.classList.add("is-dragging"); setHot(null);
          try { canvas.setPointerCapture(pid); } catch (_) {}
        } else if (Math.abs(dy) > 10) { pid = null; return; } else return;
      }
      const now = performance.now();
      const du = dx * (2 * halfW / W);
      lastVX = du / Math.max(1, now - lastT) * 1000; lastT = now;
      dragDelta += du; px = e.clientX; py = e.clientY;
    }
  });
  canvas.addEventListener("pointerleave", () => { if (!dragging) { pointer = null; setHot(null); } });
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    pid = e.pointerId; px = e.clientX; py = e.clientY; moved = false; lastT = performance.now(); lastVX = 0;
  });
  const endDrag = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    if (dragging) {
      dragging = false; host.classList.remove("is-dragging");
      nudge += Math.max(-14, Math.min(14, lastVX)) * 0.35;
      setTimeout(() => (moved = false), 0);
    }
  };
  addEventListener("pointerup", endDrag);
  addEventListener("pointercancel", endDrag);
  canvas.addEventListener("click", (e) => {
    if (moved) return;
    const r = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top, type: "mouse" };
    const c = pick();
    if (c) dispatchEvent(new CustomEvent("film:open", { detail: { index: c.f.pi, k: c.f.k } }));
  });
  canvas.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); nudge -= e.deltaX * 0.012; }
  }, { passive: false });

  window.FILM = {
    scrub(dir) { nudge += dir * P * 2; },
    pause(v) { paused = v; },
    get paused() { return paused; },
    openCurrent() { if (nowCell) dispatchEvent(new CustomEvent("film:open", { detail: { index: nowCell.f.pi, k: nowCell.f.k } })); },
  };

  new IntersectionObserver(([en]) => { inView = en.isIntersecting; syncVideos(); }).observe(host);
  document.addEventListener("visibilitychange", () => { pageVisible = !document.hidden; syncVideos(); });
  function syncVideos() {
    for (const v of videos) {
      if (inView && pageVisible) v.play().catch(() => {}); else v.pause();
    }
  }

  /* ---------- Loop ---------- */
  let last = performance.now(), t0 = last;
  function frame(t) {
    requestAnimationFrame(frame);
    if (!inView || !pageVisible) { last = t; return; }
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    const intro = Math.min(1, (t - t0) / 2200), ease = 1 - Math.pow(1 - intro, 3);

    if (!reduced) {
      amp = 0.25 + 0.75 * ease;
      tau += dt * (hot ? 0.25 : 1);
    }
    const c = pick();
    if (pointer && pointer.type === "mouse") setHot(c);
    host.style.cursor = dragging ? "grabbing" : c ? "pointer" : "grab";

    const target = hot || paused || dragging ? 0 : BASE;
    speed += (target - speed) * Math.min(1, dt * (hot ? 6 : 2));
    let delta = speed * dt + (reduced ? 0 : (1 - ease) * 4.5 * dt);
    if (Math.abs(nudge) > 0.001) { const d = nudge * Math.min(1, dt * 6); delta += d; nudge -= d; }
    delta += dragDelta; dragDelta = 0;
    offset += delta;
    whip += (Math.min(1.4, Math.abs(delta) / Math.max(dt, 0.001) / 3) - whip) * Math.min(1, dt * 3);

    rebuildCurve();
    baseTex.offset.x = -offset / (3 * P);
    updateBase();
    updateCells();
    reelL.rotation.y = offset / RL;
    reelR.rotation.y = offset / RR;

    // the frame nearest the middle of the free span is "now showing"
    if (!hot) {
      let best = null, bd = Infinity;
      for (const cl of cells) { const d = Math.abs(cl.s - Ls / 2); if (cl.mesh.visible && d < bd) { bd = d; best = cl; } }
      if (best && (!nowCell || best.f !== nowCell.f)) { nowCell = best; emitNow(best, false); }
    }
    renderer.render(scene, camera);
  }

  new ResizeObserver(layout).observe(host);
  layout();
  syncVideos();
  host.classList.add("is-ready");
  requestAnimationFrame(frame);
}
