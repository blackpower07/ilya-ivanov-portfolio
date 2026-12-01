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
