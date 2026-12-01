#!/usr/bin/env python3
"""Rebuild the full-text search index. Run from the project root after editing any page:

    python3 tools/build_search.py

Writes assets/search-index.js: one entry per section (each <h2>) of every page in the site map.
"""
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent


def clean(fragment):
    fragment = re.sub(r"<(script|style|svg)\b.*?</\1>", " ", fragment, flags=re.S)
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", fragment)).split())


def slug(text):
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", text.lower()))


def main():
    nav = re.findall(r"\['([a-z0-9/_-]+\.html)', '((?:[^'\\]|\\.)*)',", (ROOT / "assets/site.js").read_text(encoding="utf-8"))
    entries, missing = [], []
    for href, title in nav:
        path = ROOT / href
        if not path.exists():
            missing.append(href); continue
        title = title.replace("\\'", "'")
        m = re.search(r"<main>(.*?)</main>", path.read_text(encoding="utf-8"), flags=re.S)
        if not m:
            continue
        parts = re.split(r"<h2[^>]*>(.*?)</h2>", m.group(1), flags=re.S)
        intro = clean(parts[0])
        if intro:
            entries.append([href, title, "", "", intro])
        for i in range(1, len(parts), 2):
            heading = clean(parts[i])
            entries.append([href, title, heading, slug(heading), clean(parts[i + 1])])
    out = ROOT / "assets" / "search-index.js"
    out.write_text("window.FM_INDEX=" + json.dumps(entries, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{len(entries)} sections from {len(nav) - len(missing)} pages -> {out.relative_to(ROOT)} ({out.stat().st_size // 1024} KB)")
    for h in missing:
        print("in the site map but not on disk:", h)


if __name__ == "__main__":
    main()
