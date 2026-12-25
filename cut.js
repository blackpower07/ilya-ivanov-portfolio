/* The edit on the page: seven sunsets cut on the sun. The scroll is the playhead, the desk under the picture is a working timeline:
   titles, picture, the position of the sun and the sound. Raw / Edited shows the same moments straight from the camera.
   Every picture is scaled and shifted so that its sun stands on one point of the screen (projects.js, window.CUT:
   sun = its place in the clip, rs = its place in the untouched frame, a = [start, length] of its loop in media/a/suns.m4a, w = the drawn waveform, 24 columns a second).
   Places, dates, file names and notes are read from the buttons of the timeline, so the texts stay in _build/. */
(() => {
  "use strict";
  const sec = document.getElementById("editing"), CUT = window.CUT;
  if (!sec || !CUT) return;
  const $ = (id) => document.getElementById(id), SVG = "http://www.w3.org/2000/svg";
  const view = $("cutView"), shotsBox = $("cutShots"), ring = $("cutRing"), wipe = $("cutWipe"), place = $("cutPlace");
  const win = $("cutTl"), lanes = $("cutLanes"), head = $("cutHead"), tcEl = $("cutTc"), play = $("cutPlay"), rawBtn = $("cutRaw"), sndBtn = $("cutSnd");
  const keys = $("cutKeys"), ruler = $("cutRuler"), titles = $("cutTitles"), wave = $("cutWave"), lit = $("cutLit");
  const btns = [...$("cutTrack").querySelectorAll("button")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, lite = window.LITE, N = CUT.length;
  const strong = (navigator.hardwareConcurrency || 4) >= 8;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
  const MOVE = 1.7;                         // seconds the first shot takes to bring the sun to its place
  const LEAD = .45, XF = .4;                // every sound starts this much before its picture and takes this long to come in
  const starts = []; let T = 0;
  CUT.forEach((c) => { starts.push(T); T += c.t; });
  const END = .8;                           // the edit takes this share of the scroll, the rest is the row of suns

  /* ---------- shots ---------- */
  const shots = CUT.map((c, i) => {
    const el = document.createElement("div");
    el.className = "shot"; el.style.zIndex = i + 1;
    el.innerHTML = `<video muted loop playsinline preload="none"></video>`;
    shotsBox.appendChild(el);
    return { el, v: el.firstChild, c, src: "", box: [0, 0, 0, 0] };
  });
  const load = (s) => {
    if (lite) return;
    const src = window.CLIP_FOR(s.c, W <= 600 ? 900 : s.box[2]);
    if (s.src) return;
    s.src = src; s.v.src = src; s.v.preload = "auto";
    s.v.addEventListener("error", () => { if (s.v.src !== s.c.src) { s.v.src = s.c.src; if (s.on) s.v.play().catch(() => {}); } }, { once: true });
  };
  const run = (s, on) => { if (s.on === on) return; s.on = on; if (lite || !s.src) return; if (on) s.v.play().catch(() => {}); else s.v.pause(); };
  // the untouched footage is fetched only when somebody asks to see it
  const addRaw = () => shots.forEach((s) => {
    if (s.r) return;
    const d = document.createElement("div"); d.className = "shot__raw";
    d.innerHTML = `<video muted loop playsinline preload="none" poster="${s.c.rawPoster}"></video>`;
    s.el.appendChild(d); s.r = d.firstChild; cover(s);
  });
  const cover = (s) => { const w = Math.max(W, H * 16 / 9), h = w * 9 / 16; s.r.style.cssText = `width:${w}px;height:${h}px;left:${(W - w) / 2}px;top:${(H - h) / 2}px`; };
  const runRaw = (s, on) => { if (!s.r || lite) return; if (on && !s.r.src) s.r.src = s.c.raw; if (on === !!s.ron) return; s.ron = on; if (on) s.r.play().catch(() => {}); else s.r.pause(); };

  /* ---------- timeline ---------- */
  const url = (u) => `url("${new URL(u, document.baseURI).href}")`;
  const info = btns.map((b) => ({ name: b.textContent, date: b.dataset.date, file: b.dataset.file, note: b.dataset.note, lane: b.dataset.lane }));
  btns.forEach((b, i) => {
    const li = b.parentElement, c = CUT[i];
    li.style.left = starts[i] / T * 100 + "%"; li.style.width = `calc(${c.t / T * 100}% - 2px)`;
    b.style.setProperty("--pic", url(c.framePoster)); b.style.setProperty("--raw", url(c.rawPoster));
    b.setAttribute("aria-label", info[i].name + ", " + info[i].date);
    b.innerHTML = `<span class="mono">${info[i].file}</span>`;
    titles.insertAdjacentHTML("beforeend", `<span style="left:${(starts[i] + .06) / T * 100}%;width:${(c.t - .12) / T * 100}%">${info[i].name}</span>`);
  });
  const tips = [...titles.children];
  const tc = (t) => { const f = Math.round(t * 25), s = Math.floor(f / 25); return `00:00:${String(s).padStart(2, "0")}:${String(f % 25).padStart(2, "0")}`; };

  let W = 0, H = 0, WW = 0, TW = 0, KH = 0, VH = 0, ax = .5, ay = .4, shown = -1, state = "", now = 0, tNow = 0, strips = false;       // strips: the pictures are cut into the row of suns
  const x = (t) => t / T * TW;
  function layout() {
    W = view.clientWidth; H = view.clientHeight; WW = win.clientWidth;
    const phone = W <= 600;
    TW = Math.round(WW * (phone ? 2.2 : W <= 940 ? 1.4 : 1));        // a small screen shows a part of the timeline, and it slides under the playhead
    lanes.style.width = TW + "px";
    // the point where every sun stands: a compromise that asks the least enlargement of all seven
    ax = phone ? .5 : .58; ay = phone ? .33 : .37;
    for (const s of shots) {
      const [sx, sy] = s.c.sun;
      const w = Math.max(W * Math.max(ax / sx, (1 - ax) / (1 - sx)), H * Math.max(ay / sy, (1 - ay) / (1 - sy)) * 16 / 9) * 1.002;
      s.box = [ax * W - sx * w, ay * H - sy * w * 9 / 16, w, w * 9 / 16];
      s.v.style.width = w + "px"; s.v.style.height = w * 9 / 16 + "px";
      if (s.r) cover(s);
    }
    ruler.style.setProperty("--ticks", Math.round(T * 5));
    ruler.innerHTML = "";
    for (let s = 0; s < T - .5; s += 2) ruler.insertAdjacentHTML("beforeend", `<span style="left:${s / T * 100}%">00:${String(s).padStart(2, "0")}</span>`);
    KH = keys.clientHeight; VH = wave.clientHeight;
    for (const [el, h] of [[keys, KH], [wave, VH], [lit, VH]]) el.setAttribute("viewBox", `0 0 ${TW} ${h}`);
    keyF = waveK = shown = -1; state = "";
    draw();
  }
  // the sun's lane: in the footage every sun stands at its own height; the edit brings them to one line
  const dy = CUT.map((c) => c.rs[1] - .37), dmax = Math.max(...dy.map(Math.abs));
  let keyF = -1, waveK = -1;
  function drawKeys(f) {
    f = Math.round(f * 200) / 200; if (f === keyF) return; keyF = f;
    const mid = KH / 2, y = dy.map((d) => (mid + d / dmax * (mid - 5) * (1 - f)).toFixed(1));
    let p = `M0 ${y[0]}`, d = "";
    starts.forEach((s, i) => {
      const px = x(s) + 7; if (i) p += `H${x(s).toFixed(1)}V${y[i]}`;
      d += `<rect x="${(px - 4).toFixed(1)}" y="${y[i] - 4}" width="8" height="8" transform="rotate(45 ${px.toFixed(1)} ${y[i]})"/>`;
    });
    keys.innerHTML = `<path d="${p}H${TW}"/>${d}`;
  }
  // the sound: slanted edges are the fades, and each clip begins before the cut above it
  const region = (i, k) => [i ? starts[i] - LEAD * k : 0, i < N - 1 ? starts[i + 1] - LEAD * k + XF * k : T, i ? XF * k : 0, i < N - 1 ? XF * k : 0];
  function drawWave(k) {
    k = Math.round(k * 50) / 50; if (k === waveK) return; waveK = k;
    const mid = VH / 2, step = W <= 600 ? 3 : 4; let body = "", line = "";
    CUT.forEach((c, i) => {
      const [a, b, fi, fo] = region(i, k), X0 = x(a) + (i ? .5 : 0), X1 = x(b) - (i < N - 1 ? 1 : 0);
      body += `M${X0.toFixed(1)} ${VH}L${x(a + fi).toFixed(1)} 0H${x(b - fo).toFixed(1)}L${X1.toFixed(1)} ${VH}Z`;
      for (let px = Math.ceil(X0 / step) * step + step / 2; px < X1; px += step) {
        const u = px / TW * T - a, env = Math.min(fi ? clamp(u / fi, 0, 1) : 1, fo ? clamp((b - a - u) / fo, 0, 1) : 1);
        const h = Math.max(.7, parseInt(c.w[Math.min(c.w.length - 1, Math.floor(u * 24))], 36) / 35 * env * (mid - 2));
        line += `M${px} ${(mid - h).toFixed(1)}V${(mid + h).toFixed(1)}`;
      }
    });
    wave.innerHTML = `<path class="b" d="${body}"/><path class="w" d="${line}"/>`; lit.innerHTML = `<path class="w" d="${line}"/>`;
  }

  /* ---------- one picture for the scroll position ---------- */
  let raf = 0, inView = false;
  function draw() {
    raf = 0;
    const r = sec.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    const t = tNow = Math.min(T, p / END * T), q = clamp((p - END) / (1 - END) * 1.12, 0, 1);
    let i = 0; while (i < N - 1 && t >= starts[i + 1]) i++;
    now = i; near = r.top < innerHeight * .45 && r.bottom > innerHeight * .55;
    if (q > 0 && raw) setRaw(false);
    if (near && !bytes && !lite) file().catch(() => { bytes = null; });

    if (TW > WW) lanes.style.transform = `translate3d(${(-(TW - WW) * t / T).toFixed(1)}px,0,0)`; else lanes.style.transform = "";
    head.style.transform = `translate3d(${clamp(t / T * WW, 1, WW - 7).toFixed(1)}px,0,0)`;
    lit.style.clipPath = `inset(0 ${(TW - x(t)).toFixed(1)}px 0 0)`;
    drawKeys(Math.min(ease(clamp(t / MOVE, 0, 1)), 1 - rk)); drawWave(1 - rk);
    tcEl.textContent = W <= 600 ? tc(t).slice(3) : tc(t);
    const st = q > .16 ? "end" : t > MOVE + .15 ? "run" : "intro";
    if (st !== state) { state = st; sec.dataset.state = st; rawBtn.disabled = st === "end"; }
    view.style.setProperty("--wipe", (rk * 100).toFixed(2) + "%"); wipe.style.opacity = rk > 0 && rk < 1 ? 1 : 0;

    // first shot: the camera finds the sun and carries it to its place
    const s0 = shots[0];
    if (i === 0) {
      const k = ease(clamp(t / MOVE, 0, 1)), cw = Math.max(W, H * 16 / 9), ch = cw * 9 / 16, b = s0.box;
      const w = lerp(cw, b[2], k), left = lerp((W - cw) * s0.c.sun[0], b[0], k), topY = lerp((H - ch) * .2, b[1], k);
      s0.v.style.transform = `translate3d(${left.toFixed(2)}px,${topY.toFixed(2)}px,0) scale(${(w / b[2]).toFixed(5)})`;
      placeRing(left + s0.c.sun[0] * w, topY + s0.c.sun[1] * w * 9 / 16);
    } else placeRing(ax * W, ay * H);

    if (q > 0) {
      strips = true;
      // the row of suns: the last picture slides to the right and the other six stand up one after another, all suns on one line
      const cell = W / N, cx = lerp(ax * W, (N - .5) * cell, ease(q));
      shots.forEach((s, j) => {
        const lastOne = j === N - 1, a = lastOne ? 1 : clamp(q * (N + .6) - j, 0, 1), e = 1 - Math.pow(1 - a, 3);
        const px = lastOne ? cx : (j + .5) * cell;
        s.v.style.transform = `translate3d(${(px - s.c.sun[0] * s.box[2]).toFixed(2)}px,${s.box[1].toFixed(2)}px,0)`;
        s.el.style.clipPath = lastOne ? "none" : `inset(0 ${(W - (j + 1) * cell + 1).toFixed(1)}px ${((1 - e) * 100).toFixed(2)}% ${(j * cell).toFixed(1)}px)`;
        s.el.style.zIndex = lastOne ? 1 : j + 2;
        s.el.classList.toggle("is-on", lastOne || a > 0);
        load(s); run(s, inView && (lastOne || (strong && a > 0))); runRaw(s, false);
      });
      if (shown !== N) { shown = N; sec.dataset.lane = ""; btns.forEach((b, j) => { b.classList.add("is-on"); tips[j].classList.add("is-on"); }); }
    } else if (shown !== i) {
      if (strips) { strips = false; shots.forEach((s, j) => { s.el.style.clipPath = ""; s.el.style.zIndex = j + 1; }); }      // also after a resize, which forgets what was shown
      shown = i;
      shots.forEach((s, j) => {
        s.el.classList.toggle("is-on", j === i);
        if (j) s.v.style.transform = `translate3d(${s.box[0].toFixed(2)}px,${s.box[1].toFixed(2)}px,0)`;
        if (inView && Math.abs(j - i) < 3) load(s);
        run(s, inView && j === i); runRaw(s, inView && j === i && rk > 0);
      });
      btns.forEach((b, j) => { b.classList.toggle("is-on", j === i); tips[j].classList.toggle("is-on", j === i); });
      say();
    }
    if (inView) shots.forEach((s, j) => { if (j === shown || (shown === N && (j === N - 1 || strong))) run(s, true); });
    mix();
  }
  function placeRing(px, py) { ring.style.transform = `translate3d(${px.toFixed(2)}px,${py.toFixed(2)}px,0)`; }
  function say() {
    const d = info[now], [b, date, note] = place.children;
    b.textContent = raw ? d.file + ".MOV" : d.name; date.textContent = d.date; note.textContent = raw ? place.dataset.raw : d.note;
    sec.dataset.lane = raw ? "raw" : d.lane;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };

  /* ---------- raw / edited ---------- */
  let raw = false, rk = 0, rawRaf = 0;                               // rk: how much of the screen the untouched footage covers
  function setRaw(on) {
    if (raw === on) return;
    raw = on; rawBtn.setAttribute("aria-checked", String(!on)); sec.classList.toggle("is-raw", on);
    if (on) { addRaw(); runRaw(shots[now], true); }
    if (shown !== N) say();
    cancelAnimationFrame(rawRaf);
    const from = rk, to = on ? 1 : 0, t0 = performance.now(), D = reduced ? 1 : 620;
    const step = (n) => {
      const p = clamp((n - t0) / D, 0, 1); rk = lerp(from, to, ease(p)); kick();
      if (p < 1) rawRaf = requestAnimationFrame(step); else if (!on) shots.forEach((s) => runRaw(s, false));
    };
    rawRaf = requestAnimationFrame(step);
  }
  rawBtn.addEventListener("click", () => setRaw(!raw));

  /* ---------- sound: seven loops from one file; the playhead decides how loud each one is ---------- */
  let ac = null, buf = null, wait = null, master, meter, nodes = [], near = false, snd = false, auto = false, chosen = false, sleep = 0, lv = 0;
  let bytes = null;                                                    // the file (0.7 MB) comes when the block is on screen, so that Play starts on the first bell
  const file = () => (bytes = bytes || fetch((window.ROOT || "") + "media/a/suns.m4a").then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }));
  function setSound(on) {
    if (snd === on) return;
    snd = on; sndBtn.setAttribute("aria-pressed", String(on)); sec.classList.toggle("is-loud", on);
    if (on) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!ac) {
        ac = new AC(); master = ac.createGain(); master.gain.value = 0; meter = ac.createAnalyser(); meter.fftSize = 512; master.connect(meter); meter.connect(ac.destination);
      }
      ac.resume();
      wait = wait || file().then((b) => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then((b) => { buf = b; mix(); }).catch(() => { wait = bytes = null; setSound(false); });
      cancelAnimationFrame(lv); lv = requestAnimationFrame(level);
    }
    mix();
  }
  function mix() {
    if (!buf) return;
    const on = snd && near && !document.hidden, at = ac.currentTime;
    clearTimeout(sleep);
    if (on && ac.state !== "running") ac.resume();
    master.gain.setTargetAtTime(on ? .9 : 0, at, on ? .12 : .16);
    if (!on) { sleep = setTimeout(() => { nodes.forEach((n) => n && n.src.stop()); nodes = []; ac.suspend(); }, 900); return; }
    CUT.forEach((c, i) => {
      const [a, b, fi, fo] = region(i, 1);
      const g = raw ? +(i === now) : (fi ? Math.sin(clamp((tNow - a) / fi, 0, 1) * Math.PI / 2) : 1) * (fo ? Math.cos(clamp((tNow - b + fo) / fo, 0, 1) * Math.PI / 2) : 1);
      let n = nodes[i];
      if (g < .002) { if (n) { n.g.gain.setTargetAtTime(0, at, .05); n.src.stop(at + .4); nodes[i] = null; } return; }
      if (!n) {
        n = nodes[i] = { src: ac.createBufferSource(), g: ac.createGain() };
        n.src.buffer = buf; n.src.loop = true; n.src.loopStart = c.a[0]; n.src.loopEnd = c.a[0] + c.a[1]; n.g.gain.value = 0;
        n.src.connect(n.g); n.g.connect(master); n.src.start(0, c.a[0] + Math.max(0, tNow - a) % c.a[1]);
      }
      n.g.gain.setTargetAtTime(g, at, raw ? .004 : .03);
    });
  }
  const bars = [...sndBtn.querySelectorAll("i")], buf8 = new Float32Array(512);
  function level() {
    if (!snd) { bars.forEach((b) => (b.style.transform = "")); return; }
    if (meter && near) {
      meter.getFloatTimeDomainData(buf8);
      bars.forEach((b, i) => { let s = 0; for (let k = i * 120; k < i * 120 + 120; k++) s += buf8[k] * buf8[k]; b.style.transform = `scaleY(${clamp(.16 + Math.pow(s / 120, .32) * 2.2, .16, 1).toFixed(2)})`; });
    }
    lv = requestAnimationFrame(level);
  }
  sndBtn.addEventListener("click", () => { chosen = true; auto = false; setSound(!snd); });

  /* ---------- the scroll follows the timeline, the button and the drag ---------- */
  const span = () => sec.offsetHeight - innerHeight, topOf = () => sec.getBoundingClientRect().top + scrollY;
  const seek = (t, smooth) => scrollTo({ top: topOf() + clamp(t, 0, T) / T * END * span() + 1, behavior: smooth && !reduced ? "smooth" : "instant" });
  let rolling = 0;
  const label = [play.getAttribute("aria-label"), play.dataset.stop];
  function stop() {
    if (!rolling) return;
    cancelAnimationFrame(rolling); rolling = 0; play.classList.remove("is-on"); play.setAttribute("aria-label", label[0]);
    if (auto) { auto = false; setSound(false); }
  }
  function start() {
    let t = tNow >= T - .05 ? 0 : tNow, last = 0;
    play.classList.add("is-on"); play.setAttribute("aria-label", label[1]);
    if (!chosen && !snd) { auto = true; setSound(true); }            // a pressed Play has sound, a scroll is silent until somebody asks
    const total = T + (1 - END) / END * T;                     // the row of suns belongs to the edit too
    const from = performance.now(), step = (n) => {
      if (snd && !buf && wait && n - from < 700) { rolling = requestAnimationFrame(step); return; }
      t += Math.min(.1, (n - (last || n)) / 1000) * (t > T ? 1.5 : 1); last = n;
      scrollTo({ top: topOf() + Math.min(1, t / T * END) * span(), behavior: "instant" });
      if (t >= total) return stop();
      rolling = requestAnimationFrame(step);
    };
    rolling = requestAnimationFrame(step);
  }
  play.addEventListener("click", () => (rolling ? stop() : start()));
  for (const ev of ["wheel", "touchstart"]) addEventListener(ev, (e) => { if (!e.target.closest || !e.target.closest(".cut__bar")) stop(); }, { passive: true });
  addEventListener("keydown", (e) => { if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(e.key) && !(e.target.closest && e.target.closest(".cut__bar"))) stop(); });

  let drag = null;
  const at = (e) => { const r = win.getBoundingClientRect(); return (e.clientX - r.left) / r.width * T; };
  win.addEventListener("pointerdown", (e) => { if (e.button) return; stop(); drag = { id: e.pointerId, x: e.clientX, live: false }; });
  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.live && Math.abs(e.clientX - drag.x) < 4) return;
    if (!drag.live) { drag.live = true; try { win.setPointerCapture(e.pointerId); } catch (_) {} }
    seek(at(e));
  });
  addEventListener("pointerup", (e) => {
    if (!drag) return;
    const d = drag; drag = null; if (d.live || !win.contains(e.target)) return;
    // on a phone the strip slides, so a tap goes to the clip under the finger, not to the point
    const r = lanes.getBoundingClientRect(); seek(TW > WW ? starts[starts.filter((s) => s <= (e.clientX - r.left) / TW * T).length - 1] + .3 : at(e), true);
  });
  addEventListener("pointercancel", () => { drag = null; });
  btns.forEach((b, i) => b.addEventListener("click", (e) => { if (!e.detail) { stop(); seek(starts[i] + .3, true); } }));   // from the keyboard

  addEventListener("scroll", () => { if (inView) kick(); }, { passive: true });
  new ResizeObserver(layout).observe(view);
  // the stills come when the section is a screen and a half away
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); shots.forEach((s) => { s.v.poster = s.c.poster; }); } }, { rootMargin: "150% 0px" }).observe(sec);
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView) { shown = -1; kick(); } else { stop(); near = false; mix(); shots.forEach((s) => { run(s, false); runRaw(s, false); }); }
  }, { rootMargin: "60% 0px" }).observe(sec);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); mix(); });
})();
