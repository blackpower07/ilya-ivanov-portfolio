/* Client gallery on top of a public Yandex Disk folder.
   Link format: gallery/?d=<public id or full link>&t=<title>&k=<line above the title>
   Everything is read live from the Disk public API, so the folder is the only thing to update. */
(function () {
  "use strict";

  var API = "https://cloud-api.yandex.net/v1/disk/public/resources";
  var PAGE = 200;
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  // per-link settings: w=1 watermark over everything, nd=1 no downloads (until the client pays)
  var WM = params.get("w") === "1";
  var ND = params.get("nd") === "1";
  var raw = (params.get("d") || "").trim();

  var state = {
    key: "", root: null, path: "/", items: [], files: [], idx: -1,
    favs: new Set(), favMeta: {}, title: "", rootDirs: []
  };

  /* ---------- helpers ---------- */
  function toKey(v) {
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    return "https://disk.yandex.ru/d/" + v;
  }
  function shortId(link) {
    var m = String(link).match(/^https?:\/\/(?:disk\.yandex\.[a-z]+|yadi\.sk)\/d\/([^/?#]+)\/?$/i);
    return m ? m[1] : link;
  }
  function q(obj) {
    return Object.keys(obj).map(function (k) { return k + "=" + encodeURIComponent(obj[k]); }).join("&");
  }
  function getJSON(url) {
    return fetch(url).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) { var e = new Error(j.description || j.message || r.status); e.status = r.status; e.body = j; throw e; }
        return j;
      });
    });
  }
  function bytes(n) {
    if (!n && n !== 0) return "";
    var u = ["Б", "КБ", "МБ", "ГБ", "ТБ"], i = 0;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return (i >= 2 ? n.toFixed(n < 10 ? 1 : 0) : Math.round(n)).toString().replace(".", ",") + " " + u[i];
  }
  function date(s) {
    try { return new Date(s).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }).replace(" г.", ""); }
    catch (e) { return ""; }
  }
  function plural(n, a, b, c) {
    var m10 = n % 10, m100 = n % 100;
    return n + " " + (m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c);
  }
  function previewAt(url, size) {
    // the size parameter of Disk preview links is not part of the signature
    return url ? url.replace(/([?&])size=[^&]*/, "$1size=" + size) : "";
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var toastT;
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("is-on"); }, 2200);
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    var ta = el("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } finally { ta.remove(); }
    return Promise.resolve();
  }

  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  var FOLDER = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:34px;height:34px"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';

  /* ---------- downloads (links are signed and short-lived, so ask for them on click) ---------- */
  function downloadHref(path) {
    var o = { public_key: state.key };
    if (path && path !== "/") o.path = path;
    return getJSON(API + "/download?" + q(o)).then(function (j) { return j.href; });
  }
  function go(href) {
    var a = el("a"); a.href = href; a.rel = "noreferrer"; a.style.display = "none";
    document.body.appendChild(a); a.click(); a.remove();
  }
  function bindDownload(node, pathFn, label) {
    node.addEventListener("click", function (e) {
      e.preventDefault();
      node.classList.add("is-busy");
      downloadHref(pathFn()).then(function (h) {
        go(h); toast(label || "Скачивание началось");
      }).catch(function (err) {
        toast("Не получилось — откройте на Диске");
        console.warn(err);
      }).finally(function () { setTimeout(function () { node.classList.remove("is-busy"); }, 800); });
    });
  }

  /* ---------- favourites ---------- */
  function favKey() { return "gal-fav:" + state.key; }
  function loadFavs() {
    try {
      var j = JSON.parse(localStorage.getItem(favKey()) || "{}");
      state.favMeta = j; state.favs = new Set(Object.keys(j));
    } catch (e) { /* private mode */ }
  }
  function saveFavs() {
    try { localStorage.setItem(favKey(), JSON.stringify(state.favMeta)); } catch (e) {}
    renderFavBtn();
  }
  function toggleFav(item) {
    if (state.favs.has(item.path)) { state.favs.delete(item.path); delete state.favMeta[item.path]; }
    else { state.favs.add(item.path); state.favMeta[item.path] = { name: item.name, preview: item.preview || "" }; }
    saveFavs();
    var on = state.favs.has(item.path);
    document.querySelectorAll('.tile__fav[data-path="' + CSS.escape(item.path) + '"]').forEach(function (b) { b.setAttribute("aria-pressed", on); });
    $("favBtn").classList.remove("is-bump"); void $("favBtn").offsetWidth; $("favBtn").classList.add("is-bump");
    return on;
  }
  function renderFavBtn() {
    var n = state.favs.size;
    $("favBtn").hidden = n === 0;
    $("favCount").textContent = n;
  }
  function favText() {
    var names = Array.from(state.favs).map(function (p) { return p.replace(/^\//, ""); }).sort();
    return "Избранное — " + state.title + " (" + names.length + ")\n\n" + names.join("\n") + "\n\n" + location.href;
  }
  function openDrawer() {
    var list = $("favList"); list.innerHTML = "";
    Array.from(state.favs).sort().forEach(function (p) {
      var m = state.favMeta[p] || {};
      var li = el("li");
      li.innerHTML = (m.preview ? '<img alt="" src="' + esc(previewAt(m.preview, "S")) + '">' : '<span class="sk" style="width:64px;height:48px"></span>') +
        '<span class="mono">' + esc(p.replace(/^\//, "")) + '</span>' +
        '<button type="button" aria-label="Убрать"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
      li.querySelector("button").onclick = function () {
        toggleFav({ path: p, name: m.name }); li.remove();
        if (!state.favs.size) closeDrawer();
      };
      list.appendChild(li);
    });
    $("favMail").href = "mailto:vonavilya@gmail.com?subject=" + encodeURIComponent("Избранное: " + state.title) + "&body=" + encodeURIComponent(favText());
    $("drawer").hidden = false; document.body.classList.add("is-locked");
  }
  function closeDrawer() { $("drawer").hidden = true; document.body.classList.remove("is-locked"); }

  /* ---------- loading the folder ---------- */
  function fetchAll(path) {
    var items = [], meta = null;
    function page(offset) {
      var o = { public_key: state.key, limit: PAGE, offset: offset, sort: "name", preview_size: "M" };
      if (path !== "/") o.path = path;
      return getJSON(API + "?" + q(o)).then(function (j) {
        meta = meta || j;
        var emb = j._embedded || { items: [], total: 0 };
        items = items.concat(emb.items);
        if (items.length < emb.total && emb.items.length) return page(offset + PAGE);
        return { meta: meta, items: items };
      });
    }
    return page(0);
  }

  function showError(text) {
    $("gallery").hidden = true; $("error").hidden = false;
    if (text) $("errText").textContent = text;
  }

  function open(path) {
    state.path = path;
    $("grid").innerHTML = "";
    $("more").hidden = false;
    $("grid").innerHTML = '<div class="sk-rows">' + [2.2, 1.4, 1.8].map(function (f) {
      return '<div class="sk-row">' + [f, 1.5, 0.67, 1.5].map(function (r) { return '<span class="sk" style="flex:' + r + '"></span>'; }).join("") + "</div>";
    }).join("") + "</div>";
    return fetchAll(path).then(function (res) {
      if (!state.root) initRoot(res);
      state.items = res.items;
      state.files = res.items.filter(function (it) { return it.type === "file"; });
      renderTabs();
      renderMeta(res);
      renderCover();
      renderGrid();
      $("more").hidden = true;
    }).catch(function (err) {
      console.warn(err);
      if (err.status === 404) showError("Папка не найдена: возможно, доступ по ссылке закрыли. Напишите мне — пришлю новую.");
      else if (err.status === 429) showError("Яндекс Диск просит подождать минуту. Обновите страницу чуть позже.");
      else showError();
    });
  }

  function initRoot(res) {
    state.root = res.meta;
    state.rootDirs = res.items.filter(function (it) { return it.type === "dir"; });
    state.title = params.get("t") || res.meta.name || "Галерея";
    document.title = state.title + " — Илья Иванов";
    $("gTitle").textContent = state.title;
    $("gTitle").classList.add("is-in");
    $("gKicker").textContent = params.get("k") || "Галерея · " + date(res.meta.created);
    if ($("diskBtn")) $("diskBtn").href = res.meta.public_url || state.key;
    $("gallery").hidden = false;
    if ($("zipTop")) $("zipTop").hidden = false;
  }

  function renderTabs() {
    var tabs = $("tabs");
    if (!state.rootDirs.length) { tabs.hidden = true; return; }
    tabs.hidden = false; tabs.innerHTML = "";
    var list = [{ path: "/", name: "Все" }].concat(state.rootDirs);
    var cur = "/" + (state.path.split("/")[1] || "");
    list.forEach(function (d) {
      var b = el("button"); b.type = "button";
      b.textContent = d.name;
      b.setAttribute("aria-current", d.path === cur || (d.path === "/" && state.path === "/"));
      b.onclick = function () { if (state.path !== d.path) { history.replaceState(null, "", hashFor(d.path)); open(d.path); } };
      tabs.appendChild(b);
    });
  }
  function hashFor(path) { return path === "/" ? location.pathname + location.search : "#" + encodeURIComponent(path); }

  function renderMeta(res) {
    var photos = state.files.filter(function (f) { return f.media_type === "image"; }).length;
    var videos = state.files.filter(function (f) { return f.media_type === "video"; }).length;
    var others = state.files.length - photos - videos;
    var size = state.files.reduce(function (s, f) { return s + (f.size || 0); }, 0);
    var hasDirs = state.items.some(function (it) { return it.type === "dir"; });
    var rows = [];
    if (state.path !== "/") rows.push(["Папка", res.meta.name]);
    if (photos) rows.push(["Фото", photos]);
    if (videos) rows.push(["Видео", videos]);
    if (others) rows.push(["Файлы", others]);
    if (size) rows.push(["Объём", (hasDirs ? "от " : "") + bytes(size)]);
    rows.push(["Обновлено", date(res.meta.modified)]);
    $("gMeta").innerHTML = rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("");
    if (ND) return;
    $("zipBtn").querySelector("span").textContent = state.path === "/" ? "Скачать всё" : "Скачать папку";
    $("zipSize").textContent = size && !hasDirs ? "ZIP · " + bytes(size) : "ZIP";
  }

  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -6% 0px" }) : null;

  /* Justified rows: every frame keeps its own proportions, each row fills the width exactly,
     and every few rows one landscape frame gets a row of its own. Proportions come from
     the 50px previews (about 1 KB each), so nothing waits for the real thumbnails. */
  state.ratio = {};
  state.tiles = [];

  function probe(items) {
    items.forEach(function (it) {
      if (!it.preview || state.ratio[it.path]) return;
      var im = new Image();
      im.onload = function () {
        if (im.naturalWidth && im.naturalHeight) { state.ratio[it.path] = im.naturalWidth / im.naturalHeight; scheduleLayout(); }
      };
      im.src = previewAt(it.preview, "XXXS");
    });
  }

  function makeTile(it) {
    var t = el("div", "tile");
    t._item = it;
    if (it.type === "dir") {
      t.classList.add("tile--dir");
      t.innerHTML = '<button class="tile__open tile__ph" type="button">' + FOLDER + '<span class="mono">' + esc(it.name) + '</span></button>';
      t.querySelector("button").onclick = function () { history.replaceState(null, "", hashFor(it.path)); open(it.path); window.scrollTo({ top: 0, behavior: "smooth" }); };
      return t;
    }
    var fi = state.files.indexOf(it);
    var ext = (it.name.split(".").pop() || "").toUpperCase();
    var media = it.preview
      ? '<img alt="' + esc(it.name) + '" loading="lazy" decoding="async" src="' + esc(previewAt(it.preview, "800x")) + '">'
      : '<span class="tile__ph mono">' + esc(ext) + '</span>';
    var badge = it.media_type === "video" ? '<span class="tile__badge mono">' + PLAY + 'Видео</span>' : "";
    t.innerHTML = '<button class="tile__open" type="button" aria-label="Открыть ' + esc(it.name) + '">' + media + badge +
      '<span class="tile__name mono">' + esc(it.name) + '</span></button>' +
      '<button class="tile__fav" type="button" data-path="' + esc(it.path) + '" aria-pressed="' + state.favs.has(it.path) + '" aria-label="В избранное">' + HEART + '</button>';
    if (it.preview) t.querySelector(".tile__open").style.backgroundImage = 'url("' + previewAt(it.preview, "XXXS") + '")';
    var img = t.querySelector("img");
    if (img) {
      var done = function () { img.classList.add("is-loaded"); };
      if (img.complete && img.naturalWidth) done(); else img.addEventListener("load", done);
      img.addEventListener("error", function () { img.replaceWith(el("span", "tile__ph mono", esc(ext))); });
    }
    t.querySelector(".tile__open").onclick = function () { openViewer(fi); };
    t.querySelector(".tile__fav").onclick = function () { toggleFav(it); };
    return t;
  }

  function renderGrid() {
    var grid = $("grid"); grid.innerHTML = "";
    state.tiles = [];
    if (!state.items.length) { grid.innerHTML = '<p class="g__more mono">Здесь пока пусто</p>'; return; }
    state.items.forEach(function (it) {
      if (it.type === "dir" && state.path === "/") return; // root folders live in the tabs
      state.tiles.push(makeTile(it));
    });
    probe(state.files);
    layout();
    state.tiles.forEach(function (t) { if (io) io.observe(t); else t.classList.add("is-in"); });
  }

  var layoutT, lastW = 0;
  function scheduleLayout() { clearTimeout(layoutT); layoutT = setTimeout(layout, 60); }

  function layout() {
    var grid = $("grid"), tiles = state.tiles;
    if (!tiles.length) return;
    var W = grid.clientWidth; lastW = W;
    var gap = W < 720 ? 6 : 12;
    var baseTarget = W < 520 ? 150 : W < 900 ? 220 : W < 1300 ? 290 : 340;
    var maxFeature = Math.min(window.innerHeight * 0.82, W * 0.62);
    var ratioOf = function (t) { return t._item.type === "dir" ? 1.5 : state.ratio[t._item.path] || 1.5; };
    var rows = [], i = 0, n = 0;

    while (i < tiles.length) {
      var r0 = ratioOf(tiles[i]);
      // a frame of its own every fifth row, if that frame is landscape
      if (n % 5 === 3 && r0 >= 1.3 && i < tiles.length - 1) {
        var fh = Math.min(W / r0, maxFeature);
        rows.push({ items: [tiles[i]], h: fh, feature: true });
        i++; n++; continue;
      }
      // a little rhythm: rows alternate between taller and lower
      var target = baseTarget * [1, 0.74, 1.12, 0.86][n % 4];
      var row = [], sum = 0;
      while (i < tiles.length) {
        var r = ratioOf(tiles[i]);
        var next = (sum + r) * target + gap * row.length;
        if (row.length && next > W) {
          // keep the last frame only if it gets the row closer to the target height
          var hWith = (W - gap * row.length) / (sum + r), hWithout = (W - gap * (row.length - 1)) / sum;
          if (Math.abs(hWith - target) < Math.abs(hWithout - target)) { row.push(tiles[i]); sum += r; i++; }
          break;
        }
        row.push(tiles[i]); sum += r; i++;
      }
      var h = (W - gap * (row.length - 1)) / sum;
      var last = i >= tiles.length;
      if (last && h > target * 1.25) h = target * 1.1; // don't blow up a short last row
      rows.push({ items: row, h: h });
      n++;
    }

    var frag = document.createDocumentFragment();
    rows.forEach(function (rw) {
      var d = el("div", "grow" + (rw.feature ? " grow--feature" : ""));
      d.style.gap = gap + "px"; d.style.marginBottom = (rw.feature ? gap * 3 : gap) + "px";
      if (rw.feature) d.style.marginTop = gap * 2 + "px";
      rw.items.forEach(function (t) {
        var w = ratioOf(t) * rw.h;
        t.style.width = w + "px"; t.style.height = rw.h + "px";
        if (rw.feature) { var fi = t.querySelector("img"); if (fi && t._item.preview && !fi.dataset.big) { fi.dataset.big = 1; fi.src = previewAt(t._item.preview, "XXXL"); } }
        d.appendChild(t);
      });
      frag.appendChild(d);
    });
    grid.innerHTML = "";
    grid.appendChild(frag);
  }
  window.addEventListener("resize", function () {
    if (Math.abs($("grid").clientWidth - lastW) > 2) scheduleLayout();
  });

  /* cover: the first photo (or the first video frame) big under the title */
  function renderCover() {
    var c = $("cover");
    var want = params.get("c");
    var pick = (want && state.files.filter(function (f) { return f.preview && f.name === want; })[0]) ||
               state.files.filter(function (f) { return f.preview && f.media_type === "image"; })[0] ||
               state.files.filter(function (f) { return f.preview; })[0];
    if (!pick || state.path !== "/") { c.hidden = true; return; }
    c.hidden = false;
    var img = c.querySelector("img");
    c.querySelector("button").style.backgroundImage = 'url("' + previewAt(pick.preview, "XXXS") + '")';
    img.classList.remove("is-loaded");
    img.onload = function () { img.classList.add("is-loaded"); };
    img.src = previewAt(pick.preview, "XXXL");
    img.alt = pick.name;
    c.querySelector("button").onclick = function () { openViewer(state.files.indexOf(pick)); };
  }

  /* ---------- viewer ---------- */
  var lastFocus = null;
  function openViewer(i) {
    lastFocus = document.activeElement;
    $("lb").hidden = false; document.body.classList.add("is-locked");
    show(i);
    $("lbClose").focus();
  }
  function closeViewer() {
    var v = $("lbStage").querySelector("video"); if (v) { v.pause(); v.removeAttribute("src"); v.load(); }
    $("lb").hidden = true; document.body.classList.remove("is-locked");
    if (lastFocus) lastFocus.focus();
  }
  function show(i) {
    var n = state.files.length;
    state.idx = (i + n) % n;
    var it = state.files[state.idx];
    var stage = $("lbStage");
    var old = stage.querySelector("video"); if (old) { old.pause(); old.removeAttribute("src"); old.load(); }
    stage.innerHTML = '<span class="lb__spin"></span>';
    $("lbName").textContent = it.name;
    $("lbCount").textContent = (state.idx + 1) + " / " + n;
    if (!ND) $("lbSize").textContent = bytes(it.size);
    $("lbFav").setAttribute("aria-pressed", state.favs.has(it.path));
    $("lbFav").querySelector("span").textContent = state.favs.has(it.path) ? "В избранном" : "В избранное";
    $("lbPrev").hidden = $("lbNext").hidden = n < 2;

    if (!ND) { $("lbYa").hidden = it.media_type !== "video"; $("lbYa").href = yaUrl(it.path); }

    if (it.media_type === "video") {
      showVideo(stage, it);
    } else if (it.preview) {
      var img = new Image();
      img.alt = it.name; img.decoding = "async";
      img.onload = function () { if (state.files[state.idx] === it) { stage.innerHTML = ""; stage.appendChild(wmWrap(img)); } };
      img.onerror = function () { stage.innerHTML = '<div class="lb__note"><p>Превью нет. Файл можно скачать.</p></div>'; };
      img.src = previewAt(it.preview, "XXXL");
    } else {
      stage.innerHTML = '<div class="lb__note"><p class="mono">' + esc(it.name) + '</p><p>Для этого файла нет превью. Его можно скачать.</p></div>';
    }
    // warm up the neighbours
    [1, -1].forEach(function (d) {
      var nb = state.files[(state.idx + d + n) % n];
      if (nb && nb.preview && nb.media_type === "image") { var p = new Image(); p.src = previewAt(nb.preview, "XXXL"); }
    });
  }

  /* ---------- video ----------
     Camera originals (4K HEVC 10-bit, PCM sound, 100+ Mbit/s) don't play in browsers.
     Try the file in the page; if nothing shows up, offer Yandex Disk's own player, which transcodes. */
  function yaUrl(path) {
    var id = shortId(state.key);
    if (/^https?:/.test(id) && state.root && state.root.public_url) id = shortId(state.root.public_url);
    var tail = path.split("/").map(encodeURIComponent).join("/");
    return /^https?:/.test(id) ? id : "https://disk.yandex.ru/d/" + id + tail;
  }
  function showVideo(stage, it) {
    var poster = it.preview ? previewAt(it.preview, "XXXL") : "";
    stage.innerHTML = '<div class="vid">' + (poster ? '<img alt="" src="' + esc(poster) + '">' : "") +
      '<button class="vid__play" type="button" aria-label="Смотреть">' + PLAY + '</button></div>';
    var box = stage.querySelector(".vid");
    box.querySelector(".vid__play").onclick = function () {
      box.classList.add("is-trying");
      box.insertAdjacentHTML("beforeend", '<span class="lb__spin"></span>');
      downloadHref(it.path).then(function (h) {
        if (state.files[state.idx] !== it) return;
        var v = el("video"); v.controls = true; v.playsInline = true; v.autoplay = true; v.preload = "auto";
        if (poster) v.poster = poster;
        var ok = false;
        var fail = function () {
          if (ok || state.files[state.idx] !== it) return;
          ok = true; v.pause(); v.removeAttribute("src"); v.load(); v.remove();
          videoFallback(box, it);
        };
        var timer = setTimeout(function () { if (v.readyState < 2 || !v.videoWidth) fail(); }, 9000);
        v.addEventListener("error", fail, { once: true });
        v.addEventListener("loadedmetadata", function () { if (!v.videoWidth) fail(); });
        v.addEventListener("playing", function () {
          if (!v.videoWidth) return fail();
          ok = true; clearTimeout(timer);
          stage.innerHTML = ""; stage.appendChild(wmWrap(v, true));
          v.style.cssText = "";
          watchStalls(stage, v, it);
        }, { once: true });
        v.src = h;
        v.style.position = "absolute"; v.style.opacity = "0"; v.style.pointerEvents = "none";
        box.appendChild(v);
      }).catch(function () { videoFallback(box, it); });
    };
  }
  // a 4K original often plays but keeps stopping to load: then point to the smooth player
  function watchStalls(stage, v, it) {
    var t = null, shown = false;
    v.addEventListener("waiting", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        if (ND || shown || !stage.contains(v)) return; shown = true;
        var bar = el("div", "vid__stall");
        bar.innerHTML = '<span>Тяжёлый файл, подгружается медленно.</span><a class="pill pill--light" target="_blank" rel="noreferrer" href="' + esc(yaUrl(it.path)) + '">Плавнее в плеере Яндекса ↗</a>';
        stage.appendChild(bar);
      }, 2500);
    });
    v.addEventListener("playing", function () { clearTimeout(t); });
  }
  function videoFallback(box, it) {
    box.classList.remove("is-trying"); box.classList.add("is-off");
    var s = box.querySelector(".lb__spin"); if (s) s.remove();
    var p = box.querySelector(".vid__play"); if (p) p.remove();
    var note = el("div", "vid__note");
    if (ND) {
      note.innerHTML = '<p>Это видео откроется после оплаты.<br>Напишите мне — пришлю полную версию.</p>' +
        '<div class="g__actions"><a class="pill pill--light" href="mailto:vonavilya@gmail.com?subject=' + encodeURIComponent(state.title) + '">Написать</a></div>';
      box.appendChild(note); return;
    }
    note.innerHTML = '<p>Это исходник с камеры — браузер его не покажет.<br>Посмотрите в плеере Яндекс Диска или скачайте файл.</p>' +
      '<div class="g__actions"><a class="pill pill--light" target="_blank" rel="noreferrer" href="' + esc(yaUrl(it.path)) + '">Смотреть на Яндекс Диске ↗</a>' +
      '<button class="pill pill--dark" type="button">Скачать · ' + bytes(it.size) + '</button></div>';
    note.querySelector("button").onclick = function () { $("lbDl").click(); };
    box.appendChild(note);
  }

  function wmWrap(node, video) {
    var b = el("span", "wmbox" + (video ? " wmbox--video" : ""));
    b.appendChild(node);
    if (ND) { node.addEventListener("contextmenu", function (e) { e.preventDefault(); }); node.draggable = false; if (video) node.setAttribute("controlsList", "nodownload"); }
    return b;
  }
  function applyModes() {
    document.body.classList.toggle("is-wm", WM);
    document.body.classList.toggle("is-nd", ND);
    if (!ND) return;
    ["zipTop", "zipBtn", "diskBtn", "lbDl", "lbYa"].forEach(function (id) { $(id).remove(); });
    $("gLocked").hidden = false;
    $("lockMail").href = "mailto:vonavilya@gmail.com?subject=" + encodeURIComponent("Оплата: " + (params.get("t") || "галерея"));
    document.addEventListener("contextmenu", function (e) { if (e.target.closest && e.target.closest(".tile, .cover, .lb__stage")) e.preventDefault(); });
    document.addEventListener("dragstart", function (e) { if (e.target.tagName === "IMG") e.preventDefault(); });
  }

  /* ---------- maker (no ?d=) ---------- */
  function maker() {
    $("maker").hidden = false;
    if ($("zipTop")) $("zipTop").hidden = true;
    var base = location.origin + location.pathname;
    $("makerForm").addEventListener("submit", function (e) { e.preventDefault(); build(); });
    ["mLink", "mTitle", "mKicker", "mCover"].forEach(function (id) { $(id).addEventListener("input", debounce(build, 450)); });
    ["mWm", "mNd"].forEach(function (id) { $(id).addEventListener("change", build); });
    $("mCopy").onclick = function () { copy($("mUrl").href).then(function () { toast("Ссылка скопирована"); }); };

    function build() {
      var link = $("mLink").value.trim();
      $("mErr").hidden = true;
      if (!link) { $("mOut").hidden = true; return; }
      if (!/yadi\.sk|disk\.yandex\./i.test(link)) { err("Это не похоже на ссылку Яндекс Диска"); return; }
      getJSON(API + "?" + q({ public_key: link, limit: 1, fields: "name,type" })).then(function (j) {
        if (j.type !== "dir") { err("Это ссылка на файл, а нужна ссылка на папку"); return; }
        var o = { d: shortId(link) };
        if ($("mTitle").value.trim()) o.t = $("mTitle").value.trim();
        if ($("mKicker").value.trim()) o.k = $("mKicker").value.trim();
        if ($("mCover").value.trim()) o.c = $("mCover").value.trim();
        if ($("mWm").checked) o.w = 1;
        if ($("mNd").checked) o.nd = 1;
        var url = base + "?" + q(o);
        $("mUrl").href = url; $("mUrl").textContent = url; $("mOpen").href = url;
        if (!$("mTitle").value.trim()) $("mTitle").placeholder = j.name;
        $("mOut").hidden = false;
      }).catch(function () { err("Папка не открывается. Проверьте, что доступ по ссылке включён"); });
    }
    function err(t) { $("mOut").hidden = true; $("mErr").textContent = t; $("mErr").hidden = false; }
  }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }

  /* ---------- wiring ---------- */
  $("lbClose").onclick = closeViewer;
  $("lbPrev").onclick = function () { show(state.idx - 1); };
  $("lbNext").onclick = function () { show(state.idx + 1); };
  $("lbFav").onclick = function () {
    var on = toggleFav(state.files[state.idx]);
    $("lbFav").setAttribute("aria-pressed", on);
    $("lbFav").querySelector("span").textContent = on ? "В избранном" : "В избранное";
  };
  applyModes();
  if (!ND) {
    bindDownload($("lbDl"), function () { return state.files[state.idx].path; });
    bindDownload($("zipBtn"), function () { return state.path; }, "Архив собирается — скачивание начнётся само");
    bindDownload($("zipTop"), function () { return "/"; }, "Архив собирается — скачивание начнётся само");
  }
  $("favBtn").onclick = openDrawer;
  $("drawerClose").onclick = closeDrawer;
  $("drawer").addEventListener("click", function (e) { if (e.target === $("drawer")) closeDrawer(); });
  $("favCopy").onclick = function () { copy(favText()).then(function () { toast("Список скопирован"); }); };

  document.addEventListener("keydown", function (e) {
    if (!$("lb").hidden) {
      if (e.key === "Escape") closeViewer();
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        var vid = $("lbStage").querySelector("video");
        // on a video the arrows rewind/forward 5 s (Shift+arrow still moves to the next file)
        if (vid && !e.shiftKey && vid.readyState > 0) {
          e.preventDefault();
          vid.currentTime = Math.max(0, Math.min(vid.duration || 0, vid.currentTime + (e.key === "ArrowLeft" ? -5 : 5)));
        } else show(state.idx + (e.key === "ArrowLeft" ? -1 : 1));
      }
      else if (e.key === " " && $("lbStage").querySelector("video")) { e.preventDefault(); var vv = $("lbStage").querySelector("video"); if (vv.paused) vv.play(); else vv.pause(); }
      else if (e.key.toLowerCase() === "f" || e.key === "ф") $("lbFav").click();
    } else if (!$("drawer").hidden && e.key === "Escape") closeDrawer();
  });
  var sx = null, sy = 0;
  $("lbStage").addEventListener("touchstart", function (e) {
    // dragging a video's timeline is not a swipe to the next file
    if (e.target.closest && e.target.closest("video, .vid")) { sx = null; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, { passive: true });
  $("lbStage").addEventListener("touchend", function (e) {
    if (sx == null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(state.idx + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) closeViewer();
  });

  if (!raw) { maker(); return; }
  state.key = toKey(raw);
  loadFavs(); renderFavBtn();
  var start = location.hash ? decodeURIComponent(location.hash.slice(1)) : "/";
  if (start !== "/") {
    // load the root first for the title and tabs, then the subfolder
    fetchAll("/").then(function (res) { initRoot(res); return open(start); }).catch(function () { open("/"); });
  } else open("/");
})();
