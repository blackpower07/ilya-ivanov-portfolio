/* Header state, approach timeline. */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------- Header: solid after scroll, light over dark sections ---------- */
  const top = $("#top");
  const dark = [...document.querySelectorAll(".stills, .contact, .flow")];
  function headerState() {
    top.classList.toggle("is-scrolled", scrollY > 40);
    const y = 32;
    const onDark = dark.some((el) => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom >= y; });
    top.classList.toggle("is-dark", onDark);
  }
  addEventListener("scroll", headerState, { passive: true });
  addEventListener("resize", headerState);
  headerState();

  /* ---------- Approach timeline ---------- */
  const tl = $("#tl");
  if (!tl) return;
  // a seeded waveform: speech in bursts, a music bed underneath
  const svg = tl.querySelector(".wave");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let d = "";
  for (let x = 0; x <= 400; x += 2) {
    const speech = Math.max(0, Math.sin(x / 9) * Math.sin(x / 37 + 1)) * 16;
    const h = 2.5 + speech * (0.55 + rnd() * 0.45) + rnd() * 3;
    d += `M${x} ${20 - h}V${20 + h}`;
  }
  svg.innerHTML = `<path d="${d}"/>`;

  // playhead runs a minute of "timeline" in 16 seconds; the clip under it lights up
  const line = tl.querySelector(".tl__head-line"), tc = $("#tlTc");
  const lanes = [...tl.querySelectorAll(".tl__lane")];
  const clips = [...tl.querySelectorAll(".tc")].map((el) => ({ el, x: parseFloat(el.style.getPropertyValue("--x")), w: parseFloat(el.style.getPropertyValue("--w")) }));
  const DUR = 16000;
  let t0 = performance.now(), visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) requestAnimationFrame(step); }, { threshold: 0.1 }).observe(tl);
  function step(now) {
    if (!visible) return;
    const p = reduced ? 0.42 : ((now - t0) % DUR) / DUR;
    line.style.setProperty("--p", p);
    const sec = Math.floor(p * 60), fr = Math.floor((p * 60 - sec) * 25);
    tc.textContent = `00:00:${String(sec).padStart(2, "0")}:${String(fr).padStart(2, "0")}`;
    const at = p * 100;
    for (const c of clips) c.el.classList.toggle("is-live", at >= c.x && at <= c.x + c.w);
    if (!reduced) requestAnimationFrame(step);
  }
  // hover a rule: its lane lights up
  document.querySelectorAll(".rules2 li").forEach((li) => {
    const row = tl.querySelector(`.tl__row[data-lane="${li.dataset.lane}"]`);
    li.addEventListener("pointerenter", () => { tl.classList.add("has-focus"); row.classList.add("is-focus"); });
    li.addEventListener("pointerleave", () => { tl.classList.remove("has-focus"); row.classList.remove("is-focus"); });
  });
  void lanes;
})();

/* Film-strip nav: a frame slides to the hovered link and rests on the section in view */
(() => {
  const nav = document.getElementById("fnav");
  if (!nav) return;
  const frame = nav.querySelector(".fnav__frame");
  const links = [...nav.querySelectorAll("a")];
  let active = null;
  const moveTo = (a) => {
    if (!frame) return;
    if (!a) { nav.classList.remove("has-frame"); return; }
    frame.style.width = a.offsetWidth + "px";
    frame.style.transform = `translateX(${a.offsetLeft}px)`;
    nav.classList.add("has-frame");
  };
  links.forEach((a) => a.addEventListener("pointerenter", () => moveTo(a)));
  nav.addEventListener("pointerleave", () => moveTo(active));
  const secs = links.map((a) => document.getElementById(a.dataset.sec)).filter(Boolean);
  function spy() {
    const mid = innerHeight * 0.35;
    let cur = null;
    for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) cur = s.id; }
    const a = links.find((l) => l.dataset.sec === cur) || null;
    if (a !== active) {
      links.forEach((l) => l.classList.toggle("is-active", l === a));
      active = a;
      if (!nav.matches(":hover")) moveTo(a);
    }
  }
  addEventListener("scroll", spy, { passive: true });
  addEventListener("resize", () => moveTo(active));
  spy();
})();

/* Language menu: opens on hover (mouse) or click/keyboard */
(() => {
  const box = document.getElementById("langs");
  if (!box) return;
  const btn = box.querySelector(".langs__btn");
  let t = 0;
  const set = (v) => { box.classList.toggle("is-open", v); btn.setAttribute("aria-expanded", String(v)); };
  btn.addEventListener("click", () => set(!box.classList.contains("is-open")));
  box.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { clearTimeout(t); set(true); } });
  box.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") t = setTimeout(() => set(false), 180); });
  document.addEventListener("click", (e) => { if (!box.contains(e.target)) set(false); });
  box.addEventListener("keydown", (e) => { if (e.key === "Escape") { set(false); btn.focus(); } });
})();

/* Start a project: the button leans toward the cursor and the fill starts where the cursor came in */
(() => {
  const cta = document.querySelector(".cta");
  if (!cta || !matchMedia("(hover: hover)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const label = cta.querySelector(".cta__label");
  const pos = (e) => { const r = cta.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
  cta.addEventListener("pointerenter", (e) => { const p = pos(e); cta.style.setProperty("--mx", p.x + "px"); cta.style.setProperty("--my", p.y + "px"); });
  cta.addEventListener("pointermove", (e) => {
    const p = pos(e), dx = p.x - p.w / 2, dy = p.y - p.h / 2;
    cta.style.transform = `translate(${dx * 0.18}px, ${dy * 0.3}px)`;
    label.style.transform = `translate(${dx * 0.06}px, ${dy * 0.1}px)`;
  });
  cta.addEventListener("pointerleave", (e) => {
    const p = pos(e); cta.style.setProperty("--mx", p.x + "px"); cta.style.setProperty("--my", p.y + "px");
    cta.style.transform = ""; label.style.transform = "";
  });
})();
