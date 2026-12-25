/* Seven countries: the page scroll pulls the border across the screen. Left of the line is the old country, right of it the new one. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, lite = reduced || !!(navigator.connection && navigator.connection.saveData);
  const trip = $("#trip"), pin = $("#pin"), ans = $("#ans"), line = $("#line"), la = $(".line__a"), lb = $(".line__b"), rail = $("#rail"), links = $$("a", rail), bar = $("#bar");
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lands = $$(".land").map((el) => ({ el, code: el.dataset.code, box: $(".land__v", el), v: $("video", el), t: -1 }));

  // words of the answer light up one by one
  const h = $("[data-words]"), words = h.textContent.trim().split(/\s+/).map((w) => { const s = document.createElement("span"); s.textContent = w; return s; });
  h.textContent = ""; words.forEach((s, i) => h.append(i ? " " : "", s));

  /* The route, in screens of scroll: stand still, then cross */
  const CROSS = .8, STAY = .45, from = [];
  let at = 0;                                      // the cover stands clean, the first border comes in with the scroll
  const stop = lands.map((_, i) => { if (!i) return 0; from[i] = at; at += CROSS; const s = at; at += STAY; return s; });
  const seaAt = at, SEA = .5, sayAt = at + SEA + .1, SAY = 1.05, END = sayAt + SAY + .3;
  trip.style.setProperty("--n", END.toFixed(2));

  /* Clips: as many pixels as the screen shows; only what is in view plays, the next one loads ahead */
  const HEVC = !!document.createElement("video").canPlayType('video/mp4; codecs="hvc1.2.4.L150.B0"');
  let W = 1, U = 1, top = 0;
  const load = (v) => {
    if (v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; }
    if (lite || v.src) return;
    const px = Math.max(W, pin.clientHeight * 16 / 9) * Math.min(2, devicePixelRatio || 1);
    v.src = v.dataset.v + (px > 2100 && HEVC && innerWidth > 900 ? "-xl.mp4" : px > 1400 ? ".mp4" : "-md.mp4"); v.preload = "auto"; v.load();
  };
  const sea = $("video", ans);
  const run = (v, on) => { if (on) { load(v); if (!lite && v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); };

  let cur = 0, target = 0, tp = 0, raf = 0, last = scrollY, seen = true;
  function measure() { W = pin.clientWidth; U = (trip.offsetHeight - pin.offsetHeight) / END; top = trip.getBoundingClientRect().top + scrollY; read(); if (!raf) { cur = target; draw(); } }
  function read() { target = clamp((scrollY - top) / U, 0, END); }

  function draw() {
    const t = lands.map((_, i) => (i ? clamp((cur - from[i]) / CROSS) : 1)), fade = clamp((cur - seaAt) / SEA);
    let now = 0, cross = 0;
    lands.forEach((l, i) => {
      const shown = seen && t[i] > 0 && !(t[i + 1] === 1) && fade < 1, x = 1 - t[i];
      if (t[i] > .5) now = i;
      if (i && t[i] > 0 && t[i] < 1) cross = i;
      l.el.classList.toggle("is-on", shown); if (!i) l.el.style.visibility = shown ? "visible" : "hidden";
      if (shown) {
        if (i) l.el.style.clipPath = x ? `inset(0 0 0 ${(x * 100).toFixed(3)}%)` : "none";
        // both pictures drift a little against the line, so they feel like two places and not two layers
        l.box.style.transform = `translate3d(${((x * .08 - (t[i + 1] || 0) * .06) * W).toFixed(1)}px,0,0)`;
      }
      run(l.v, shown); if (seen && !shown && i && cur > from[i] - 1.2 && t[i] === 0) load(l.v);
    });
    line.classList.toggle("is-on", !!cross);
    if (cross) { line.style.transform = `translate3d(${((1 - t[cross]) * W).toFixed(1)}px,0,0)`; la.textContent = lands[cross - 1].code; lb.textContent = lands[cross].code; }
    ans.classList.toggle("is-on", fade > 0); ans.style.opacity = fade; run(sea, seen && fade > 0); if (seen && cur > seaAt - 1.2) load(sea);
    const say = clamp((cur - sayAt) / SAY) * words.length; words.forEach((s, i) => s.classList.toggle("on", say > i + .3));
    rail.classList.toggle("is-on", cur > from[1] + CROSS * .9 && fade < .6);
    links.forEach((a, i) => { const s = stop[i + 1] - CROSS / 2, e = i < links.length - 1 ? stop[i + 2] - CROSS / 2 : seaAt; a.classList.toggle("is-cur", now === i + 1); a.style.setProperty("--f", clamp((cur - s) / (e - s)).toFixed(3)); });
  }
  function tick(time) {
    raf = 0;
    const dt = Math.min(.05, (time - tp) / 1000); tp = time;
    cur += (target - cur) * (reduced ? 1 : 1 - Math.pow(.0006, dt));          // same glide at any frame rate
    if (Math.abs(target - cur) < .0008) cur = target;
    draw();
    if (cur !== target) raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf) { tp = performance.now(); raf = requestAnimationFrame(tick); } };
  addEventListener("scroll", () => {
    read(); kick();
    const y = scrollY; if (Math.abs(y - last) > 3) { bar.classList.toggle("is-up", y > innerHeight * .5 && y > last); last = y; }
  }, { passive: true });
  new ResizeObserver(measure).observe(pin); addEventListener("load", measure);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; draw(); }).observe(trip);

  let fling = 0;
  const go = (i) => { cancelAnimationFrame(fling); scrollTo({ top: top + (stop[i] + (i ? .02 : 0)) * U, behavior: reduced ? "instant" : "smooth" }); };
  addEventListener("wheel", () => cancelAnimationFrame(fling), { passive: true });
  links.forEach((a, i) => a.addEventListener("click", (e) => { e.preventDefault(); go(i + 1); }));
  addEventListener("keydown", (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || (e.key !== "ArrowRight" && e.key !== "ArrowLeft") || scrollY > top + seaAt * U) return;
    const i = stop.findLastIndex((s) => s <= target + .03), n = e.key === "ArrowRight" ? i + 1 : target - stop[i] > .1 ? i : i - 1;
    if (stop[n] !== undefined) { e.preventDefault(); go(n); }
  });

  /* The line can also be pulled by hand: sideways with a mouse or a finger */
  let d = null;
  const by = (px) => scrollBy({ top: -px / W * CROSS * U, behavior: "instant" });
  pin.addEventListener("pointerdown", (e) => { if (e.button) return; cancelAnimationFrame(fling); d = { x: e.clientX, y: e.clientY, id: e.pointerId, t: e.timeStamp, v: 0, live: false }; });
  addEventListener("pointermove", (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    if (!d.live) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return; d.live = true; }
    d.v = d.v * .6 + dx / Math.max(1, e.timeStamp - d.t) * .4; d.x = e.clientX; d.t = e.timeStamp; by(dx);
  });
  const drop = () => { if (!d) return; let v = d.live ? d.v * 16 : 0; d = null; const glide = () => { v *= .94; if (Math.abs(v) < .4) return; by(v); fling = requestAnimationFrame(glide); }; if (!reduced) glide(); };
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
  measure();
  window.TRIP = { stop, from, CROSS, seaAt, sayAt, END, get unit() { return U; }, get top() { return top; } };
})();
