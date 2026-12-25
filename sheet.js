/* Contact sheet: four lengths of film on a light table and a loupe.
   The sheet is black and white. Under the glass the same frame is in colour, and a frame the glass has passed over stays developed.
   The loupe holds a second copy of the sheet, scaled up and shifted so that the point under its middle matches the point on the table. */
(() => {
  "use strict";
  const table = document.getElementById("table"), film = document.getElementById("tableFilm"), lens = document.getElementById("lens"), inner = document.getElementById("lensIn");
  const P = window.PROJECTS_L || [], pi = P.findIndex((p) => p.group === "sheet");
  if (!table || pi < 0) return;
  const T = window.L10N, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(hover: none)").matches, small = matchMedia("(max-width: 600px)");
  const BEST = new Set(["it-grand", "no-walk"]);            // circled with a grease pencil
  const media = P[pi].media, stock = (window.SITE && window.SITE.filmStock) || "IVANOV 400";
  const cap = document.getElementById("sheetNow");          // place and date of the frame under the glass
  const wide = [], tall = [], done = new Set();             // done: frames that have come up in colour
  media.forEach((m, k) => (m.v ? tall : wide).push({ m, k, no: k + 1 }));
  let twin = null, frames = [], twins = [], boxes = [], now = -1, way = [], cuts = 0;
  let Z = 2.2, D = 0, fx = 0, fy = 0, cx = 0, cy = 0, tx = 0, ty = 0, raf = 0, seen = false, hand = false, moved = false, near = false;

  const mark = `<svg class="mark-pen" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3.5 5.5C28 2.6 71 3.6 97 2.4C98.6 27 96.6 71 97.8 96.6C72 98.4 30 96 2.4 97.8C3.8 70 1.2 30 3.6 2.2L12 5.4"/></svg>`;
  // one length of film: frames, and the small print along its edge
  const strip = (list, kind) => {
    const edge = list.map(({ m, no }) => `<span>${no} ${m.where}</span>`).join("");
    return `<div class="strip strip--${kind}" style="--n:${list.length}" data-stock="${stock}">${list.map(({ m, k, no }) => `<div class="frame-w"><button class="frame${m.v ? " frame--v" : ""}${done.has(k) || reduced ? " is-dev" : ""}" type="button" data-k="${k}" aria-label="${m.where}, ${m.date}. ${T.photo} ${no}"><img src="${m.md}" alt="" loading="lazy" decoding="async"></button>${BEST.has(m.id) ? mark : ""}</div>`).join("")}<div class="strip__e" aria-hidden="true">${edge}</div></div>`;
  };
  const by = (list, n) => list.reduce((a, x, i) => { if (i % n) a[a.length - 1].push(x); else a.push([x]); return a; }, []);
  // 35 mm is cut by six frames; a phone gets four to a strip and the first dozen, so that the whole sheet still fits on one screen
  function lay() {
    const n = small.matches ? 4 : 6;
    if (n === cuts) return;
    cuts = n;
    const a = by(wide, n).map((l) => strip(l, "35")), b = by(tall, 5).map((l) => strip(l, "120"));
    film.innerHTML = n === 4 ? a[0] + b[0] + a[1] + b[1] + a[2] : a[0] + b.join("") + a.slice(1).join("");
    twin = film.cloneNode(true);
    twin.removeAttribute("id"); twin.setAttribute("inert", "");
    twin.querySelectorAll("button").forEach((el) => { el.tabIndex = -1; el.removeAttribute("aria-label"); });
    // pictures under the glass are cut off by its edge, so the browser would put off loading them: they are fetched when the table comes near
    twin.querySelectorAll("img").forEach((im) => { im.removeAttribute("loading"); im.dataset.src = im.getAttribute("src"); im.removeAttribute("src"); });
    inner.replaceChildren(twin);
    frames = [...film.querySelectorAll(".frame")]; twins = [...twin.querySelectorAll(".frame img")]; now = -1;
    if (near) load();
  }
  const load = () => twins.forEach((im) => { if (!im.src) im.src = im.dataset.src; });
  film.addEventListener("click", (e) => { const b = e.target.closest(".frame"); if (b && !moved) dispatchEvent(new CustomEvent("film:open", { detail: { index: pi, k: +b.dataset.k } })); });

  function size() {
    lay();
    const t = table.getBoundingClientRect(), f = film.getBoundingClientRect();
    fx = f.left - t.left; fy = f.top - t.top; D = lens.clientWidth;
    twin.style.width = f.width + "px";
    Z = small.matches ? 2 : 2.2;
    boxes = frames.map((b) => { const r = b.getBoundingClientRect(); return [r.left - t.left, r.top - t.top, r.width, r.height]; });
    // the way the loupe takes by itself: along the rows, there and back, every second frame
    const rows = [];
    boxes.forEach(([, y], i) => { const r = rows.find((q) => Math.abs(q.y - y) < 6); if (r) r.i.push(i); else rows.push({ y, i: [i] }); });
    way = rows.flatMap(({ i }, r) => { const s = i.filter((_, j) => !(j % (i.length > 8 ? 3 : 2)) || j === i.length - 1); return r % 2 ? s.reverse() : s; });
    if ((small.matches || innerHeight <= 520) && rows.length > 1) way.push(...way.splice(0, way.findIndex((i) => !rows[0].i.includes(i))));      // on a phone the first row lies right under the text, so begin with the second
    if (!hand) rest(step, true);
    kick();
  }
  const centre = (i) => { const [x, y, w, h] = boxes[i]; return [x + w / 2, y + h / 2]; };
  // sharp file for the frame that lies under the glass
  const sharpen = () => {
    if (!near || now < 0 || small.matches) return;
    const im = twins[now], m = media[+frames[now].dataset.k];
    if (!im.dataset.full) { im.dataset.full = 1; const n = new Image(); n.onload = () => { im.src = m.src; }; n.src = m.src; }
  };
  function draw() {
    raf = 0;
    const k = hand && !touch ? .38 : touch && hand ? 1 : .05;
    cx += (tx - cx) * (reduced ? 1 : k); cy += (ty - cy) * (reduced ? 1 : k);
    lens.style.transform = `translate3d(${cx.toFixed(2)}px,${cy.toFixed(2)}px,0)`;
    twin.style.transform = `translate3d(${(D / 2 - (cx - fx) * Z).toFixed(2)}px,${(D / 2 - (cy - fy) * Z).toFixed(2)}px,0) scale(${Z})`;
    let i = -1;
    boxes.forEach(([x, y, w, h], j) => {
      if (cx > x - 8 && cx < x + w + 8 && cy > y - 8 && cy < y + h + 8) i = j;
      if (seen && !done.has(+frames[j].dataset.k) && Math.hypot(cx - x - w / 2, cy - y - h / 2) < D * .42) { done.add(+frames[j].dataset.k); frames[j].classList.add("is-dev"); }
    });
    if (i >= 0 && i !== now) {
      now = i; const m = media[+frames[i].dataset.k];
      cap.firstElementChild.textContent = m.where; cap.lastElementChild.textContent = m.date;
      if (!reduced) cap.animate([{ opacity: 0, transform: "translateY(7px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" });
    }
    if (Math.abs(tx - cx) + Math.abs(ty - cy) > .15) kick(); else sharpen();
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };

  // until somebody takes it, the loupe walks over the sheet by itself
  let step = 0, timer = 0;
  function rest(i, jump) {
    if (!way.length) return;
    [tx, ty] = centre(way[i % way.length]);
    if (jump) { cx = tx; cy = ty; }
    kick();
  }
  const walk = () => { clearInterval(timer); if (reduced || hand) return; timer = setInterval(() => { if (seen && !hand) rest(++step); }, 2100); };

  const take = (e) => {
    const t = table.getBoundingClientRect();
    hand = true; clearInterval(timer);
    tx = Math.max(0, Math.min(t.width, e.clientX - t.left)); ty = Math.max(0, Math.min(t.height, e.clientY - t.top));
    kick();
  };
  if (!touch) table.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") take(e); });
  // on a phone the loupe is dragged; a tap on it opens the frame below
  let pid = null, ox = 0, oy = 0;
  lens.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") return; const t = table.getBoundingClientRect(); pid = e.pointerId; ox = cx - (e.clientX - t.left); oy = cy - (e.clientY - t.top); moved = false; try { lens.setPointerCapture(pid); } catch (_) {} });
  lens.addEventListener("pointermove", (e) => { if (e.pointerId !== pid) return; moved = true; take({ clientX: e.clientX + ox, clientY: e.clientY + oy }); });
  const drop = (e) => { if (e.pointerId !== pid) return; pid = null; if (!moved) { const b = frames.find((f) => { const r = f.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; }); if (b) dispatchEvent(new CustomEvent("film:open", { detail: { index: pi, k: +b.dataset.k } })); } setTimeout(() => { moved = false; }, 0); };
  lens.addEventListener("pointerup", drop); lens.addEventListener("pointercancel", () => { pid = null; });
  // keyboard: the loupe goes to the focused frame
  film.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) { hand = true; [tx, ty] = centre(frames.indexOf(e.target)); kick(); } });

  lay();
  new ResizeObserver(size).observe(film);
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { near = true; io.disconnect(); load(); } }, { rootMargin: "900px 0px" }).observe(table);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { table.classList.add("is-lit"); kick(); if (!timer) walk(); } }, { threshold: .22 }).observe(table);
})();
