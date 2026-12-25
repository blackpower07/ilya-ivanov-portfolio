// Builds the four pages from one template: node _build/build.mjs
//   _build/page.html        the page, English text in [[ ]]
//   _build/texts.mjs        ru / fr / es for every [[string]]
//   _build/ui-strings.mjs   strings for the scripts
// Writes index.html, ru/index.html, fr/index.html, es/index.html. Never edit those by hand.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PAGE } from "./texts.mjs";
import { UI } from "./ui-strings.mjs";
import { STORY } from "./story-texts.mjs";
import { YOURS } from "./yours-texts.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://ilya-ivanov-portfolio.vercel.app";
const LANGS = [["en", "English"], ["ru", "Русский"], ["fr", "Français"], ["es", "Español"]];
const PLEX = "family=IBM+Plex+Mono:wght@400;500";
const INTER = `https://fonts.googleapis.com/css2?${PLEX}&family=Inter+Tight:wght@400;500;600&display=swap`;
const ONEST = `https://fonts.googleapis.com/css2?family=Onest:wght@400..700&${PLEX}&display=swap`;
const dir = (l) => (l === "en" ? "" : l + "/");
const tpl = readFileSync(join(root, "_build/page.html"), "utf8");
const missing = new Set();

for (const [lang] of LANGS) {
  const up = lang === "en" ? "" : "../";
  const t = (k) => {
    if (lang === "en") return k;
    const v = PAGE[k]?.[lang];
    if (!v) missing.add(`${lang}: ${k}`);
    return v || k;
  };
  const attr = (s) => s.replace(/"/g, "&quot;");
  const vars = {
    lang, LANG: lang.toUpperCase(), root: up, site: SITE,
    fonts: lang === "ru" ? ONEST : INTER,
    l10n: JSON.stringify(UI[lang]).replace(/</g, "\\u003c"),
    langs: LANGS.map(([l, name]) => l === lang
      ? `<li><span class="langs__item is-current" aria-current="true"><span>${name}</span><span class="mono">${l.toUpperCase()}</span></span></li>`
      : `<li><a class="langs__item" href="${up}${dir(l) || "./"}" hreflang="${l}" lang="${l}" aria-label="${name}"><span>${name}</span><span class="mono">${l.toUpperCase()}</span></a></li>`).join(""),
    alternates: [`<link rel="canonical" href="${SITE}/${dir(lang)}">`,
      ...LANGS.map(([l]) => `<link rel="alternate" hreflang="${l}" href="${SITE}/${dir(l)}">`),
      `<link rel="alternate" hreflang="x-default" href="${SITE}/">`].join("\n"),
  };
  const html = tpl
    .replace(/\[\[(.*?)\]\]/g, (_, k) => attr(t(k)))
    .replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "")
    .replace("<!doctype html>", "<!doctype html>\n<!-- Built from _build/page.html. Edit there, then run: node _build/build.mjs -->");
  mkdirSync(join(root, dir(lang)), { recursive: true });
  writeFileSync(join(root, dir(lang), "index.html"), html);
}
// The story (his own) and the offer (a draft): one page per language in story/, ru/story/… and yours/, ru/yours/…
const storyParts = (s, up) => ({
  lands: s.lands.map((l) => `    <article class="land" id="${l.code.toLowerCase()}" data-code="${l.code}" style="--x:${l.x}%">
      <div class="land__v"><video data-poster="${up}media/v/${l.clip}.jpg" data-v="${up}media/v/${l.clip}" muted loop playsinline preload="none" aria-hidden="true"></video></div>
      <div class="land__t"><p>${l.year}</p><h2>${l.name}</h2></div>
      <div class="land__s"><figure><img src="${up}media/story/p-${l.code.toLowerCase()}.jpg" alt="${l.alt}" width="800" height="1200" loading="lazy"><figcaption>${l.date ? `'${l.date.slice(8)} ${l.date.slice(3, 5)} ${l.date.slice(0, 2)}` : ""}</figcaption></figure><p>${l.text}</p></div>
    </article>`).join("\n"),
  rail: s.lands.map((l) => `<a href="#${l.code.toLowerCase()}"><i></i><span>${l.name}</span><abbr title="${l.name}">${l.code}</abbr></a>`).join(""),
});
for (const [page, TEXTS, parts] of [["story", STORY, storyParts], ["yours", YOURS, () => ({})]]) {
  const tpl = readFileSync(join(root, `_build/${page}.html`), "utf8");
  for (const [lang] of LANGS) {
    const s = TEXTS[lang], up = lang === "en" ? "../" : "../../";
    const vars = { ...s, lang, site: SITE, root: up, home: "../", make: "../yours/", txt: JSON.stringify(s.js ?? {}).replace(/</g, "\\u003c"), ...parts(s, up),
      langs: LANGS.map(([l, n]) => l === lang ? `<span aria-current="true">${l.toUpperCase()}</span>` : `<a href="${up}${dir(l)}${page}/" hreflang="${l}" lang="${l}" aria-label="${n}">${l.toUpperCase()}</a>`).join(""),
      alternates: [`<link rel="canonical" href="${SITE}/${dir(lang)}${page}/">`, ...LANGS.map(([l]) => `<link rel="alternate" hreflang="${l}" href="${SITE}/${dir(l)}${page}/">`), `<link rel="alternate" hreflang="x-default" href="${SITE}/${page}/">`].join("\n") };
    const raw = new Set(["txt", "lands", "rail", "langs", "alternates"]);
    const html = tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => {
      if (vars[k] === undefined) missing.add(`${page} ${lang}: ${k}`);
      return raw.has(k) ? vars[k] : String(vars[k] ?? "").replace(/"/g, "&quot;");
    }).replace("<!doctype html>", `<!doctype html>\n<!-- Built from _build/${page}.html. Edit there, then run: node _build/build.mjs -->`);
    mkdirSync(join(root, dir(lang), page), { recursive: true });
    writeFileSync(join(root, dir(lang), page, "index.html"), html);
  }
}
if (missing.size) { console.error("No translation:\n" + [...missing].join("\n")); process.exitCode = 1; }
else console.log("Built: " + LANGS.map(([l]) => l).join(", "));
