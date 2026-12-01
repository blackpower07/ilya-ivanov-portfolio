/* Ilya Ivanov: portfolio. Films grid, contact sheet, project viewer, brief form.
   The hero film lives in film.js (WebGL module). */
(() => {
  "use strict";
  const SITE = window.SITE || {};
  const RU = document.documentElement.lang === "ru";
  // on the Russian page, Russian titles and descriptions replace the English ones
  const PROJECTS = (window.PROJECTS || []).map((p) => (RU && p.ru ? { ...p, ...p.ru } : p));
  window.PROJECTS_L = PROJECTS;
  const T = RU ? {
    openNow: "Открыть проект с плёнки", play: "Запустить плёнку", pause: "Остановить плёнку", open: "Открыть проект",
    photo: "фото", errName: "Напишите, как к вам обращаться", errContact: "Оставьте почту или ник в Телеграме",
    errTypo: "Похоже на опечатку: нужна почта вида name@mail.ru или ник вида @username",
    sending: "Отправляем…", send: "Отправить заявку", ok: "Заявка у меня. Отвечу в течение дня.", got: "Получено.",
    fail: (e) => `Не получилось отправить. Напишите на <a class="link" href="mailto:${e}">${e}</a> или попробуйте ещё раз.`,
    subject: "Заявка с сайта: ",
    sentTitle: "Заявка у меня!", sentText: (n) => `Спасибо, ${n}. Отвечу в течение дня и предложу время для созвона.`, again: "Отправить ещё одну",
  } : {
    openNow: "Open the project now on the film", play: "Play the film", pause: "Pause the film", open: "Open the project",
    photo: "photograph", errName: "Tell me what to call you", errContact: "Leave an email or a Telegram username",
    errTypo: "Looks like a typo: an email like name@mail.com or a username like @name",
    sending: "Sending…", send: "Send the brief", ok: "Got it. I'll reply within a day.", got: "Got it.",
    fail: (e) => `Couldn't send it. Write to <a class="link" href="mailto:${e}">${e}</a> or try again.`,
    subject: "Brief from the site: ",
    sentTitle: "Brief received!", sentText: (n) => `Thank you, ${n}. I'll reply within a day and suggest a time for a call.`, again: "Send another one",
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = matchMedia("(hover: hover)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const pad2 = (n) => String(n).padStart(2, "0");
  const metaOf = (p) => [p.kind, p.place].filter(Boolean).join(" · ");
  const coverOf = (m) => (m.type === "video" ? m.poster : m.src);

  /* ---------- Contacts from config.js ---------- */
  if (SITE.email) {
    for (const a of [$("#mailLink"), $("#footMail")]) a.href = "mailto:" + SITE.email;
    $("#mailLink").textContent = SITE.email;
  }
  if (SITE.telegram) $("#footTg").href = SITE.telegram;
  if (SITE.youtube) $("#footYt").href = SITE.youtube;
  if (SITE.instagram) $("#footIg").href = SITE.instagram;
  $("#year").textContent = new Date().getFullYear();
  if (SITE.filmStock) $(".foot__copy span").textContent = SITE.filmStock;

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
     Films: an editorial grid, loops play while on screen
     ========================================================= */
  const reels = $("#reels");
  const films = PROJECTS.map((p, i) => ({ p, i })).filter((x) => x.p.group === "film");
  const vio = "IntersectionObserver" in window && !reduced
    ? new IntersectionObserver((ens) => ens.forEach((en) => {
        const v = en.target;
        if (en.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add("is-on")).catch(() => {}); }
        else v.pause();
      }), { rootMargin: "120px 0px" })
    : null;
  films.forEach(({ p, i }, n) => {
    const m = p.media[0];
    const b = document.createElement("button");
    b.type = "button";
    b.className = `card card--${n + 1}`;
    b.setAttribute("aria-label", `${p.title}, ${metaOf(p)}. ${T.open}`);
    b.innerHTML = `
      <div class="card__media">
        <img src="${coverOf(m)}" alt="" loading="lazy">
        ${m.type === "video" ? `<video muted loop playsinline preload="none" data-src="${m.md || m.src}"></video>` : ""}
        <span class="card__n mono">${pad2(i + 1)}</span>
      </div>
      <div class="card__row"><span class="card__title">${p.title}</span><span class="card__meta mono">${metaOf(p)}</span></div>`;
    b.addEventListener("click", () => openViewer(i, 0, b));
    reels.appendChild(b);
    const v = b.querySelector("video");
    if (v && vio) vio.observe(v);
  });

  /* =========================================================
     Stills: contact sheet with a grease-pencil mark and a loupe
     ========================================================= */
  const sheet = $("#sheet"), loupe = $("#loupe"), loupeImg = $("#loupeImg"), loupeTag = $("#loupeTag");
  const stills = [];
  PROJECTS.forEach((p, i) => { if (p.group === "stills") p.media.forEach((m, k) => stills.push({ p, i, m, k })); });
  // a hand-drawn box, slightly off, the way a pencil marks a contact sheet
  const pencil = (seed) => {
    const r = (a) => (Math.sin(seed * 12.9898 + a * 78.233) * 43758.5453 % 1) * 1.6;
    return `<svg class="pencil" viewBox="0 0 100 70" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" stroke-dasharray="1" d="M${3 + r(1)} ${5 + r(2)} C 30 ${3 + r(3)}, 70 ${4 + r(4)}, ${97 + r(5)} ${3 + r(6)} C ${98 + r(7)} 25, ${96 + r(8)} 50, ${97 + r(9)} ${66 + r(10)} C 70 ${67 + r(11)}, 30 ${65 + r(12)}, ${2 + r(13)} ${67 + r(14)} C ${3 + r(15)} 45, ${1 + r(16)} 20, ${4 + r(17)} ${2 + r(18)} L ${12 + r(19)} ${6 + r(20)}"/></svg>`;
  };
  let strip = null, current = null;
  stills.forEach((s, n) => {
    if (n % 4 === 0) {
      strip = document.createElement("div");
      strip.className = "strip";
      strip.innerHTML = `<span class="strip__edge mono">${SITE.filmStock || "IVANOV 400"} · ${n / 4 + 1}</span>`;
      sheet.appendChild(strip);
    }
    const w = document.createElement("div");
    w.className = "frame-wrap";
    w.innerHTML = `<button class="frame" type="button" aria-label="${s.p.title}, ${T.photo} ${s.k + 1}"><img src="${s.m.thumb || s.m.src}" alt="" loading="lazy" decoding="async"><span class="frame__no mono">${n + 1}A</span></button>${pencil(n + 1)}`;
    const btn = w.firstElementChild;
    s.el = w; s.n = n;
    btn.addEventListener("pointerenter", () => select(s));
    btn.addEventListener("focus", () => select(s));
    btn.addEventListener("click", () => openViewer(s.i, s.k, btn));
    strip.appendChild(w);
  });
  function select(s) {
    if (current === s) return;
    if (current) current.el.classList.remove("is-on");
    current = s;
    s.el.classList.add("is-on");
    loupe.classList.add("is-swap");
    const img = new Image();
    img.onload = () => { loupeImg.src = s.m.src; loupe.classList.remove("is-swap"); };
    img.src = s.m.src;
    loupeImg.alt = `${s.p.title}, ${T.photo} ${s.k + 1}`;
    loupeTag.innerHTML = `<span>${pad2(s.n + 1)}A · ${s.p.title}</span><span>${s.p.place || ""}</span>`;
  }
  if (stills.length) { select(stills[0]); loupeImg.src = stills[0].m.src; loupe.classList.remove("is-swap"); }
  loupe.addEventListener("click", () => current && openViewer(current.i, current.k, loupe));

  /* =========================================================
     Project viewer
     ========================================================= */
  const viewer = $("#viewer"), vStage = $("#vStage");
  let open = 0, returnFocus = null;
  function renderViewer(i, k = 0) {
    const p = PROJECTS[i];
    open = i;
    $("#vNum").textContent = pad2(i + 1) + " / " + pad2(PROJECTS.length);
    $("#vTitle").textContent = p.title;
    $("#vMeta").textContent = metaOf(p);
    $("#vDesc").textContent = p.desc || "";
    vStage.innerHTML = "";
    p.media.forEach((m) => {
      let n;
      if (m.type === "video") {
        n = document.createElement("video");
        Object.assign(n, { src: m.src, poster: m.poster || "", muted: true, loop: true, playsInline: true, controls: true, autoplay: !reduced, preload: "metadata" });
        n.setAttribute("muted", "");
      } else {
        n = document.createElement("img");
        n.src = m.src; n.alt = `${p.title}`; n.decoding = "async";
      }
      vStage.appendChild(n);
    });
    const target = vStage.children[k];
    if (target) requestAnimationFrame(() => target.scrollIntoView({ inline: "center", block: "nearest" }));
  }
  function openViewer(i, k, from) {
    returnFocus = from || null;
    renderViewer(i, k);
    viewer.hidden = false;
    viewer.classList.add("is-open");
    document.body.style.overflow = "hidden";
    if (window.FILM) window.FILM.pause(true);
    $("#vClose").focus();
  }
  function closeViewer() {
    viewer.hidden = true;
    viewer.classList.remove("is-open");
    vStage.innerHTML = "";
    document.body.style.overflow = "";
    if (window.FILM) window.FILM.pause(pauseBtn.getAttribute("aria-pressed") === "true");
    if (returnFocus && returnFocus.focus) returnFocus.focus();
  }
  $("#vClose").addEventListener("click", closeViewer);
  $("#vPrev").addEventListener("click", () => renderViewer((open - 1 + PROJECTS.length) % PROJECTS.length));
  $("#vNext").addEventListener("click", () => renderViewer((open + 1) % PROJECTS.length));
  addEventListener("keydown", (e) => {
    if (viewer.hidden) return;
    if (e.key === "Escape") closeViewer();
    if (e.key === "ArrowRight" && e.target.tagName !== "VIDEO") renderViewer((open + 1) % PROJECTS.length);
    if (e.key === "ArrowLeft" && e.target.tagName !== "VIDEO") renderViewer((open - 1 + PROJECTS.length) % PROJECTS.length);
    if (e.key === "Tab") {
      const f = [...viewer.querySelectorAll("button, video[controls]")].filter((n) => n.offsetParent);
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
      <h3 class="sent__title">${T.sentTitle}</h3><p class="sent__text">${T.sentText(safe)}</p>
      <button class="btn btn--ghost sent__again" type="button">${T.again}</button>`;
    form.classList.add("is-sent");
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
      status.innerHTML = T.fail(SITE.email);
    } finally {
      clearTimeout(timer);
      submit.disabled = false; submit.firstElementChild.textContent = T.send;
    }
  });
})();
