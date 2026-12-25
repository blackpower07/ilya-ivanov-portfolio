/* Header, language menu, the way in to the story site, small hover things. */
(() => {
  "use strict";
  /* ---------- Header: folds into a glass capsule once you scroll, slips away while you read down, comes back on scroll up ---------- */
  const top = document.getElementById("top");
  const dark = [...document.querySelectorAll(".cut, .day, .stills, .gate, .contact")];
  let lastY = scrollY, travel = 0;
  function headerState() {
    const y = scrollY, dy = y - lastY; lastY = y;
    top.classList.toggle("is-scrolled", y > 40);
    travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy;
    const busy = top.querySelector(".langs.is-open") || top.classList.contains("is-menu") || (top.contains(document.activeElement) && document.activeElement.matches(":focus-visible"));
    if (y < 200 || busy || travel < -40) top.classList.remove("is-away");
    else if (travel > 80) top.classList.add("is-away");
    const probe = 40;
    top.classList.toggle("is-dark", !top.classList.contains("is-menu") && dark.some((el) => {
      if (el.classList.contains("day") && !el.classList.contains("is-night")) return false;
      const r = el.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe;
    }));
  }
  addEventListener("scroll", headerState, { passive: true });
  addEventListener("resize", headerState);
  headerState();

  /* ---------- Phones and tablets: the sections open as a page of their own ---------- */
  const mBtn = document.getElementById("menuBtn"), mNav = document.getElementById("fnav");
  const menu = (v) => {
    top.classList.toggle("is-menu", v); mBtn.setAttribute("aria-expanded", String(v));
    document.documentElement.style.overflow = v ? "hidden" : "";
    headerState();
  };
  mBtn.addEventListener("click", () => menu(!top.classList.contains("is-menu")));
  mNav.addEventListener("click", (e) => { if (e.target.closest("a") && top.classList.contains("is-menu")) menu(false); });
  top.querySelector(".cta").addEventListener("click", () => { if (top.classList.contains("is-menu")) menu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && top.classList.contains("is-menu")) { menu(false); mBtn.focus(); } });
  matchMedia("(min-width: 941px)").addEventListener("change", (e) => { if (e.matches && top.classList.contains("is-menu")) menu(false); });

  /* ---------- The link of the section in view is underlined ---------- */
  const links = [...document.querySelectorAll("#fnav a[data-sec]")];
  const secs = links.flatMap((a) => a.dataset.sec.split(" ").map((id) => ({ a, el: document.getElementById(id) }))).filter((s) => s.el);
  let active = null;
  function spy() {
    const mid = innerHeight * .35;
    const hit = secs.find((s) => { const r = s.el.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    const a = hit ? hit.a : null;
    if (a === active) return;
    links.forEach((l) => { l.classList.toggle("is-active", l === a); if (l === a) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current"); });
    active = a;
  }
  addEventListener("scroll", spy, { passive: true });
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

/* Copy the email with one click */
(() => {
  const btn = document.getElementById("copyMail"), link = document.getElementById("mailLink");
  if (!btn || !link) return;
  btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link.textContent.trim()); } catch (_) { return; }
    btn.classList.add("is-done"); btn.parentElement.classList.add("is-done");
    btn.parentElement.setAttribute("data-copied", btn.dataset.copied);
    setTimeout(() => { btn.classList.remove("is-done"); btn.parentElement.classList.remove("is-done"); }, 1800);
  });
})();

/* Start a project: a viewfinder that locks focus, and a REC timecode that runs while you hover */
(() => {
  const cta = document.querySelector(".cta");
  if (!cta) return;
  const tc = cta.querySelector(".cta__tc");
  let t0 = 0, raf = 0;
  const tick = (now) => {
    const f = Math.floor((now - t0) / 40);                       // 25 frames a second
    const s = Math.floor(f / 25), fr = f % 25;
    tc.textContent = `00:${String(s).padStart(2, "0")}:${String(fr).padStart(2, "0")}`;
    raf = requestAnimationFrame(tick);
  };
  const start = () => { cancelAnimationFrame(raf); t0 = performance.now(); raf = requestAnimationFrame(tick); cta.classList.add("is-rec"); };
  const stop = () => { cancelAnimationFrame(raf); cta.classList.remove("is-rec"); tc.textContent = "00:00:00"; };
  cta.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") start(); });
  cta.addEventListener("pointerleave", stop);
  cta.addEventListener("focus", start);
  cta.addEventListener("blur", stop);
})();

/* The gate to the story site: the film shows through a seven, and the scroll carries you through it */
(() => {
  const sec = document.getElementById("gate"), cv = document.getElementById("gateMask");
  if (!sec || !cv) return;
  const pin = sec.querySelector(".gate__pin"), v = sec.querySelector(".gate__v"), ctx = cv.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!window.LITE) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!v.src) v.src = window.CLIP_FOR({ xl: v.dataset.xl, src: v.dataset.src, md: v.dataset.src }, Math.max(innerWidth, innerHeight * 16 / 9)); v.play().catch(() => {}); } else v.pause();
    }, { rootMargin: "60% 0px" }).observe(sec);
  }
  if (reduced) return;
  // a seven drawn in units of its height; EYE is the point inside its stem you fly through
  const SEVEN = [[0, 0], [.64, 0], [.64, .128], [.268, 1], [.078, 1], [.442, .152], [0, .152]], EYE = [.452, .31], MIDDLE = [.33, .5];
  const clamp = (x) => Math.max(0, Math.min(1, x));
  let raf = 0, near = false;
  function draw() {
    raf = 0;
    const r = sec.getBoundingClientRect(), W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    const p = clamp(-r.top / Math.max(1, r.height - H)), z = clamp(p / .66), base = Math.min(H * .66, W * 1.15);
    pin.style.setProperty("--in", clamp((p - .6) / .2).toFixed(3));
    const h = base * Math.exp(Math.pow(z, 1.5) * Math.log(34)), k = Math.min(1, z * 1.7), e = k * k * (3 - 2 * k);
    // the middle of the figure stands in the centre at first, then the eye takes its place
    const ux = MIDDLE[0] + (EYE[0] - MIDDLE[0]) * e, uy = MIDDLE[1] + (EYE[1] - MIDDLE[1]) * e;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    cv.style.visibility = z >= 1 ? "hidden" : "visible";
    if (z >= 1) return;
    ctx.fillStyle = "#0F0E0D";
    ctx.beginPath();
    ctx.rect(-2, -2, W + 4, H + 4);
    SEVEN.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](W / 2 + (x - ux) * h, H / 2 + (y - uy) * h));
    ctx.closePath();
    ctx.fill("evenodd");
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) kick(); }, { rootMargin: "20% 0px" }).observe(sec);
  addEventListener("scroll", () => { if (near) kick(); }, { passive: true });
  new ResizeObserver(kick).observe(pin);
  draw();
})();
