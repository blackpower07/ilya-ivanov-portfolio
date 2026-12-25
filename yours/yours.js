/* The offer: whatever the visitor types becomes the cover, the sample site in the phone and the first line of the request. */
(() => {
  "use strict";
  const T = window.TXT, SITE = window.SITE || {}, R = window.ROOT, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, lite = reduced || !!(navigator.connection && navigator.connection.saveData), lang = document.documentElement.lang;
  const who = $("#who"), when = $("#when"), other = $("#other"), radios = $$("[name=city]"), cov = $("#cov"), layers = $$(".cov__v video"), film = $(".mini__f video"), mini = $("#mini");

  /* Pictures for the sample: cover clip, focus, three photos, clip of the film */
  const V = "media/v/", P = "media/s/t/";
  const CITY = [
    { clip: "pa-seine", x: "61%", pics: [P + "fr-window.jpg", V + "pa-gold-sm.jpg", V + "pa-roofs-sm.jpg"], film: "pa-pont" },
    { clip: "st-es", x: "58%", pics: ["media/story/bcn-tram-s.jpg", P + "es-sitges.jpg", V + "es-girona-sm.jpg"], film: "es-river" },
    { clip: "am-night", x: "40%", pics: [P + "nl-bridge.jpg", P + "nl-canal.jpg", V + "am-houses-sm.jpg"], film: "am-houses" },
  ];
  const HEVC = !!document.createElement("video").canPlayType('video/mp4; codecs="hvc1.2.4.L150.B0"');
  const file = (id) => { const px = Math.max(innerWidth, innerHeight * 16 / 9) * Math.min(2, devicePixelRatio || 1); return R + V + id + (px > 2100 && HEVC && innerWidth > 900 ? "-xl.mp4" : px > 1400 ? ".mp4" : "-md.mp4"); };
  const play = (v, on) => { if (lite) return; if (on) v.play().catch(() => {}); else v.pause(); };

  /* State. Until the visitor types, the page shows examples: a couple, one person, parents */
  const S = { names: "", city: 0, other: "", date: null, own: false };
  const nextSat = () => { const d = new Date(); d.setDate(d.getDate() + 35 + (6 - d.getDay())); return d; };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  when.min = iso(new Date()); S.date = nextSat(); when.value = iso(S.date);
  const cities = radios.map((r) => r.nextElementSibling.textContent), long = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" });
  const cityName = () => (S.city === 2 ? S.other.trim() || demoCity || cities[2] : cities[S.city]);
  let demoCity = "", clip = -1, front = 0;

  /* Names as large as the line allows, two lines at most */
  const ruler = document.createElement("span"), hold = document.createElement("div"); hold.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;overflow:hidden"; hold.append(ruler); ruler.style.cssText = "position:absolute;visibility:hidden;white-space:pre;left:0;top:0;font:260 100px/1 Literata,Georgia,serif;letter-spacing:-.055em"; document.body.append(hold);
  const em = (t) => { ruler.textContent = t; return ruler.getBoundingClientRect().width / 100; };
  function lines(t, max) { let n = 1, w = 0; for (const p of t.split(/\s+/)) { const a = em(p + " "); if (w && w + em(p) > max) { n++; w = 0; } w += a; } return n; }
  function size(t, W, top, low, two) { let s = top; while (s > low && (Math.max(...t.split(/\s+/).map(em)) * s > W || lines(t, W / s) > two)) s -= 2; return s; }
  let fit = "";
  function fitNames(t) {
    const W = who.clientWidth * .985, phone = innerWidth <= 600, top = Math.min(innerWidth * (phone ? .21 : .15), innerHeight * (phone ? .15 : .25), 230);
    const s = size(t || "A", W, top, 26, phone ? 2 : innerHeight > 700 && innerWidth > 900 ? 1 : 2);
    who.style.setProperty("--fs", s + "px"); who.style.height = "auto";
    const n = lines(t || "A", W / s); who.rows = n; who.style.height = Math.ceil(s * (.98 * n + .18)) + 1 + "px";
    mini.style.setProperty("--mfs", size(t || "A", 86, 19, 7, 3) + "cqw");
  }
  const word = (sel, v) => $$(`[data-${sel}]`).forEach((e) => { if (e.textContent !== v) e.textContent = v; });
  function paint() {
    const t = S.names.trim(), d = S.date, c = cityName();
    if (fit !== t + innerWidth + innerHeight) { fit = t + innerWidth + innerHeight; fitNames(t); }
    word("n", t); word("c", c); word("d", `'${String(d.getFullYear()).slice(2)} ${String(d.getMonth() + 1).padStart(2, "0")} ${String(d.getDate()).padStart(2, "0")}`); word("long", long.format(d));
    if (clip !== S.city) {
      const C = CITY[S.city], first = clip < 0; clip = S.city;
      if (!first) { front = 1 - front; }
      const v = layers[front], old = layers[1 - front];
      v.poster = R + V + C.clip + ".jpg"; v.style.setProperty("--x", C.x); mini.style.setProperty("--x", C.x); if (!lite) { v.src = file(C.clip); play(v, seen); }
      v.classList.add("on"); if (!first) { old.classList.remove("on"); setTimeout(() => { if (!old.classList.contains("on")) old.pause(); }, 950); }
      $$("[data-i]", mini).forEach((im) => { const i = +im.dataset.i; im.src = R + (i ? C.pics[i - 1] : V + C.clip + "-sm.jpg"); });
      film.poster = R + V + C.film + "-sm.jpg"; if (!lite) film.src = R + V + C.film + "-sm.mp4";
    }
    const sum = $("#sum"); sum.hidden = !S.own; if (S.own) sum.firstElementChild.textContent = [who.value.trim(), S.city === 2 && !S.other.trim() ? "" : c, long.format(d)].filter(Boolean).join(", ");
  }

  /* Examples type themselves until the first touch */
  let timer = 0, k = 0, seen = true;
  const wait = (f, ms) => { clearTimeout(timer); timer = setTimeout(f, ms); };
  function example(i) { const [n, c, own] = T.demo[i]; demoCity = own || ""; S.city = c; radios[c].checked = true; return n; }
  function type(n, i) { S.names = n.slice(0, i); who.placeholder = S.names || " "; paint(); if (i < n.length) wait(() => type(n, i + 1), 70 + Math.random() * 60); else wait(() => wipe(n, n.length), 3200); }
  function wipe(n, i) { if (!seen) return wait(() => wipe(n, i), 800); if (i > 1) { S.names = n.slice(0, i - 1); who.placeholder = S.names; paint(); return wait(() => wipe(n, i - 1), 34); } k = (k + 1) % T.demo.length; type(example(k), 1); }
  function mine() {
    if (S.own) return; S.own = true; clearTimeout(timer);
    const c = S.city; who.placeholder = S.names = T.demo[c][0]; if (c === 2) { S.city = 0; radios[0].checked = true; demoCity = ""; who.placeholder = S.names = T.demo[0][0]; }
  }
  const take = () => { S.names = who.value.trim() || who.placeholder; paint(); };
  who.addEventListener("focus", () => { if (S.own) return; clearTimeout(timer); who.placeholder = S.names = T.demo[S.city][0]; paint(); });
  who.addEventListener("blur", () => { if (!S.own) wait(() => wipe(S.names, S.names.length), 2500); });
  who.addEventListener("input", () => { if (/\n/.test(who.value)) { who.value = who.value.replace(/\s*\n\s*/g, " "); who.blur(); } mine(); take(); });
  who.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); who.blur(); } });
  radios.forEach((r, i) => r.addEventListener("change", () => { mine(); S.city = i; other.hidden = i !== 2; if (i === 2) other.focus(); take(); }));
  other.addEventListener("input", () => { S.other = other.value; paint(); });
  when.addEventListener("change", () => { const d = when.value && new Date(when.value + "T12:00"); if (d && !isNaN(d)) { mine(); S.date = d; take(); } });

  /* The phone leafs through the sample as the list goes by */
  const box = $("#in"), phone = $(".phone"), items = $$(".in li"), narrow = matchMedia("(max-width: 600px)");
  let ask = 0;
  function leaf() {
    ask = 0; const H = innerHeight, b = box.getBoundingClientRect(); if (b.bottom < -50 || b.top > H + 50) { play(film, false); return; }
    let p;
    if (narrow.matches) p = (-b.top / (b.height - box.firstElementChild.offsetHeight) - .06) / .86;       // the screen stands still, the scroll turns the pages
    else { const a = items[0].getBoundingClientRect().top, z = items[items.length - 1].getBoundingClientRect().top; p = (H * .28 - a) / (z - a - H * .2); }
    p = Math.max(0, Math.min(1, p)); items.forEach((li, i) => li.classList.toggle("on", Math.round(p * (items.length - 1)) === i)); mini.style.transform = `translate3d(0,${(-p * (mini.offsetHeight - mini.parentElement.clientHeight)).toFixed(1)}px,0)`;
    const f = film.getBoundingClientRect(), s = phone.getBoundingClientRect(); play(film, f.top < s.bottom && f.bottom > s.top && s.top < H);
  }
  const later = () => { if (!ask) ask = requestAnimationFrame(leaf); };
  addEventListener("scroll", later, { passive: true });
  addEventListener("resize", () => { paint(); later(); });
  film.addEventListener("timeupdate", () => film.parentElement.style.setProperty("--f", film.duration ? film.currentTime / film.duration : 0));
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(layers[front], seen); }, { threshold: .05 }).observe(cov);

  document.fonts.ready.then(() => { fit = ""; paint(); });
  if (reduced) { S.names = example(0); who.placeholder = S.names; paint(); } else { S.names = example(0); who.placeholder = S.names; paint(); wait(() => wipe(S.names, S.names.length), 3600); }
  leaf();

  $$("[data-social]").forEach((a) => { if (SITE[a.dataset.social]) a.href = SITE[a.dataset.social]; });

  /* The request goes the same way as on the portfolio */
  const form = $("#form"), st = $(".form__st"), btn = $("button", form), el = form.elements;
  const mail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, nick = /^(@|(https?:\/\/)?t\.me\/)[a-z0-9_]{3,32}$/i, tel = /^\+?[\d\s()-]{8,}$/;
  const err = (f, m = "") => { $("#" + f.id + "-e").textContent = m; m ? f.setAttribute("aria-invalid", "true") : f.removeAttribute("aria-invalid"); return !m; };
  const okName = () => err(el.name, el.name.value.trim() ? "" : T.name);
  const okContact = () => { const v = el.contact.value.trim(); return err(el.contact, !v ? T.contact : mail.test(v) || nick.test(v) || tel.test(v) ? "" : T.typo); };
  el.name.addEventListener("input", () => err(el.name)); el.contact.addEventListener("input", () => err(el.contact));
  el.contact.addEventListener("blur", () => el.contact.value && okContact());
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); st.textContent = "";
    const a = okName(), b = okContact();
    if (!a || !b) { $("[aria-invalid=true]", form).focus(); return; }
    if (el.website.value) return;                                  // a bot filled the hidden field
    const cover = S.own ? $("#sum span").textContent : "";
    const d = { name: el.name.value.trim(), contact: el.contact.value.trim(), services: T.kind, budget: "", deadline: S.own ? iso(S.date) : "", message: [cover, el.message.value.trim()].filter(Boolean).join("\n"), website: "", page: location.href, lang };
    const label = btn.firstElementChild.textContent; btn.disabled = true; btn.firstElementChild.textContent = T.sending;
    const go = (u, o) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); return fetch(u, { method: "POST", signal: c.signal, ...o }).finally(() => clearTimeout(t)); };
    try {
      let sent = false;
      if (SITE.formEndpoint) try { const r = await go(SITE.formEndpoint, { headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(d) }); sent = r.ok && (await r.json()).ok !== false; } catch (_) {}
      if (!sent) {
        const r = await go(`https://formsubmit.co/ajax/${SITE.email}`, { headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ _subject: T.subject + d.name, _template: "table", _captcha: "false", Name: d.name, Contact: d.contact, Needs: d.services, Message: d.message || "-", Lang: d.lang, Page: d.page }) });
        const o = await r.json().catch(() => ({})); if (!r.ok || String(o.success) === "false") throw 0;
      }
      form.reset(); st.textContent = T.ok.replace("{name}", d.name);
    } catch (_) { st.textContent = T.fail.replace("{mail}", SITE.email); }
    btn.disabled = false; btn.firstElementChild.textContent = label;
  });
})();
