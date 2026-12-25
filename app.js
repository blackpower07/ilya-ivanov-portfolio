/* Ilya Ivanov: portfolio. Hero captions, film cards, project viewer, brief form.
   film.js: the film in the hero · cut.js: the edit · day.js: photos on a line · sheet.js: contact sheet · ui.js: header and small things */
(() => {
  "use strict";
  const SITE = window.SITE || {};
  const LANG = document.documentElement.lang;
  // on a translated page its titles and descriptions replace the English ones (projects.js: ru, fr, es)
  const PROJECTS = (window.PROJECTS || []).map((p) => (p[LANG] ? { ...p, ...p[LANG] } : p));
  window.PROJECTS_L = PROJECTS;
  const T = window.L10N;                                          // from _build/ui-strings.mjs
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lite = reduced || !!(navigator.connection && navigator.connection.saveData);   // posters only
  const $ = (s, r = document) => r.querySelector(s);
  const pad2 = (n) => String(n).padStart(2, "0");
  const metaOf = (p) => [p.kind, p.place].filter(Boolean).join(" · ");
  const coverOf = (m) => (m.type === "video" ? m.framePoster : m.thumb);

  /* Which file of a clip to play: as many pixels as the screen shows. w = width of the 16:9 picture on the page, CSS px */
  const HEVC = !!document.createElement("video").canPlayType('video/mp4; codecs="hvc1.2.4.L150.B0"');
  const clipFor = (m, w) => {
    const px = w * Math.min(2, devicePixelRatio || 1);
    return px > 2100 && m.xl && HEVC ? m.xl : px > 1400 ? m.src : m.md;
  };
  Object.assign(window, { CLIP_FOR: clipFor, LITE: lite });

  /* ---------- Contacts from config.js ---------- */
  if (SITE.email) {
    for (const a of [$("#mailLink"), $("#footMail")]) a.href = "mailto:" + SITE.email;
    $("#mailLink").textContent = SITE.email;
  }
  // every link marked data-social="telegram|youtube|instagram" opens the profile from config.js
  document.querySelectorAll("[data-social]").forEach((a) => {
    const url = SITE[a.dataset.social];
    if (url && !/\.(me|com)\/?$/.test(url)) a.href = url;
  });
  $("#year").textContent = new Date().getFullYear();
  if (SITE.filmStock) $(".foot__copy span").textContent = SITE.filmStock;
  // the name in the footer runs from edge to edge in every language
  const word = $(".foot__word");
  const fitWord = () => { word.style.fontSize = "100px"; const w = word.getBoundingClientRect().width; word.style.fontSize = 100 * word.parentElement.querySelector(".foot__copy").clientWidth / w * 1.004 + "px"; };
  document.fonts.ready.then(fitWord); addEventListener("resize", fitWord);

  /* =========================================================
     Hero captions and controls (the film itself is film.js)
     ========================================================= */
  const now = $("#now"), nowNum = $("#nowNum"), nowTitle = $("#nowTitle"), nowMeta = $("#nowMeta");
  let nowIndex = 0, nowK = 0;
  addEventListener("film:now", (e) => {
    const { index, k } = e.detail;
    nowK = k;
    if (index === nowIndex && nowTitle.textContent) return;
    nowIndex = index;
    const p = PROJECTS[index];
    nowNum.textContent = pad2(index + 1) + " / " + pad2(PROJECTS.length);
    nowTitle.textContent = p.title;
    nowMeta.textContent = metaOf(p);
    now.classList.remove("is-swap"); void now.offsetWidth; now.classList.add("is-swap");
  });
  addEventListener("film:open", (e) => openViewer(e.detail.index, e.detail.k, document.activeElement));
  addEventListener("film:wound", () => $("#wind").classList.add("is-done"), { once: true });
  now.addEventListener("click", () => openViewer(nowIndex, nowK, now));
  now.setAttribute("aria-label", T.openNow);

  document.querySelectorAll("[data-scrub]").forEach((b) =>
    b.addEventListener("click", () => window.FILM && window.FILM.scrub(Number(b.dataset.scrub))));
  const pauseBtn = $("#scrubPause");
  const setPaused = (v) => {
    pauseBtn.setAttribute("aria-pressed", String(v));
    pauseBtn.setAttribute("aria-label", v ? T.play : T.pause);
    if (window.FILM) window.FILM.pause(v);
  };
  pauseBtn.addEventListener("click", () => setPaused(pauseBtn.getAttribute("aria-pressed") !== "true"));
  if (reduced) setPaused(true);

  // fallback strip when WebGL is unavailable
  const fb = $("#fallback");
  (window.STRIP || []).forEach(([id, k]) => {
    const p = PROJECTS.find((x) => x.id === id);
    if (!p) return;
    const li = document.createElement("li");
    li.innerHTML = `<img src="${coverOf(p.media[k])}" alt="" loading="lazy">`;
    fb.appendChild(li);
  });

  /* =========================================================
     Films: a card is a short cut of its film. The shots follow each other with hard cuts;
     sliding the mouse across the picture flips through them, like skimming a clip in an edit
     ========================================================= */
  const reels = $("#reels"), live = new Set();
  const wideOf = (box) => Math.max(box.clientWidth, box.clientHeight * 16 / 9);
  function filmCard({ p, i }, n) {
    const shots = p.media, el = document.createElement("button");
    el.type = "button";
    el.className = `card card--${n + 1}`;
    el.setAttribute("aria-label", `${p.title}, ${metaOf(p)}. ${T.open}`);
    el.innerHTML = `
      <span class="card__media"><img alt="" decoding="async"><video muted playsinline preload="none"></video><video muted playsinline preload="none"></video>
        <span class="card__cuts" aria-hidden="true">${shots.map(() => "<i></i>").join("")}</span></span>
      <span class="card__row"><span class="card__title">${p.title}</span><span class="card__meta mono">${metaOf(p)}</span></span>`;
    reels.appendChild(el);
    const box = el.querySelector(".card__media"), img = box.querySelector("img"), marks = [...box.querySelectorAll("i")];
    const vids = [...box.querySelectorAll("video")].map((v) => ({ v, k: -1, up: false }));
    let k = 0, air = null, skim = false, warm = false;      // k = shot on air, air = the player showing it
    const still = (j) => { img.src = shots[j].poster; img.style.objectPosition = `${shots[j].fx * 100}% 50%`; };
    const load = (d, j) => {
      if (d.k === j) return d;
      d.k = j; d.up = false; d.v.classList.remove("is-on");
      d.v.style.objectPosition = `${shots[j].fx * 100}% 50%`;
      d.v.src = clipFor(shots[j], wideOf(box)); d.v.preload = "auto"; d.v.load();
      return d;
    };
    const mark = (part) => marks.forEach((m, j) => m.style.setProperty("--p", j < k ? 1 : j > k ? 0 : part.toFixed(3)));
    // put shot j on air: the still first, the moving picture the moment its first frame is there
    function cut(j) {
      k = j; mark(0);
      const d = vids.find((x) => x.k === j) || vids.find((x) => x !== air) || vids[0], prev = air;
      const ready = d.k === j && d.v.readyState >= 3;
      if (!ready || skim) { still(j); vids.forEach((x) => x.v.classList.remove("is-on")); }
      load(d, j); air = d; d.v.currentTime = 0;
      const show = () => { if (air !== d || d.k !== j) return; d.up = true; d.v.classList.add("is-on"); if (prev && prev !== d) { prev.v.classList.remove("is-on"); prev.v.pause(); } };
      const go = d.v.play();
      if (go) go.then(() => (d.v.requestVideoFrameCallback ? d.v.requestVideoFrameCallback(show) : show())).catch(() => {});
    }
    const card = {
      on() { if (lite) return; if (!air) cut(0); else air.v.play().catch(() => {}); live.add(card); beat(); },
      off() { live.delete(card); vids.forEach((x) => x.v.pause()); },
      step() {
        if (!air || !air.up) return;
        const v = air.v, end = (v.duration || 9) - shots[k].xf, t = v.currentTime;
        mark(Math.min(1, t / end));
        if (shots.length < 2) { if (t >= end) v.currentTime = 0; return; }
        const nx = (k + 1) % shots.length;
        if (t > end * .35 && !skim) { const o = vids.find((x) => x !== air); if (o.k !== nx) load(o, nx); }
        if (t >= end - .02) { if (skim) v.currentTime = 0; else cut(nx); }
      },
    };
    img.loading = "lazy"; still(0);
    el.addEventListener("click", () => openViewer(i, k, el));
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || lite) return;
      if (!warm) { warm = true; shots.forEach((m) => { new Image().src = m.poster; }); }
      const r = box.getBoundingClientRect(), j = Math.max(0, Math.min(shots.length - 1, Math.floor((e.clientX - r.left) / r.width * shots.length)));
      if (e.clientY > r.bottom) return;
      skim = true;
      if (j !== k) cut(j);
    });
    el.addEventListener("pointerleave", () => { skim = false; });
    return { el, card };
  }
  let beating = 0;
  function beat() { if (!beating && live.size) beating = requestAnimationFrame(() => { beating = 0; live.forEach((c) => c.step()); beat(); }); }
  const cards = PROJECTS.map((p, i) => ({ p, i })).filter((x) => x.p.group === "film").map(filmCard);
  const cio = new IntersectionObserver((ens) => ens.forEach((en) => {
    const c = cards.find((x) => x.el === en.target).card;
    if (en.isIntersecting) c.on(); else c.off();
  }), matchMedia("(max-width: 600px)").matches ? { threshold: .6 } : { rootMargin: "60px 0px", threshold: .12 });
  cards.forEach((c) => cio.observe(c.el));

  // a service opens the form with its line already ticked
  document.querySelectorAll("[data-pick]").forEach((a) => a.addEventListener("click", () => {
    const box = [...document.querySelectorAll('#briefForm [name="services"]')].find((x) => x.value === a.dataset.pick);
    if (box) box.checked = true;
  }));

  /* =========================================================
     Project viewer
     ========================================================= */
  const viewer = $("#viewer"), vStage = $("#vStage"), vPause = $("#vPause"), vMarks = $("#vMarks");
  let open = 0, at = 0, held = reduced, aimed = 0, returnFocus = null;       // at = the shot in the middle, the only one that plays
  function air() {
    const p = PROJECTS[open];
    [...vStage.children].forEach((n, j) => {
      if (vMarks.children[j]) vMarks.children[j].classList.toggle("is-on", j === at);
      if (n.tagName !== "VIDEO") return;
      if (j === at && !held) n.play().catch(() => {}); else n.pause();
    });
    const m = p.media[at];
    $("#vMeta").textContent = m && m.type === "photo" ? [m.where, m.date, m.at].filter(Boolean).join(" · ") : metaOf(p);
  }
  function hold(v) { held = v; vPause.setAttribute("aria-pressed", String(v)); air(); }
  function aim(j, soft) {
    at = j; aimed = performance.now();
    if (vStage.children[j]) vStage.children[j].scrollIntoView({ inline: "center", block: "nearest", behavior: soft && !reduced ? "smooth" : "instant" });
    air();
  }
  // arrows go from shot to shot and over the edge into the next project
  function stepBy(d) {
    const j = at + d, i = (open + d + PROJECTS.length) % PROJECTS.length;
    if (vStage.children[j]) aim(j, true); else renderViewer(i, d < 0 ? PROJECTS[i].media.length - 1 : 0);
  }
  let vRaf = 0;
  vStage.addEventListener("scroll", () => {
    if (!vRaf) vRaf = requestAnimationFrame(() => {
      vRaf = 0;
      if (performance.now() - aimed < 700) return;
      const s = vStage.getBoundingClientRect(), off = [...vStage.children].map((n) => { const r = n.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - s.left - s.width / 2); });
      const j = off.indexOf(Math.min(...off));
      if (j >= 0 && j !== at) { at = j; air(); }
    });
  }, { passive: true });
  vStage.addEventListener("click", (e) => {
    const j = [...vStage.children].indexOf(e.target);
    if (j < 0) return;
    if (j !== at) aim(j, true); else if (e.target.tagName === "VIDEO") hold(!held);
  });
  vPause.addEventListener("click", () => hold(!held));
  function renderViewer(i, k = 0) {
    const p = PROJECTS[i];
    open = i;
    $("#vNum").textContent = pad2(i + 1) + " / " + pad2(PROJECTS.length);
    $("#vTitle").textContent = p.title;
    vMarks.innerHTML = p.media.length > 1 ? "<i></i>".repeat(p.media.length) : "";
    vPause.hidden = !p.media.some((m) => m.type === "video"); vPause.setAttribute("aria-pressed", String(held));
    $("#vDesc").textContent = p.desc || "";
    vStage.innerHTML = "";
    p.media.forEach((m, j) => {
      let n;
      if (m.type === "video") {
        n = document.createElement("video");
        Object.assign(n, { src: clipFor(m, Math.min(innerWidth, innerHeight * .7 * 16 / 9)), poster: m.poster, muted: true, loop: true, playsInline: true, preload: Math.abs(j - k) < 2 ? "auto" : "metadata" });
        n.setAttribute("muted", ""); n.setAttribute("playsinline", "");
      } else {
        n = document.createElement("img");
        n.src = m.src; n.alt = [m.where, m.date, m.at].filter(Boolean).join(", "); n.decoding = "async";
        n.style.aspectRatio = m.v ? "2 / 3" : "3 / 2"; n.style.setProperty("--r", m.v ? 2 / 3 : 1.5);
      }
      vStage.appendChild(n);
    });
    at = k; air();
    requestAnimationFrame(() => aim(k));
  }
  function openViewer(i, k, from) {
    returnFocus = from || null;
    renderViewer(i, k);
    viewer.hidden = false;
    viewer.classList.add("is-open");
    document.documentElement.style.overflow = "hidden";
    if (window.FILM) window.FILM.pause(true);
    live.forEach((c) => c.off());
    $("#vClose").focus();
  }
  function closeViewer() {
    viewer.hidden = true;
    viewer.classList.remove("is-open");
    vStage.innerHTML = "";
    document.documentElement.style.overflow = "";
    if (window.FILM) window.FILM.pause(pauseBtn.getAttribute("aria-pressed") === "true");
    cards.forEach((c) => { cio.unobserve(c.el); cio.observe(c.el); });
    if (returnFocus && returnFocus.focus) returnFocus.focus({ preventScroll: true });
  }
  $("#vClose").addEventListener("click", closeViewer);
  $("#vPrev").addEventListener("click", () => renderViewer((open - 1 + PROJECTS.length) % PROJECTS.length));
  $("#vNext").addEventListener("click", () => renderViewer((open + 1) % PROJECTS.length));
  addEventListener("keydown", (e) => {
    if (viewer.hidden) return;
    if (e.key === "Escape") closeViewer();
    if (e.key === "ArrowRight") { e.preventDefault(); stepBy(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); stepBy(-1); }
    if (e.key === "Tab") {
      const f = [...viewer.querySelectorAll("button")].filter((n) => n.offsetParent);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* =========================================================
     Brief form → Google Apps Script (email + sheet)
     ========================================================= */
  const form = $("#briefForm"), status = $("#formStatus"), submit = $("#submitBtn");
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const tgRe = /^(@|https?:\/\/t\.me\/|t\.me\/)[A-Za-z0-9_]{4,}$/;
  const phoneRe = /^\+?[\d\s()-]{7,}$/;
  function setErr(name, msg) {
    const input = form.elements[name];
    input.closest(".field").classList.toggle("has-error", !!msg);
    $(`#f-${name}-err`).textContent = msg || "";
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (msg) input.setAttribute("aria-describedby", `f-${name}-err`); else input.removeAttribute("aria-describedby");
  }
  function checkName() {
    const v = form.elements.name.value.trim();
    if (v.length < 2) { setErr("name", T.errName); return false; }
    setErr("name"); return true;
  }
  function checkContact() {
    const v = form.elements.contact.value.trim();
    if (!v) { setErr("contact", T.errContact); return false; }
    if (!(emailRe.test(v) || tgRe.test(v) || phoneRe.test(v))) { setErr("contact", T.errTypo); return false; }
    setErr("contact"); return true;
  }
  function validate() { const a = checkName(), b = checkContact(); return a && b; }
  // each field is checked on its own, and only after something was typed into it; typing clears its error
  form.elements.name.addEventListener("blur", () => form.elements.name.value && checkName());
  form.elements.contact.addEventListener("blur", () => form.elements.contact.value && checkContact());
  for (const n of ["name", "contact"]) form.elements[n].addEventListener("input", () => setErr(n));

  // after a successful send: a drawn check, a burst of warm sparks and a thank-you
  function showSent(name) {
    const box = document.createElement("div");
    box.className = "sent";
    box.setAttribute("role", "status");
    const sparks = Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2, r = 70 + (i % 3) * 26;
      return `<i style="--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;--d:${(i % 4) * 40}ms"></i>`;
    }).join("");
    const safe = String(name).replace(/[<>&"]/g, "");
    box.innerHTML = `<div class="sent__mark"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" pathLength="1"/><path d="M25 41l10 10 20-22" pathLength="1"/></svg><span class="sent__sparks" aria-hidden="true">${sparks}</span></div>
      <h3 class="sent__title">${T.sentTitle}</h3><p class="sent__text">${fill(T.sentText, { name: safe })}</p>
      <button class="btn btn--ghost sent__again" type="button">${T.again}</button>`;
    form.classList.add("is-sent");
    // on a phone the answer is shorter than the form was: bring it to the middle of the screen
    requestAnimationFrame(() => box.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" }));
    form.appendChild(box);
    box.querySelector(".sent__again").addEventListener("click", () => { box.remove(); form.classList.remove("is-sent"); form.elements.name.focus(); });
  }


  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.className = "form__status"; status.textContent = "";
    if (!validate()) { form.querySelector('[aria-invalid="true"]').focus(); return; }
    const fd = new FormData(form);
    const data = {
      name: fd.get("name").trim(),
      contact: fd.get("contact").trim(),
      services: fd.getAll("services").join(", "),
      budget: fd.get("budget") || "",
      deadline: fd.get("deadline") || "",
      message: (fd.get("message") || "").trim(),
      website: fd.get("website") || "",
      page: location.href,
      lang: document.documentElement.lang,
    };
    if (data.website) { status.textContent = T.got; return; }   // honeypot: a bot filled the hidden field
    submit.disabled = true; submit.firstElementChild.textContent = T.sending;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const viaFormSubmit = () => fetch(`https://formsubmit.co/ajax/${SITE.email}`, {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({
          _subject: `${T.subject}${data.name}`, _template: "table", _captcha: "false", _replyto: emailRe.test(data.contact) ? data.contact : undefined,
          Name: data.name, Contact: data.contact, Needs: data.services || "-", Budget: data.budget || "-", Deadline: data.deadline || "-", Message: data.message || "-", Lang: data.lang, Page: data.page,
        }),
      }).then(async (r) => { const o = await r.json().catch(() => ({})); if (!r.ok || o.success === "false" || o.success === false) throw new Error("formsubmit"); });
      let sent = false;
      if (SITE.formEndpoint) {
        // Google Apps Script: a row in the sheet + an email
        try {
          const res = await fetch(SITE.formEndpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data), signal: ctrl.signal });
          const out = await res.json();
          sent = res.ok && out.ok !== false;
        } catch (_) { sent = false; }
      }
      // fallback: straight to the inbox
      if (!sent) await viaFormSubmit();
      form.reset();
      showSent(data.name);
    } catch (err) {
      status.className = "form__status is-err";
      status.innerHTML = fill(T.fail, { mail: SITE.email });
    } finally {
      clearTimeout(timer);
      submit.disabled = false; submit.firstElementChild.textContent = T.send;
    }
  });
})();
