# praneetdhoolia.github.io - project rules

Guidance for any Claude Code session in this repository. `GUIDELINES.md` holds the author's working
process (task sheet, review sheet, use of agents) and applies to every task.

## What this is

The source for **https://praneetdhoolia.github.io**, Praneet Dhoolia's personal site and writing,
published by GitHub Pages from `main`. **There is no build step and no Jekyll** (`.nojekyll`): every page
is served exactly as committed.

- `index.html` is the home page and is about the author: a photograph of Brisbane, one paragraph, and one picture entry for each series and
  single post. The city digital twin is one entry among them (author, 31 December 2026). `about/index.html` is the About page.
- A folder (`digital-twins/`, `retrieval-agent/`) is a series: an `index.html` and `part-<n>-<slug>.html`.
- A standalone post is one `<slug>.html` at the root.

## Working style

1. **Read first.** State your understanding, gaps and contradictions.
2. **Plan, then get approval** before writing files.
3. **Implement**, then check: `python .github/scripts/check_posts.py`.

## Hard limits

- **This is a live site.** `main` is what the world sees. Work on a branch; never push to `main` without
  saying so.
- **Keep every fact.** The posts are the author's record. Wording may be made shorter and plainer (the
  author approved this in December 2026), but every figure, finding, limitation, source and link stays, and
  no claim becomes stronger or weaker. Ask before changing what a post claims.
- **Keep URLs working.** A renamed page leaves a redirect stub (`canonical`, `meta refresh`, `noindex`).
  The dated Jekyll stubs under `2024/` and `2025/` were retired by the author; do not restore them.
- **Self-contained.** No remote scripts, fonts, trackers or analytics. Two exceptions: the shared files in `assets/`, and media the
  author placed (the YouTube demo in `universal-assistant-langgraph-mcp.html`, loaded only when asked for).
- **The hosted proposal** may change in look and in what it claims (author, December 2026), but every claim must hold
  against the twin's own record, and nothing may be invented: no price, client, team, result or commitment.
- **Say what an image is.** An image that is recreated, illustrative or a demonstration says so in its caption.

## Design: minimal, photographic, Liquid Glass

The author rejected a version with a sidebar, coloured icon tiles, boxes and large captions as cluttered. **Remove before
adding.** Model pages: `index.html`, `about/index.html` and Part 5 of the city series.

- Three floating glass buttons (a house for home, light or dark, About) are the whole navigation. The home page leaves out the house.
- Real photographs from above, large type, plain hairline lists. No icons beside list items, no cards, no labels.
- **Liquid Glass is for controls that float**, few per screen: `g` (frosted, over text) or `g clear` (over photographs). Never on
  content, never glass on glass. `page.js` adds the bending edge in Chromium browsers; others get frosted glass.
- One column of 920 px for text and pictures, with the same left and right edges (author, 30 December 2026). Text 21 px, 17 px on a
  phone, where pictures run full width. Captions 13 px, one short sentence and the credit.
- **Follow Apple's interface conventions, and nothing may feel cluttered** (author, 31 December 2026). One message, one figure and one control on
  a screen. Notes and sources go behind an info button. Say a number once. Menus and panels open and close with a short, subtle movement.
- Light and dark. The head script sets `data-theme` on `<html>` from the reader's choice (`localStorage.theme`) or the device; styles use
  `[data-theme=dark]`, never `prefers-color-scheme`. Space and the proposal are dark in both.
- **Every map and aerial photograph comes in two versions** (author, 1 January 2027): daylight for light mode in a folder `day`, dimmed for dark mode beside it under the same name (`media/city/day/loop-wide.1200.avif`,
  `media/city/loop-wide.1200.avif`). In the page they are two `<picture>` elements, `class="lt"` and then `class="dk"`, both with `loading="lazy"`, so that only the one on show is loaded. `shell.py` does this for the post lists.
- **Words on a photograph stand on a small frosted plate**, dark on light or light on dark, and are at least 13 px at the size shown. Never words straight on the photograph.
- **Maps and diagrams are drawn on real aerial or satellite photographs** with an open licence (NSW Spatial Services, State of
  Queensland, Copernicus Sentinel-2, NASA), in fine bright lines that sit exactly on the streets. Never Esri, Google or Bing.
  Queensland imagery is CC BY-NC 4.0: credit it so, and never use it in anything commercial, including the proposal.
