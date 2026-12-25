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
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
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

  const camera = new THREE.PerspectiveCamera(24, 1, 1, 80);

  /* ---------- Dimensions (world units: film height = 1) ---------- */
  const FH = 1, WH = 0.7, WW = 1.05, P = 1.16;
  const RF = 1.22;                     // flange radius
  const RL = 1.02, RR = 0.82;          // wound film radius, supply / take-up
  let XR = 5;                          // reel centres at ±XR

  /* ---------- Textures: posters first, videos swapped in one by one after load ---------- */
  const loader = new THREE.TextureLoader();
  const videos = [];
  const texCache = new Map();      // src -> { tex, m, v }; tex turns from the poster into the video once it can play
  const pendingVideos = [];
  function prep(t) { t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }
  let slots = 0;                   // how many videos may be fetched at once (0 until the page has loaded)
  function mediaTexture(m) {
    const src = m.type === "video" ? (m.frame || m.src) : m.src;
    let e = texCache.get(src);
    if (!e) {
      const url = m.type === "video" ? (m.framePoster || m.poster) : (m.thumb || m.src);
      const tex = prep(loader.load(url, (t) => fit(t, t.image.width / t.image.height, m.focus)));
      fit(tex, 1.5, m.focus);
      e = { tex, m, src, v: null };
      texCache.set(src, e);
      if (m.type === "video" && !reduced) { pendingVideos.push(e); loadNextVideo(); }
    }
    return e.tex;
  }
  function loadNextVideo() {
    // only clips that are out on the film: the rest wait for their turn, so a phone fetches three of them and not seventeen
    if (!slots || !pendingVideos.length) return;
    const on = new Set(cells.filter((c) => c.mesh.visible).map((c) => c.f.media)), i = pendingVideos.findIndex((e) => on.has(e.m));
    if (i < 0) return;
    slots--;
    const [e] = pendingVideos.splice(i, 1);
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "auto", crossOrigin: "anonymous" });
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    let done = false;
    const ready = () => {
      if (done) return; done = true;
      const vt = prep(new THREE.VideoTexture(v));
      fit(vt, v.videoWidth ? v.videoWidth / v.videoHeight : 16 / 9, e.m.focus);
      e.tex = vt; e.v = v;
      for (const c of cells) if (c.f.media === e.m) c.mesh.material.map = vt;
      videos.push(v);
      syncVideos();
      slots++; loadNextVideo();
    };
    v.addEventListener("canplaythrough", ready, { once: true });
    v.addEventListener("error", () => { if (done) return; done = true; slots++; loadNextVideo(); }, { once: true });
    setTimeout(ready, 8000);
    v.src = e.src;
  }
  const startVideos = () => (window.requestIdleCallback || setTimeout)(() => { slots = 2; loadNextVideo(); loadNextVideo(); }, { timeout: 1500 });
  if (document.readyState === "complete") startVideos(); else addEventListener("load", startVideos, { once: true });
  // cover-fit a texture into the WW×WH window
  function fit(t, a, focus = 0.5) {
    const w = WW / WH;
    if (a > w) { t.repeat.set(w / a, 1); t.offset.set((1 - w / a) / 2, 0); }
    else { t.repeat.set(1, a / w); t.offset.set(0, (1 - a / w) * focus); }
  }

  /* ---------- Film base texture: 3 pitches with perforation and edge print ---------- */
  const PX = 512;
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
        c.beginPath(); c.roundRect(x, y, hw, hh, 6); c.fill(); c.restore();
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
    // the cut edge of the film catches the light
    c.fillStyle = "rgba(255, 236, 208, .34)"; c.fillRect(0, 0, W, 3);
    c.fillStyle = "rgba(255, 236, 208, .16)"; c.fillRect(0, H - 3, W, 3);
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
  const nodes = () => new Float32Array(NS + 1);
  const fx = nodes(), fy = nodes(), fz = nodes(), fs = nodes(), ft = nodes();
  const tx = nodes(), ty = nodes(), tz = nodes();   // smooth tangent at every node
  let Ls = 1, sMin = -Math.PI * RL, sMax = 1;
  let tau = 0, amp = reduced ? 0.6 : 0;   // wave clock and amplitude
  let whip = 0;                           // extra bend from dragging

  // How far the film may turn away from the viewer. Past ~40° a frame is seen almost edge-on and looks squashed.
  const MAX_Z = 0.8, MAX_Y = 0.4, MAX_TWIST = 0.42;
  const CALM = { from: -0.5, to: 0.05, y: 0.86, z: 0.74 };
  function rebuildCurve() {
    const ax = -XR, bx = XR;
    // the film stays flat until it leaves the reels; h = half of the free span between them
    const h = Math.max(0.2, XR - RF * 1.02), room = Math.min(1, h / 3);
    // slow, incommensurate drifts: the shape keeps changing and never repeats exactly
    const m1 = 0.75 + 0.25 * Math.sin(tau * 0.071), m2 = 0.65 + 0.35 * Math.sin(tau * 0.053 + 1.3), m3 = Math.sin(tau * 0.037 + 0.4);
    // waves are measured in spans, not in screen units, so a phone gets the same gentle bend as a desktop
    const k1 = (0.55 + 0.07 * Math.sin(tau * 0.043)) / room, k2 = (0.42 + 0.06 * Math.sin(tau * 0.029 + 2.1)) / room;
    const az = 1.1 * room * m1 * (1 + whip * 0.25) * amp, ay = (phone ? 0.2 : 0.5) * room * m2 * amp;       // a phone has less room for the name, so there the film swings less
    const at = MAX_TWIST * Math.min(1, 0.45 + room * 0.55) * m3 * amp;
    let sz = 0, sy = 0, wz = 0, wy = 0;
    // the surname stands on the right: there the film runs calmer, so it covers the feet of every letter by about the same
    for (let i = 0; i <= NS; i++) {
      const x = ax + ((bx - ax) * i) / NS, u = Math.min(1, Math.abs(x) / h);
      // one smooth bump over the whole free span: flat at both reels, no corner anywhere, the middle included
      const env = Math.pow(1 - u * u, 2);
      const c = Math.max(0, Math.min(1, (x / h - CALM.from) / (CALM.to - CALM.from))), side = c * c * (3 - 2 * c);
      const y = env * ay * (1 - CALM.y * side) * Math.sin(k2 * x + tau * 0.27);
      const z = env * az * (1 - CALM.z * side) * (Math.sin(k1 * x - tau * 0.42) + 0.25 * Math.sin(2 * k1 * x + tau * 0.6 + 2.0));
      if (i) { const dx = x - fx[i - 1]; sz = Math.max(sz, Math.abs(z - wz) / dx); sy = Math.max(sy, Math.abs(y - wy) / dx); }
      fx[i] = x; fy[i] = y; fz[i] = z; ft[i] = env * at * Math.sin((0.5 / room) * x - tau * 0.3 + 1.1);
      wz = z; wy = y;
    }
    // soft ceiling on the steepest slope: gentle shapes pass untouched, wild ones are scaled down as a whole
    const cap = (v, m) => (v > 1e-5 ? (m * Math.tanh(v / m)) / v : 1);
    const cz = cap(sz, MAX_Z), cy = cap(sy, MAX_Y);
    let s = 0;
    for (let i = 0; i <= NS; i++) {
      const t = i / NS;
      fy[i] *= cy;
      fz[i] = fz[i] * cz + RL + (RR - RL) * t * t * (3 - 2 * t);
      if (i) s += Math.hypot(fx[i] - fx[i - 1], fy[i] - fy[i - 1], fz[i] - fz[i - 1]);
      fs[i] = s;
    }
    for (let i = 0; i <= NS; i++) {
      const p = Math.max(0, i - 1), n = Math.min(NS, i + 1), dx = fx[n] - fx[p], dy = fy[n] - fy[p], dz = fz[n] - fz[p], l = Math.hypot(dx, dy, dz);
      tx[i] = dx / l; ty[i] = dy / l; tz[i] = dz / l;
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
    o.T.set(tx[lo] + (tx[hi] - tx[lo]) * k, ty[lo] + (ty[hi] - ty[lo]) * k, tz[lo] + (tz[hi] - tz[lo]) * k).normalize();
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

  /* ---------- Light behind the film ----------
     The name stands behind the strip. Black letters showed through the perforations and melted into the black film,
     so now and then they looked as if they lay on top of it. A band of paper travels right behind the film:
     the holes stay light, and a hair of it shows above the edge, so the film always reads as the nearer thing. */
  const ROWS = [[0.513, 1], [-0.5, 1]];
  const glowGeo = new THREE.BufferGeometry(), GS = 160;
  const gPos = new Float32Array((GS + 1) * ROWS.length * 3), gCol = new Float32Array((GS + 1) * ROWS.length * 4), gIdx = [];
  for (let i = 0; i < GS; i++) for (let k = 0; k < ROWS.length - 1; k++) {
    const a = i * ROWS.length + k, b = a + ROWS.length;
    gIdx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  glowGeo.setIndex(gIdx);
  glowGeo.setAttribute("position", new THREE.BufferAttribute(gPos, 3));
  glowGeo.setAttribute("color", new THREE.BufferAttribute(gCol, 4));
  const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  glow.frustumCulled = false;
  glow.renderOrder = 1;
  scene.add(glow);
  const paper = new THREE.Color(getComputedStyle(host).getPropertyValue("--film-light").trim() || "#F4EDE1");
  function updateGlow() {
    for (let i = 0; i <= GS; i++) {
      const t = i / GS, o = sample(t * Ls);
      // fades towards the reels: there the film lies on metal, not on paper
      const e = Math.max(0, Math.min(1, (Math.min(t, 1 - t) * Ls - 1.25) / 0.7)), end = e * e * (3 - 2 * e);
      for (let k = 0; k < ROWS.length; k++) {
        const y = ROWS[k][0] * FH, n = (i * ROWS.length + k), j = n * 3;
        gPos[j] = o.p.x + o.B.x * y - o.N.x * 0.03; gPos[j + 1] = o.p.y + o.B.y * y - o.N.y * 0.03; gPos[j + 2] = o.p.z + o.B.z * y - o.N.z * 0.03;
        gCol[n * 4] = paper.r; gCol[n * 4 + 1] = paper.g; gCol[n * 4 + 2] = paper.b; gCol[n * 4 + 3] = ROWS[k][1] * end;
      }
    }
    glowGeo.attributes.position.needsUpdate = true;
    glowGeo.attributes.color.needsUpdate = true;
  }

  function updateBase() {
    updateGlow();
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
    const need = Math.ceil((sMax - sMin) * 1.1 / P / 3) * 3 + 3;   // spare frames: the span gets longer when it waves
    if (cells.length === need) return;
    for (const c of cells) { scene.remove(c.mesh); c.mesh.geometry.dispose(); }
    cells = [];
    for (let j = 0; j < need; j++) {
      const f = strip[j % strip.length];   // provisional: updateCells picks the real one by its place on the film
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array((FSEG + 1) * 2 * 3), uv = new Float32Array((FSEG + 1) * 2 * 2), idx = [];
      for (let i = 0; i <= FSEG; i++) { uv[i * 4] = i / FSEG; uv[i * 4 + 1] = 1; uv[i * 4 + 2] = i / FSEG; uv[i * 4 + 3] = 0; }
      for (let i = 0; i < FSEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      geo.setIndex(idx);
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      const sat = { value: 0.6 };
      const mat = new THREE.MeshBasicMaterial({ side: THREE.FrontSide, toneMapped: false });
      mat.map = mediaTexture(f.media);
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uSat = sat;
        sh.fragmentShader = "uniform float uSat;\n" + sh.fragmentShader.replace("#include <map_fragment>",
          "#include <map_fragment>\nfloat lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\ndiffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, uSat) * mix(0.8, 1.0, uSat);");
      };
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.userData.j = j;
      scene.add(mesh);
      cells.push({ j, f, n: j, mesh, pos, sat, lift: 0, s: 0 });
    }
  }

  const touch = matchMedia("(hover: none)").matches;
  let offset = 0;
  const _v = new THREE.Vector3();
  function updateCells() {
    const R = cells.length * P;
    for (const c of cells) {
      const sc = sMin + ((((c.j * P + offset + P / 2 - sMin) % R) + R) % R);
      c.s = sc;
      // the film is one endless sequence: a cell that wraps round picks up the next picture, so nothing repeats early
      const n = Math.round((sc - offset - P / 2) / P);
      if (n !== c.n) {
        c.n = n;
        c.f = strip[((n % strip.length) + strip.length) % strip.length];
        c.mesh.material.map = mediaTexture(c.f.media);
      }
      const vis = sc - WW / 2 > sMin && sc + WW / 2 < sMax;
      c.mesh.visible = vis;
      if (!vis) continue;
      const target = c === hot ? 1 : 0;
      c.lift += (target - c.lift) * 0.14;
      // touch screens have no hover: there the frame passing the middle comes up in full colour by itself
      const mid = touch ? Math.max(0, 1 - Math.abs(sc - Ls / 2) / (P * 0.9)) : 0;
      c.sat.value = 0.6 + 0.4 * Math.max(c.lift, mid * mid * (3 - 2 * mid));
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
  let W = 1, H = 1, halfW = 5, phone = false;
  function layout() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false);
    const aspect = W / H, tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.aspect = aspect;
    // film height ≈ 12% of the stage on desktop; reels sit on the screen edges
    const narrow = aspect < 1;
    phone = W <= 600 && narrow;
    let D = narrow ? (phone ? Math.min(1.36, Math.max(1.1, 1.1 + (aspect - 0.46) * 1.7)) : 1.7) / (tan * aspect) : 5.8 / (2 * tan);
    halfW = D * tan * aspect;
    // on a phone the reels slide half off the screen, which leaves the film room to bend
    XR = Math.max(RF + 0.95, narrow ? halfW + (phone ? 1.02 : 0.86) : Math.min(halfW - 0.35, 9));
    let lookY = narrow ? 0.3 : 0.75;
    if (phone) {
      // on a phone the name stands right under the header and the film right under the name: aim the camera so that the film lands there
      const name = document.querySelector(".hero__name"), half = FH / 2 * H / (2 * D * tan), y = 74 + (name ? name.offsetHeight : 0) * 0.92 + half + Math.max(0, H - 690) * 0.36;
      lookY = D * 0.2 + (D - 0.6) * Math.tan(Math.atan((-D * 0.2) / (D - RL)) - Math.atan((1 - 2 * y / H) * tan));
    }
    camera.position.set(0, D * 0.2, D);
    camera.lookAt(0, lookY, 0.6);
    camera.updateProjectionMatrix();
    reelL.position.set(-XR, 0, 0);
    reelR.position.set(XR, 0, 0);
    rebuildCurve();
    buildCells();
    if (ready) paint();       // a resized canvas is blank until the next frame: draw at once, so it never flashes or stretches
  }
  let ready = false;
  function paint() { updateBase(); updateCells(); renderer.render(scene, camera); }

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
  /* The wheel winds the film while the pointer is on it; anywhere else the page scrolls as usual.
     A visitor who only wants to get down the page is never held: after a dozen frames wound in one go the page takes over,
     and the film takes the wheel back as soon as the mouse moves. */
  let wound = 0, held = false, lastWheel = 0;
  const HOLD = 2600;                      // px of wheel the film keeps before letting the page go
  const onFilm = () => {
    if (!pointer || pointer.type !== "mouse") return false;
    baseGeo.computeBoundingSphere();
    // the film breathes: a finger's width above and below its edges still counts
    return [0, -34, 34].some((d) => {
      ndc.set((pointer.x / W) * 2 - 1, -((pointer.y + d) / H) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.intersectObject(baseMesh, false).length > 0;
    });
  };
  canvas.addEventListener("pointermove", (e) => { if (Math.hypot(e.movementX, e.movementY) > 1) wound = 0; });
  // a turn of the wheel belongs to whoever got its first notch: a page on its way through the hero is not caught by the film, and the other way round
  addEventListener("wheel", (e) => { if (!e.defaultPrevented) held = false; lastWheel = performance.now(); }, { passive: true });
  canvas.addEventListener("wheel", (e) => {
    if (e.ctrlKey) return;                // pinch zoom
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
    const dx = e.deltaX * unit, dy = e.deltaY * unit, side = Math.abs(dx) > Math.abs(dy), same = performance.now() - lastWheel < 220;
    if (!side && (wound > HOLD || (same ? !held : scrollY > innerHeight * .3 || !onFilm()))) return;
    e.preventDefault();
    held = true;
    const d = side ? dx : dy;
    wound += Math.abs(d);
    nudge -= Math.max(-240, Math.min(240, d)) * 0.0085;
    dispatchEvent(new CustomEvent("film:wound"));
  }, { passive: false });

  /* ---------- The name stands on the film ----------
     The film drifts, the letters do not. So look ahead: take the lowest line the upper edge of the film ever reaches
     under the surname and lower the name to it. From then on the film always covers the feet of the letters. */
  const nameEl = document.querySelector(".hero__name"), lastLine = document.querySelector(".hero__l2");
  function settle() {
    if (!nameEl || !lastLine) return;
    const held = nameEl.style.getPropertyValue("--sink");
    nameEl.style.transition = "none"; nameEl.style.setProperty("--sink", "0px");       // measured at rest, not half-way through its glide
    const css = getComputedStyle(lastLine), m = document.createElement("canvas").getContext("2d");
    m.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    const f = m.measureText("I"), cap = f.actualBoundingBoxAscent, box = lastLine.getBoundingClientRect(), top = host.getBoundingClientRect().top;
    const base = box.top - top + (box.height - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent;
    const range = document.createRange(); range.selectNodeContents(lastLine);
    const word = range.getBoundingClientRect(), keep = [tau, amp, whip], edge = [];
    amp = reduced ? 0.6 : 1; whip = 0;
    for (let q = 0; q < (reduced ? 1 : 56); q++) {
      if (!reduced) tau = q * 13.7;
      rebuildCurve();
      let x0 = 0, y0 = 0, low = -1e9;
      for (let i = 0; i <= 90; i++) {
        const o = sample((i / 90) * Ls);
        _v.copy(o.p).addScaledVector(o.B, FH / 2).project(camera);
        const x = ((_v.x + 1) / 2) * W, y = ((1 - _v.y) / 2) * H;
        if (i && x > word.left + word.width * 0.03 && x0 < word.right - word.width * 0.03) low = Math.max(low, y, y0);
        x0 = x; y0 = y;
      }
      edge.push(low);
    }
    [tau, amp, whip] = keep;
    rebuildCurve();
    edge.sort((a, b) => a - b);
    const line = edge[Math.floor(edge.length * 0.96)];
    if (held) nameEl.style.setProperty("--sink", held); else nameEl.style.removeProperty("--sink");
    void nameEl.offsetWidth; nameEl.style.transition = "";
    nameEl.style.setProperty("--sink", `${(line + cap * 0.07 - base).toFixed(1)}px`);
    settle.info = { cap, base, range: [edge[0], line, edge[edge.length - 1]].map((v) => +((v - line) / cap).toFixed(2)), sink: +((line + cap * 0.07 - base) / cap).toFixed(2) };
  }
  document.fonts && document.fonts.ready.then(settle);

  window.FILM = {
    get name() { return settle.info; },
    scrub(dir) { nudge += dir * P * 2; },
    pause(v) { paused = v; },
    get paused() { return paused; },
    openCurrent() { if (nowCell) dispatchEvent(new CustomEvent("film:open", { detail: { index: nowCell.f.pi, k: nowCell.f.k } })); },
  };

  new IntersectionObserver(([en]) => { inView = en.isIntersecting; syncVideos(); }).observe(host);
  document.addEventListener("visibilitychange", () => { pageVisible = !document.hidden; syncVideos(); });
  function syncVideos() {
    // only the clips that are out on the film right now play; the ones wound on a reel wait
    const on = new Set(cells.filter((c) => c.mesh.visible).map((c) => c.f.media));
    for (const e of texCache.values()) {
      if (!e.v) continue;
      if (inView && pageVisible && on.has(e.m)) { if (e.v.paused) e.v.play().catch(() => {}); } else if (!e.v.paused) e.v.pause();
    }
    if (inView && pageVisible) for (let n = slots; n > 0; n--) loadNextVideo();
  }

  /* ---------- Loop ---------- */
  let last = performance.now(), t0 = last, nowF = null, syncT = 0;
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
    ready = true;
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
      if (best && (best !== nowCell || best.f !== nowF)) { nowCell = best; nowF = best.f; emitNow(best, false); }
      if (t - syncT > 400) { syncT = t; syncVideos(); }
    }
    renderer.render(scene, camera);
  }

  new ResizeObserver(() => { layout(); settle(); }).observe(host);
  layout();
  settle();
  syncVideos();
  host.classList.add("is-ready");
  requestAnimationFrame(frame);
}
