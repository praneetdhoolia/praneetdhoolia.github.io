"""Stamp the shared page shell (head, bar, post lists, date line, next link) into every page.

The site has no build step: pages are committed exactly as served. This tool only keeps the repeated
parts identical. The list of posts lives in one place, .github/scripts/nav.json.

    python .github/scripts/shell.py            # rewrite the marked regions in every page
    python .github/scripts/shell.py --check    # exit 1 if any page is out of date (used by CI)
    python .github/scripts/shell.py --new FILE # print an empty page for a post listed in nav.json

A marked region runs from <!-- shell:NAME --> to <!-- /shell:NAME -->. Everything else is written by hand.
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SITE = "https://praneetdhoolia.github.io"
NAV = json.loads((Path(__file__).with_name("nav.json")).read_text(encoding="utf-8"))["groups"]
E = html.escape
MODE = ('<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.5 8.5 0 0 1 9.4 4a8.5 8.5 0 1 0 10.6 10.6z"/></svg>'
        '<svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>')


HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.4 12 3.9l9 7.5M5.8 9.4V20h12.4V9.4"/></svg>'


def text(s):
    return E(s.replace("'", "’"), quote=False)


def share(title, summary, path, pic):
    """What a message or a post on a network shows when somebody shares the page."""
    return [f'<meta property="og:{k}" content="{E(v)}">' for k, v in (
        ("type", "website" if path.endswith("/") else "article"), ("site_name", "Praneet Dhoolia"), ("title", title.replace("'", "’")), ("description", summary),
        ("url", SITE + path), ("image", f"{SITE}/media/share/{pic}.jpg"), ("image:width", "1200"), ("image:height", "630"))] + ['<meta name="twitter:card" content="summary_large_image">']


def head(title, summary, path, pic=None):
    return "\n".join([
        '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">',
        f"<title>{text(title)}</title>", f'<meta name="description" content="{E(summary)}">',
        *([f'<link rel="canonical" href="{SITE}{path}">', *share(title.removesuffix(" - Praneet Dhoolia"), summary, path, pic)] if pic else ['<meta name="robots" content="noindex">']), '<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">',
        '<link rel="stylesheet" href="/assets/style.css">',
        "<script>(function(n){var t;try{t=localStorage.theme}catch(e){}document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');if(matchMedia('(prefers-reduced-transparency:reduce)').matches||n.deviceMemory<=4||n.hardwareConcurrency<=4||!CSS.supports('(backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))'))document.documentElement.classList.add('plain');if(!/Mac|iP/.test(n.platform)){var l=document.createElement('link');l.rel='preload';l.as='font';l.type='font/woff2';l.crossOrigin='';l.href='/assets/fonts/inter.woff2';document.head.appendChild(l)}})(navigator)</script>",
        '<script src="/assets/page.js" defer></script>'])


def bars(path):
    here = lambda u: ' aria-current="page"' if u == path else ""
    return ('<a class="skip" href="#main">Skip to content</a>\n'
            + "<header>" + ('' if path == "/" else '<a class="g" id="home" href="/" aria-label="Home">' + HOME + '</a>') +  # the home page has nowhere to go back to
            f'<nav><button type="button" class="g" id="mode" aria-label="Dark mode">{MODE}</button><a class="g" href="/about/"{here("/about/")}>About</a></nav></header>')


def pair(pic):
    """A city picture as two: daylight for light mode, dimmed for dark mode. Only the one on show is loaded."""
    src = re.search(r'<img src="([^"]+)"', pic)[1]
    day = lambda s: re.sub(r"(/media/[a-z]+/)(?!day/)", r"\1day/", s)
    if day(src) == src or not (ROOT / day(src).lstrip("/")).exists():
        return pic
    if "loading=" not in pic:
        pic = pic.replace("<img ", '<img loading="lazy" ')
    return day(pic).replace("<picture", '<picture class="lt"', 1) + pic.replace("<picture", '<picture class="dk"', 1)


def tile(p, sizes, first=False):
    i = f'/media/home/{p["img"]}'
    return pair(f'<picture><source type="image/avif" srcset="{i}.560.avif 560w, {i}.760.avif 760w, {i}.960.avif 960w" sizes="{sizes}">'
            f'<img src="{i}.560.webp" width="560" height="560" alt="" {'fetchpriority="high"' if first else 'loading="lazy"'} decoding="async"></picture>')


def series(g):
    """A series page: pictures with summaries where the posts have them, else a plain list."""
    pics = all("img" in p for p in g["posts"])
    item = lambda i, p: f'<li><a href="/{p["file"]}">{tile(p, "(max-width: 734px) 100vw, 448px", i == 0) if pics else ""}{text(p["title"])}<small>{text(p["summary"])}</small></a></li>'
    return "\n".join([f'<ul class="series{" pics" if pics else ""}">', *(item(i, p) for i, p in enumerate(g["posts"])), "</ul>"])


def onward(p):
    """The link to the next post, with the picture that post opens with."""
    if not p:
        return '<a class="next" href="/">All writing</a>'
    o, pic = p.get("open"), ""
    if o:
        t = f'/media/home/{p["img"]}.960.avif'  # on a phone the tile: the wide picture's labels would be too small to read
        pic = pair(f'<picture><source media="(max-width: 734px)" type="image/avif" srcset="{t}"><source type="image/avif" srcset="{o}.1200.avif 1200w, {o}.1840.avif 1840w, {o}.2400.avif 2400w" sizes="920px">'
               f'<img src="{o}.1200.webp" width="1200" height="450" alt="" loading="lazy" decoding="async"></picture>')
    return f'<a class="next{" pic" if o else ""}" href="/{p["file"]}">{pic}<span>Next: {text(p["title"])}</span></a>'


def lists():
    """The home page: one entry for each series and for each single post, newest first."""
    out = ['<ul class="pics" id="writing">']
    works = [w for g in NAV for w in ([{**g, "file": g["url"].lstrip("/"), "title": g["name"]}] if g.get("url") else g["posts"])]
    for i, w in enumerate(works):
        drawn = ' class="drawn"' if w.get("drawn") else ""
        pic = tile({"img": w["home"]}, "(max-width: 734px) 100vw, 528px", i == 0).replace("<picture>", f"<picture{drawn}>")
        out.append(f'<li><a href="/{w["file"]}">{pic}{text(w["title"])}<small>{text(w["summary"])}</small></a></li>')
    return "\n".join([*out, "</ul>"])


def regions(path):
    """What each marked region of the page at `path` should hold."""
    if path == "/":
        return {"head": head("Praneet Dhoolia", "Praneet Dhoolia, AI engineer in Brisbane: work, and writing on city digital twins and AI agents.", "/", "home"), "bars": bars("/"), "list": lists()}
    if path == "/about/":
        return {"head": head("About - Praneet Dhoolia", "Praneet Dhoolia, AI engineer in Brisbane: work, education and projects.", path, "home"), "bars": bars(path)}
    if path == "/404.html":
        return {"head": head("Page not found - Praneet Dhoolia", "This page does not exist.", path), "bars": bars(path)}
    for g in NAV:
        if g.get("url") == path:
            return {"head": head(g["name"] + " - Praneet Dhoolia", g["summary"], path, g["home"]), "bars": bars(path),
                    "list": series(g)}
        for i, p in enumerate(g["posts"]):
            if "/" + p["file"] == path:
                nxt = g["posts"][i + 1] if i + 1 < len(g["posts"]) else None
                part = f', part {i + 1} of <a href="{g["url"]}">{text(g["name"])}</a>' if g.get("url") else ""
                return {"head": head(p["title"] + " - Praneet Dhoolia", p["summary"], path, p.get("img") or p.get("home") or g["home"]), "bars": bars(path),
                        "when": f'<p class="when"><time datetime="{p["date"]}">{p["when"]}</time>{part}</p>', "next": onward(nxt)}
    return None


def pages():
    out = [("/", ROOT / "index.html"), ("/about/", ROOT / "about/index.html"), ("/404.html", ROOT / "404.html")]
    for g in NAV:
        if g.get("url"):
            out.append((g["url"], ROOT / g["url"].strip("/") / "index.html"))
        out += [("/" + p["file"], ROOT / p["file"]) for p in g["posts"]]
    return out


def sitemap():
    """Every page, for search engines. robots.txt points to it."""
    urls = [u for u, _ in pages() if u != "/404.html"] + ["/docs/cv.html"]
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{SITE}{u}</loc></url>\n" for u in urls) + "</urlset>\n"


def wrap(name, body):
    return f"<!-- shell:{name} -->\n{body}\n<!-- /shell:{name} -->"


def blank(path):
    r = regions(path)
    title = next(p["title"] for g in NAV for p in g["posts"] if "/" + p["file"] == path)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
{wrap("head", r["head"])}
</head>
<body>
{wrap("bars", r["bars"])}
<main id="main">
<article>
<h1>{text(title)}</h1>
{wrap("when", r["when"])}

{wrap("next", r["next"])}
</article>
</main>
</body>
</html>
'''


def main():
    if "--new" in sys.argv:
        sys.stdout.reconfigure(encoding="utf-8")
        print(blank("/" + sys.argv[sys.argv.index("--new") + 1].lstrip("/")), end="")
        return 0
    only = [a for a in sys.argv[1:] if not a.startswith("--")]
    bad = 0
    for path, f in pages():
        if only and f.relative_to(ROOT).as_posix() not in only:
            continue
        s = old = f.read_text(encoding="utf-8")
        if "/assets/site.css" in s:
            continue  # still in the previous design
        for name, body in regions(path).items():
            pat = re.compile(rf"<!-- shell:{name} -->.*?<!-- /shell:{name} -->", re.S)
            if len(pat.findall(s)) != 1:
                print(f"{f.relative_to(ROOT).as_posix()}: needs exactly one shell:{name} region")
                bad += 1
                continue
            s = pat.sub(lambda _: wrap(name, body), s)
        if s != old:
            if "--check" in sys.argv:
                print(f"{f.relative_to(ROOT).as_posix()}: shell is out of date, run python .github/scripts/shell.py")
                bad += 1
            else:
                f.write_text(s, encoding="utf-8", newline="\n")
    f = ROOT / "sitemap.xml"
    if not only and (not f.exists() or f.read_text(encoding="utf-8") != sitemap()):
        if "--check" in sys.argv:
            print("sitemap.xml: out of date, run python .github/scripts/shell.py")
            bad += 1
        else:
            f.write_text(sitemap(), encoding="utf-8", newline="\n")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