- A diagram is right when a stranger understands it in five seconds with the caption covered.
- The author's hand-drawn LangGraph diagrams stay as drawn; `sketch` turns them white on black in dark mode.
- Pictures of the digital twin's run viewer use the viewer's own interface, never a remake.
- Logos are the real ones (`media/logos/`, GitHub and LinkedIn from Font Awesome, CC BY 4.0).
- San Francisco cannot be hosted: `-apple-system` gives it to Apple devices; others get Inter from `assets/fonts/`, with "Inter wait"
  (the system font set to Inter's size) until it arrives.

## Speed

The site must stay smooth on slow devices.

- Only transforms and opacity may animate. No animation runs on its own. One exception: a pressed picture grows into the page it
  opens (the browser's own page transition, off on weak devices and with reduced motion).
- `html.plain` replaces glass with solid colour. The page head sets it on weak devices and `page.js` sets it when
  the first scroll is slow. Any new glass must have a solid fallback.
- Photographs are AVIF (quality 50) at 1200, 1840 and 2400 pixels wide with a 1200 WebP fallback, `loading="lazy"` below the first
  screen, with width and height. Phone versions are 800 and 1200 wide, with `sizes="100vw"`. Every view of a map needs every size.
- A video poster is AVIF; below the first screen it goes in `data-poster`, which `page.js` loads when the reader comes near.
- Recordings are MP4 with `preload="none"` and a poster, and play only when asked. No GIFs.
- Large data (over 100 KB) lives in its own file and loads only when the reader opens it.

### The proposal's 3D city

Offline since 1 January 2027 at the author's wish, until a new 3D Mumbai is ready. Its two addresses redirect to the series. Part 8, its pictures and its code are on the
branch `praneetdhoolia/apple-redesign`, and these rules apply when it returns.

- It says what it sells on the first screen, then plays one June day in twelve real places. A place shows its problem as it goes today, then with
  the twin. Time only moves forward. No charts, no boxes, no dark fades over the city (author, 31 December 2026).
- `shade.js` holds the shaders, `city.js` the engine, `work.js` the unpacking of buildings, `scenes.js` what happens in each place (every act is a
  function of its own seconds), `show.js` moving between places.
- While the view moves, the city is drawn once a frame with less detail. When it stops, it is drawn many times and averaged into a stored picture with
  depth; after that only what moves is drawn. Never change something fixed in every frame: call `C.stale()` once instead.
- **Test at the author's real screen: 2560 by 1600 at 165 Hz, device ratio 1.5, on Intel graphics, and look at crops at full size.** Shrunken test
  pictures at 1440 by 900 hid a page that never got sharp (1 January 2027). A whole, sharp picture must stand within 0.3 s of the camera stopping.
- The finished picture is stored and copied each frame; water and colour redraw it a few times a second, and the page never paints faster than it needs to.
- Whatever a place adds, it also frees when it ends, index lists included. Watch the memory of the browser's graphics process over two rounds.
- The reader can move, turn and zoom on every screen, with no separate mode; the dots in the bar bring them back (author, 1 January 2027).
- Work sent to the graphics card is paced by what it has finished (`behind()`), never by the browser's frame clock, which hides a backlog.
- Large plain lists of triangles, not many tiny copies: walls are written out four corners each for this reason.
- Vertex data comes in groups of four 16-bit numbers. Groups of three make Direct3D browsers convert them on the processor and freeze the page.
- It must hold 60 frames a second on built-in Intel graphics. Three settings (`tier` 0, 1, 2) are chosen from the graphics card; add `?tier=1` to
  test. Check Firefox and WebKit by eye: both have failed silently where Chromium was right.
- What the first view does not need loads after it. Landmarks load a light version from afar and the full one only close by.
- Every number shown has its source in `data/figures.json`, and each screen's note says what is measured, computed or a demonstration.

## Writing

As the author would tell a colleague: first person, plain, specific, short. Complete, in few words. The text reads as one continuing account,
like a well written paper: a claim comes with its reason in the same sentence, each paragraph picks up from the last, and what was done is kept
apart from what follows from it. No run of bold statements, no clipped sentence for effect, no moral at the end of a paragraph (author, 31 December
2026). Say what happened to the things themselves ("the average car") before any percentile. No text about AI agents in the city series.

- Say the thing itself. No sentence that announces, sums up or repeats a heading.
- A figure that matters goes in a sentence. All others go under one folded "All the figures"; then folded "Sources".
- Explain a term in the sentence where it first appears. Use a pop-up term only when that would break the sentence.
- **No em dashes, and no spaced hyphen or en dash used as one.** Ranges in prose read "0.25 to 0.5".
- No numbered figures or sections, no capitals for emphasis.
- No slogans, rhetorical questions, staged contrasts ("not X, but Y"), lists of three for rhythm, or stock words.
  `check_posts.py` rejects the most common ones.

## Page structure

The repeated parts (head, bar, post lists, date line, next link) are stamped by `.github/scripts/shell.py` between
`<!-- shell:NAME -->` markers. Never edit inside them.

- **One post list:** `.github/scripts/nav.json`. Change it, then run `python .github/scripts/shell.py`. A group with a `url` is a series and has one
  entry on the home page; every other post has its own. `home` names the entry's picture (3:2, `media/home/<home>.560.avif`, `.760.avif`,
  `.960.avif` and `.560.webp`; `drawn` marks a diagram that turns dark). A city post also has a tile (`img`, a square cut from a picture of that
  post) for its series page and an opening picture (`open`), shown above "Next".
- **New post:** add it to `nav.json`, then `python .github/scripts/shell.py --new <file> > <file>`.

A post, in order: `<h1>` (exactly the title in `nav.json`), the date line, usually one opening picture, two short paragraphs that
give the point, sections under plain `<h2>`, `<details class="more"><summary>All the figures</summary>` if needed,
`<details><summary>Sources</summary><ul class="src">`, the next link.

| Need | Markup |
|---|---|
| Picture | `<figure class="wide" data-zoom><picture><source type="image/avif" srcset="x.1200.avif 1200w, x.1840.avif 1840w, x.2400.avif 2400w" sizes="(max-width: 734px) 100vw, 920px"><img src="x.1200.webp" width height alt loading="lazy" decoding="async"></picture><figcaption>`; leave out `wide` for the text column; `data-zoom` lets the reader enlarge it |
| Map with views | `<figure class="wide"><div class="views"><picture>...x-all...</picture><div class="seg g clear" role="group" aria-label style="--n:4"><i></i><button type="button" aria-pressed="true" data-v="all">All</button>...</div></div><figcaption>`; files are `<name>-<view>.<width>.<avif or webp>` |
| Bars | `<div class="bars"><div>Name<i style="--x:33%;--w:12%"></i><b>+36%</b></div></div>`; `class="ok"` on a row is green |
| Sketch | `<figure class="sketch" data-zoom>` |
| Recording | `<figure class="wide"><div class="clip"><video src poster width height preload="none" playsinline muted controls aria-label></video></div><figcaption>` |
| Code | `<div class="code"><pre><code>...</code></pre></div>`; code over about 25 lines goes in `<details><summary>What it is</summary>` |
| Term | `<span class="t" data-k="key">term</span>` with `window.GLOSS = {\n  key: "Meaning",\n};` in an inline script before `</body>` |
| Table | `<div class="scroll"><table>`, folded; numbers get `class="n"` |

## Conventions

- **Paths in HTML are site-absolute** (`/assets/style.css`).
- **Names.** Kebab-case slugs, kept stable.
- **Branch naming.** `<git-handle>/<short-kebab-description>`, with `<git-handle>` derived from
  the active git identity (the `…+<handle>@users.noreply.github.com` email, else the owner
  segment of the `origin` remote - here `praneetdhoolia`). **Never `claude/*`** - if the
  harness assigns one, this rule wins: `git branch -m …` before committing. A SessionStart hook
  surfaces this each session.
- **Attribution.** No Claude co-author trailer or PR attribution (`attribution.commit`/`pr`
  empty, `includeCoAuthoredBy: false` in `.claude/settings.json`); a SessionStart hook pins the
  git identity. **No `claude.ai/code` session link** in commit messages or PR bodies either.
  `attribution.sessionUrl: false` is set, but it is **not** sufficient on its own (the cloud
  platform injects a session-link footer into PR bodies regardless), so this is enforced
  deterministically across four layers:
  1. `.githooks/commit-msg` strips the session link / `Claude-Session:` trailer from every
     commit (activated each session via `core.hooksPath`, set in the SessionStart hook because
     an ephemeral container doesn't track `.git/hooks`);
  2. `.claude/hooks/block-session-ref-in-pr.sh` (`PreToolUse`) denies
     `create`/`update_pull_request` MCP calls whose title/body carry the link;
  3. `.claude/hooks/block-session-ref-in-gh-pr.sh` (`PreToolUse`) denies `gh pr create`/`gh pr
     edit` commands carrying it (the `gh` CLI path). Note it matches the URL anywhere in the
     payload, so a PR body that *discusses* this policy is blocked too - reword, don't fight it;
  4. `.github/workflows/strip-session-ref.yml` scrubs the link from a PR **body** server-side -
     the only layer that catches a body injected by the cloud **platform** (outside the agent's
     tool loop, and not in git history, so layers 1–3 structurally cannot see it). It is a
     scrub-after-creation.
- **Paths in prose.** Write the full real path; never shorten it with dots.

## Files

| Path | What it holds |
|------|---------------|
| `assets/style.css`, `assets/page.js`, `assets/fonts/` | The shared design: one stylesheet, one script, Inter with its licence. |
| `digital-twins/sim/` | The Brisbane simulation, its photograph tiles and run data, opened from Part 4. |
| `digital-twins/the-city-twice/` | The proposal, a live 3D Mumbai in WebGL 2 with no library. `map/` holds ground tiles (`t`), buildings, trees and streets (`b`), flyovers, tracks and stations (`s`), landmarks, vehicles and people (`m`), and the pictures of walls, roofs and leaves (`tex`), with `sources.json` for every author and licence; `data/` the places' shapes and the sources of each figure. |
| `media/maps/`, `media/video/`, `media/` | Maps, recordings, and other images. |
| `docs/` | Served documents: the CV and thesis. |
| `.github/scripts/nav.json`, `shell.py` | The post list, and the tool that stamps the shared shell. |
| `.github/scripts/check_posts.py` | Page rules. Run before every commit; also run by `check-posts.yml`. |
| `.github/scripts/check_svg_text.py` | Fails a diagram label that leaves its box. Needs Playwright. |
| `.claude/`, `.githooks/`, `.github/workflows/` | Session settings, attribution guards and checks. |
