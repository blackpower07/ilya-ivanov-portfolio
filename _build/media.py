#!/usr/bin/env python3
"""Какие файлы из media/ нужны страницам, каких не хватает и что лежит без дела.
   python3 _build/media.py           сводка
   python3 _build/media.py --used    список нужных (в git добавлять только их: … --used | tr '\\n' '\\0' | xargs -0 git add)
   python3 _build/media.py --unused  список лишних (ничего не удаляет)"""
import glob, json, os, re, subprocess, sys
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGES = [p + "index.html" for d in ("", "ru/", "fr/", "es/") for p in (d, d + "story/", d + "yours/")] + ["gallery/index.html"]
CODE = [f for f in glob.glob("*.js") + glob.glob("*.css") + glob.glob("story/*.js") + glob.glob("story/*.css") + glob.glob("yours/*.js") + glob.glob("yours/*.css") + glob.glob("gallery/*.js") + glob.glob("gallery/*.css") if not os.path.basename(f).startswith("._")]
used = set()
for f in PAGES + CODE:
    if os.path.exists(f):
        s = open(f, encoding="utf8").read()
        used |= set(re.findall(r"media/[A-Za-z0-9_\-/.]+\.(?:mp4|jpg|png|svg|webp|mp3|m4a)", s))
        used |= {"media/" + m for m in re.findall(r'data-peek="([^"]+)"', s)}
        # clips named without an ending: the page picks the size itself (story.js, yours.js)
        used |= {f"media/v/{m}{e}" for m in re.findall(r'data-v="[./]*media/v/([\w-]+)"', s) + re.findall(r'clip: "([\w-]+)", x:', s) for e in (".mp4", "-md.mp4", "-xl.mp4", ".jpg") if e != "-xl.mp4" or os.path.exists(f"media/v/{m}{e}")}
        used |= {f"media/v/{m}-sm{e}" for m in re.findall(r'(?:clip|film): "([\w-]+)"', s) for e in (".mp4", ".jpg")}
        used |= {{"P": "media/s/t/", "V": "media/v/"}[k] + m for k, m in re.findall(r'\b([PV]) \+ "([\w-]+\.jpg)"', s)}
JS = '''const fs=require("fs");global.window={ROOT:""};global.document={documentElement:{lang:"en"}};(0,eval)(fs.readFileSync("projects.js","utf8"));
const o=new Set(),seen=new Set(),walk=(x)=>{if(typeof x==="string"){if(x.startsWith("media/"))o.add(x)}else if(x&&typeof x==="object"&&!seen.has(x)){seen.add(x);Object.values(x).forEach(walk)}};
walk(window.PROJECTS);walk(window.CUT);walk(window.STRIP);console.log(JSON.stringify([...o]))'''
used |= set(json.loads(subprocess.run(["node", "-e", JS], capture_output=True, text=True, check=True).stdout))
have = {f for f in glob.glob("media/**/*", recursive=True) if os.path.isfile(f) and not os.path.basename(f).startswith("._")}
mb = lambda L: round(sum(os.path.getsize(f) for f in L) / 1048576, 1)
if "--used" in sys.argv: print("\n".join(sorted(used & have)))
elif "--unused" in sys.argv: print("\n".join(sorted(have - used)))
else:
    print(f"нужно {len(used)} файлов, {mb(used & have)} МБ; лежит без дела {len(have - used)}, {mb(have - used)} МБ")
    print("не хватает:", ", ".join(sorted(used - have)) or "ничего")
