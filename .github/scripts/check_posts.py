"""Check that every page follows the page rules in .claude/CLAUDE.md.

Standard library only; no build step. Run from anywhere:

    python .github/scripts/check_posts.py              # every page
    python .github/scripts/check_posts.py FILE ...     # given posts only

Exit status 1 lists every problem, one per line.
"""
import html
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import shell  # noqa: E402  the shared page shell and the post list

ROOT = shell.ROOT
EM = chr(0x2014)
EM_ENTITY = "&" + "mdash;"  # built, so this file does not trip its own check
STOCK = r"\b(honest(?:ly)?|load-bearing|seamless(?:ly)?|leverag(?:e|es|ed|ing)|delv(?:e|es|ing)|game.changer|in one breath|at its core|robust|crucial|pivotal|testament|tapestry)\b"


def prose(fragment):
    """Visible words: no scripts, code or tags."""
    s = re.sub(r"<(script|style|pre|code)\b.*?</\1>", " ", fragment, flags=re.S)
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", s)).split())


def common(rel, s):
    bad = []
    body = re.sub(r"<(script|pre)\b.*?</\1>", " ", s, flags=re.S)
    words = prose(re.sub(r"<!-- shell:(?:bars|head) -->.*?<!-- /shell:(?:bars|head) -->", " ", s, flags=re.S))
    if EM in s or EM_ENTITY in s:
        bad.append("contains an em dash")
    for m in re.finditer(r".{0,30}\w\W? [-\u2013] \w.{0,20}", words):
        bad.append(f"uses a spaced dash as punctuation: '{m.group(0)}'")
    if "\u00a7" in words:
        bad.append("uses a section sign")
    own = prose(re.sub(r"<!-- shell:(?:bars|head) -->.*?<!-- /shell:(?:bars|head) -->|<q>.*?</q>", " ", s, flags=re.S))  # quotations stay exact
    for m in re.finditer(STOCK, own, flags=re.I):
        bad.append(f"uses the stock word '{m.group(0)}'")
    for img in re.findall(r"<img\b[^>]*>", body):
        if not all(a in img for a in ("width=", "height=", "alt=")):
            bad.append(f"image without width, height and alt: {img[:80]}")
    refs = re.findall(r'\s(?:href|src|poster|data-base)="([^"]+)"', body)
    refs += [u.split()[0] for v in re.findall(r'\ssrcset="([^"]+)"', body) for u in v.split(",")]
    for ref in refs:
        if ref.startswith(("http://", "https://", "mailto:", "#")):
            continue
        if not ref.startswith("/"):
            bad.append(f"path is not site-absolute: {ref}")
            continue
        path = ROOT / ref.split("#")[0].split("?")[0].lstrip("/")
        found = (path / "index.html").exists() if ref.endswith("/") else path.exists()
        if not found:
            bad.append(f"links to a file that does not exist: {ref}")
    for src in re.findall(r'<script\b[^>]*\bsrc="([^"]+)"', s):
        if not src.startswith("/"):
            bad.append(f"loads a script from outside the site: {src}")
    return bad


def post(entry, s):
    bad = []
    h1 = re.findall(r"<h1>(.*?)</h1>", s, flags=re.S)
    if [prose(h) for h in h1] != [html.unescape(shell.text(entry["title"]))]:
        bad.append(f"<h1> should be exactly: {entry['title']}")
    a = re.search(r"<article>(.*)</article>", s, flags=re.S)
    if not a:
        return bad + ["has no <article>"]
    a = a.group(1)
    if "<summary>Sources</summary>" not in a:
        bad.append("has no sources")
    if len(re.findall(r"<h2\b", a)) < 1:
        bad.append("has no headings")
    if re.search(r"<b>\s*fig|\bfig(?:ure)?\.? \d", a, flags=re.I):
        bad.append("numbers a figure; describe it instead")
    for fig in re.findall(r"<figure\b.*?</figure>", a, flags=re.S):
        if "<figcaption>" not in fig:
            bad.append(f"figure without a caption: {prose(fig)[:60]}")
    for img in re.findall(r"<img\b[^>]*>", re.sub(r"<figure\b.*?</figure>|<!-- shell:next -->.*?<!-- /shell:next -->", "", a, flags=re.S)):
        bad.append(f"image outside a figure: {img[:70]}")
    for cap in re.findall(r"<figcaption>(.*?)</figcaption>", a, flags=re.S):
        if len(prose(cap).split()) > 45:
            bad.append(f"caption over 45 words: {prose(cap)[:50]}")
    for svg in re.findall(r"<svg\b[^>]*class=\"dia[^>]*>", a):
        if "aria-label=" not in svg or 'role="img"' not in svg:
            bad.append("diagram without role and aria-label")
    if re.search(r"\sstyle=\"[^\"]*(?:font-size|#[0-9a-f]{3,6}\b(?![^\"]*--c))", a):
        bad.append("sets a font size or fixed colour inline; use the shared classes")
    keys = set(re.findall(r'data-k="([^"]+)"', a))
    g = re.search(r"window\.GLOSS\s*=\s*\{(.*?)\n\};", s, flags=re.S)
    have = set(re.findall(r"^\s*(\w+)\s*:\s*[\{\"]", g.group(1), flags=re.M)) if g else set()
    bad += [f"term '{k}' is used but not defined" for k in sorted(keys - have)] + [f"term '{k}' is defined but not used" for k in sorted(have - keys)]
    return bad


def main():
    only = {Path(p).as_posix() for p in sys.argv[1:]}
    entries = {p["file"]: p for g in shell.NAV for p in g["posts"]}
    problems, seen = [], set()
    for _, f in shell.pages():
        rel = f.relative_to(ROOT).as_posix()
        seen.add(rel)
        if only and rel not in only:
            continue
        s = f.read_text(encoding="utf-8")
        if "/assets/site.css" in s:
            print(f"{rel}: still in the previous design")
            continue
        found = common(rel, s) + (post(entries[rel], s) if rel in entries else [])
        found += [f"the picture for shared links is missing: {m}" for m in re.findall(r'og:image" content="https?://[^/]+/([^"]+)"', s) if not (ROOT / m).exists()]
        problems += [f"{rel}: {why}" for why in found]
    if not only:
        for f in sorted(ROOT.rglob("*.html")):
            rel = f.relative_to(ROOT).as_posix()
            if not rel.startswith((".", "docs/")) and "/the-city-twice/" not in rel and "/sim/" not in rel and rel not in seen and 'http-equiv="refresh"' not in f.read_text(encoding="utf-8"):
                problems.append(f"{rel}: is not listed in .github/scripts/nav.json")
        for f in [*ROOT.glob("assets/*.*"), ROOT / "digital-twins/the-city-twice/index.html"]:
            if f.suffix in {".html", ".css", ".js", ".svg"} and (EM in f.read_text(encoding="utf-8") or EM_ENTITY in f.read_text(encoding="utf-8")):
                problems.append(f"{f.relative_to(ROOT).as_posix()}: contains an em dash")
    args = [sys.executable, str(Path(shell.__file__)), "--check", *sorted(only)]
    out = subprocess.run(args, capture_output=True, text=True)
    problems += out.stdout.splitlines() + out.stderr.splitlines()
    if problems:
        print("\n".join(problems))
        print(f"\n{len(problems)} problem(s).")
        return 1
    print(f"OK: {len(only) or len(seen)} page(s) follow the page rules.")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
