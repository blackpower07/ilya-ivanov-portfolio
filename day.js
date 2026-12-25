/* One day made of four years: photos hang on one line by the hour they were taken.
   The page scroll drives the line sideways, the clock on the wall runs with it, a patch of window light crosses the wall,
   and after sunset the bulbs come on. Photos, places and hours are in projects.js (group "day"). */
(() => {
  "use strict";
  const sec = document.getElementById("photos"), stage = document.getElementById("dayStage"), track = document.getElementById("dayTrack");
  const P = window.PROJECTS_L || [], pi = P.findIndex((p) => p.group === "day");
  if (!sec || pi < 0) return;
  const svg = document.getElementById("dayCord"), cord = svg.querySelector("path"), light = document.getElementById("dayLight"), digits = [...document.querySelectorAll("#dayClock i")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // size of a print and height of the line above it (share of the screen); on a phone every line hangs a little lower
  const HANG = {
    "tr-balloons": ["L", .15], "tr-uchisar": ["S", .21], "ge-sea": ["M", .14], "fr-etretat": ["L", .17], "me-boats": ["L", .13],
    "me-gap": ["L", .17], "me-dusk": ["M", .15], "fr-wheel": ["M", .2], "nl-canal": ["L", .15],
  };
  const hour = (s) => { const [h, m] = s.split(":"); return +h + m / 60; };
  const SHOTS = P[pi].media.map((m, k) => ({ m, k, h: hour(m.at), s: (HANG[m.id] || ["M", .16])[0], y: (HANG[m.id] || ["M", .16])[1] }));

  // [hour, wall colour, how dark it is]
  const WALL = [
    [5.2, [221, 203, 203], 0], [6.2, [236, 214, 200], 0], [8.5, [238, 229, 217], 0], [12, [241, 238, 231], 0], [15.5, [240, 234, 221], 0],
    [17.6, [240, 218, 186], 0], [18.6, [234, 190, 146], .08], [19.4, [190, 134, 118], .34], [20.5, [92, 76, 94], .7], [21.8, [34, 34, 48], 1], [23, [22, 21, 26], 1], [23.98, [15, 14, 13], 1],
  ];
  // window light: [hour, x, y, slant, height, strength, colour]
  const SUN = [
    [5.9, .82, .22, -32, .8, 0, [255, 196, 178]], [7.6, .78, .18, -27, .92, .55, [255, 224, 204]], [10.4, .64, .1, -15, 1, .8, [255, 249, 236]], [13, .5, .06, 0, 1, .9, [255, 254, 247]],
    [16, .34, .1, 16, 1, .85, [255, 244, 216]], [18.2, .2, .2, 28, .9, .75, [255, 214, 150]], [19.5, .1, .3, 36, .7, 0, [255, 160, 104]],
  ];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
  const along = (rows, h) => {                                // a row of the table, blended for the hour
    let i = 0; while (i < rows.length - 2 && h > rows[i + 1][0]) i++;
    const a = rows[i], b = rows[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1);
    return a.map((v, j) => lerp(v, b[j], t));
  };
  const rgb = (c) => `rgb(${c.map(Math.round)})`;

  let W = 0, H = 0, L = 1, ratio = 1, mob = false, tall = true;
  let items = [], bulbs = [], pts = [], dips = [], hours = [];
  let target = 0, cur = 0, last = 0, vel = 0, tp = performance.now(), on = false, near = false, raf = 0, dark = null, minute = "";

  function printEl(s, w) {
    const big = w * Math.min(2, devicePixelRatio || 1) > 1150, m = s.m;
    const b = document.createElement("button");
    b.type = "button"; b.className = "ph";
    b.setAttribute("aria-label", `${m.where}, ${m.date}, ${m.at}. ${window.L10N.photo}`);
    const [d, mo, y] = m.date.split(".");
    b.innerHTML = `<i class="ph__w"></i><i class="ph__c"></i><span class="ph__b"><span class="ph__p"><img data-src="${big ? m.src : m.md}" alt="" decoding="async" draggable="false" style="aspect-ratio:${m.v ? "2/3" : "3/2"}"><span class="ph__date" aria-hidden="true">'${y.slice(2)} ${mo} ${d}</span></span><span class="ph__cap"><span>${m.where}</span><span class="mono">${m.at}</span></span></span>`;
    b.addEventListener("click", () => { if (!dragged) dispatchEvent(new CustomEvent("film:open", { detail: { index: pi, k: s.k } })); });
    return b;
  }

  function build() {
    const w0 = stage.clientWidth, h0 = stage.clientHeight;
    if (w0 === W && Math.abs(h0 - H) < 2) return;
    const at = L > 1 ? cur / Math.max(1, L - W) : 0;
    W = w0; H = h0; mob = matchMedia("(max-width: 600px), (max-aspect-ratio: 9/10)").matches;
    track.querySelectorAll(".ph__box,.bulb").forEach((e) => e.remove());
    items = []; bulbs = []; pts = []; dips = []; hours = [];
    const u = W * clamp(1.5 * H / W, 1, 1.5);          // in a squarish window the prints are wider, so that the wall is not empty
    const low = !mob && H < 520 ? .86 : 1;             // a phone on its side: the clock needs its strip of wall
    const size = (s) => low * (mob
      ? (s.m.v ? Math.min(W * .6, H * .295) : Math.min(W * .84, H * .6))
      : (s.m.v ? { L: Math.min(H * .385, u * .28), M: Math.min(H * .365, u * .25), S: Math.min(H * .32, u * .2) } : { L: Math.min(H * .8, u * .47), M: Math.min(H * .66, u * .37), S: Math.min(H * .54, u * .29) })[s.s]);
    const gap = mob ? W * .12 : W * .055;
    tall = H > 740;                                    // on a short phone the clock needs the place of the first print
    let x = mob ? W * (tall ? .64 : .98) : W * .56;
    pts.push({ x: 0, y: H * (mob ? .2 : .17) });
    hours.push([W * .5, 5.2]);
    for (const s of SHOTS) {
      const w = size(s), cx = x + w / 2, box = document.createElement("div");
      box.className = "ph__box"; box.style.width = w + "px";
      const b = printEl(s, w);
      box.appendChild(b); track.appendChild(box);
      const it = { el: b, box, x: cx, w, h: s.h, k: { L: .7, M: 1, S: 1.3 }[s.s], a: 0, av: 0, tilt: 0, img: b.querySelector("img") };
      b.addEventListener("pointerenter", (ev) => { if (ev.pointerType === "mouse") it.av += (Math.random() - .5) * 2; });
      items.push(it);
      pts.push({ x: cx, y: (mob ? .15 + (s.y - .12) * .5 : s.y) * H });
      dips.push({ x: cx, d: s.s === "L" ? 12 : 8 });
      hours.push([cx, s.h]);
      x += w + gap;
    }
    // the walk ends when the last print stands in the middle and the clock is about to strike midnight
    L = Math.max(x + W * .12, items[items.length - 1].x + W * .62);
    hours.push([L - W / 2, 23.99]);
    pts.push({ x: L, y: H * .16 });
    track.style.width = L + "px";
    svg.setAttribute("width", L); svg.setAttribute("height", H);
    let d = "";
    for (let px = 0; px <= L; px += 6) d += (px ? "L" : "M") + px + " " + cordY(px).toFixed(1);
    cord.setAttribute("d", d);
    for (const it of items) {
      it.tilt = clamp(Math.atan((cordY(it.x + 5) - cordY(it.x - 5)) / 10) * 57.3 * .35, -2.4, 2.4);
      it.box.style.left = it.x - it.w / 2 + "px";
      it.box.style.top = cordY(it.x) + 9 + "px";
    }
    for (let i = 0; i < items.length - 1; i++) {
      const bx = (items[i].x + items[i].w / 2 + items[i + 1].x - items[i + 1].w / 2) / 2, el = document.createElement("i");
      el.className = "bulb"; el.style.left = bx + "px"; el.style.top = cordY(bx) + 8 + "px";
      track.appendChild(el); bulbs.push({ el, x: bx, on: false, late: items[i + 1].h > 18 });
    }
    // a pixel of scroll moves the line by almost three, so the whole day takes about two screens of scroll
    ratio = mob ? 2.4 : 3.2;
    sec.style.height = (L - W) / ratio + H + "px";
    read(); cur = last = reduced ? target : clamp(at * (L - W), 0, L - W);
    dark = null; minute = "";
    kick();
  }
  // smooth line through the points (Catmull-Rom), pulled down a little at every clip
  function cordY(x) {
    let i = 0; while (i < pts.length - 2 && x > pts[i + 1].x) i++;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const t = clamp((x - p1.x) / (p2.x - p1.x || 1), 0, 1), t2 = t * t, t3 = t2 * t;
    let y = .5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
    y += H * (mob ? .025 : .04) * Math.sin(Math.PI * t) ** 2;
    for (const p of dips) { const dx = (x - p.x) / 30; if (dx > -4 && dx < 4) y += p.d * Math.exp(-dx * dx); }
    return y;
  }
  const hourAt = (x) => { let i = 0; while (i < hours.length - 2 && x > hours[i + 1][0]) i++; const [a, h] = hours[i], [b, g] = hours[i + 1]; return lerp(h, g, clamp((x - a) / (b - a || 1), 0, 1)); };

  const read = () => { target = clamp(-sec.getBoundingClientRect().top * ratio, 0, L - W); };
  const goTo = (x) => scrollTo({ top: sec.getBoundingClientRect().top + scrollY + clamp(x, 0, L - W) / ratio, behavior: reduced ? "instant" : "smooth" });

  function tick(t) {
    raf = 0;
    const dt = Math.min(.05, (t - tp) / 1000); tp = t;
    cur += (target - cur) * (reduced ? 1 : 1 - Math.pow(.0008, dt));   // same glide at any frame rate
    if (Math.abs(target - cur) < .1) cur = target;
    vel += ((cur - last) / Math.max(dt, .001) - vel) * Math.min(1, dt * 8); last = cur;
    track.style.transform = `translate3d(${(-cur).toFixed(2)}px,0,0)`;

    // the hour in the middle of the screen sets the clock, the wall and the light
    const mid = cur + W / 2, h = hourAt(mid), [, wall, night] = along(WALL, h), s = along(SUN, h);
    const hh = Math.floor(h + 1e-6), mm = Math.floor((h - hh) * 60 + 1e-3), now = String(hh).padStart(2, "0") + String(mm).padStart(2, "0");
    if (now !== minute) { minute = now; digits.forEach((d, i) => { if (d.textContent !== now[i]) d.textContent = now[i]; }); }
    const st = stage.style;
    st.setProperty("--wall", rgb(wall));
    st.setProperty("--night", night.toFixed(3));
    // on a phone the clock stands above the title first and goes under the prints when they come
    if (mob) st.setProperty("--cy", `${lerp(tall ? 54 : 36, 78, clamp(cur / (W * .7), 0, 1)).toFixed(2)}%`);
    st.setProperty("--cordc", rgb(lerp([150, 138, 122], [128, 118, 110], night)));
    const sx = Math.round(lerp(-22, 22, clamp((h - 6) / 13, 0, 1)));
    st.setProperty("--sx", sx + "px");
    light.style.opacity = s[5].toFixed(3);
    light.style.setProperty("--sun", rgb(s[6]));
    light.style.transform = `translate3d(${(s[1] * W - light.offsetWidth / 2).toFixed(1)}px,${(s[2] * H).toFixed(1)}px,0) skewX(${s[3].toFixed(2)}deg) scaleY(${s[4].toFixed(3)})`;
    if (night > .5 !== dark) { dark = night > .5; sec.classList.toggle("is-night", dark); dispatchEvent(new Event("scroll")); }

    for (const b of bulbs) { const lit = h > 18.75 && b.late && b.x - cur < W * .86; if (lit !== b.on) { b.on = lit; b.el.classList.toggle("on", lit); } }
    for (const it of items) {
      if (it.img && near && it.x - cur < W * 3) { it.img.src = it.img.dataset.src; it.img = null; }
      if (Math.abs(it.x - mid) > W) continue;
      if (!reduced) {
        it.av += (-22 * it.k * it.a - 2.2 * it.av + vel * .003 / it.k) * dt;
        it.a = clamp(it.a + it.av * dt * 10, -8, 8);
      }
      it.box.style.transform = `rotate(${(it.tilt + it.a).toFixed(2)}deg)`;
    }
    if (on) kick();
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  addEventListener("scroll", () => { read(); if (on) kick(); }, { passive: true });
  new ResizeObserver(build).observe(stage);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { tp = performance.now(); kick(); } }).observe(sec);
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { near = true; io.disconnect(); kick(); } }, { rootMargin: "1400px 0px" }).observe(sec);

  /* pull the line with a mouse or a finger: it is the same movement as scrolling the page */
  let drag = null, dragged = false, fling = 0;
  const scrollByNow = (dy) => scrollBy({ top: dy, behavior: "instant" });
  stage.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    cancelAnimationFrame(fling); dragged = false;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, v: 0, t: e.timeStamp, live: false };
  });
  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.live) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.live = dragged = true; stage.classList.add("is-drag");
    }
    const dt = Math.max(1, e.timeStamp - drag.t);
    drag.v = drag.v * .6 + (dx / dt) * .4;
    drag.x = e.clientX; drag.t = e.timeStamp;
    scrollByNow(-dx / ratio);
  });
  const drop = () => {
    if (!drag) return;
    let v = drag.live ? -drag.v * 16 / ratio : 0;
    drag = null; stage.classList.remove("is-drag");
    const glide = () => { v *= .94; if (Math.abs(v) < .4) return; scrollByNow(v); fling = requestAnimationFrame(glide); };
    if (Math.abs(v) > 1 && !reduced) glide();
    setTimeout(() => { dragged = false; }, 0);
  };
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop);

  // keyboard: a focused print is brought to the middle of the screen
  track.addEventListener("focusin", (e) => {
    stage.scrollLeft = 0;
    if (!e.target.matches(":focus-visible")) return;
    const it = items.find((i) => i.el === e.target);
    if (it && Math.abs(it.x - cur - W / 2) > W * .3) goTo(it.x - W / 2);
  });
  build();
})();
