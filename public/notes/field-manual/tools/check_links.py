#!/usr/bin/env python3
"""Check every link in the Field Manual.

  python3 tools/check_links.py            # internal links only (fast, offline)
  python3 tools/check_links.py --external # also fetch every external URL
  python3 tools/check_links.py --titles   # also print arXiv and YouTube titles next to the link text

Run it from the project root after adding pages or resources.
"""
import html.parser, json, pathlib, re, sys, urllib.parse, urllib.request, concurrent.futures as cf

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = {"User-Agent": "Mozilla/5.0 (link-checker)"}


class Links(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(); self.out = []; self._href = None; self._text = []
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self._href = dict(attrs).get("href"); self._text = []
    def handle_data(self, data):
        if self._href is not None: self._text.append(data)
    def handle_endtag(self, tag):
        if tag == "a" and self._href is not None:
            self.out.append((self._href, " ".join("".join(self._text).split()))); self._href = None


def collect():
    pages = sorted(p for p in ROOT.rglob("*.html"))
    found = []
    for p in pages:
        parser = Links(); parser.feed(p.read_text(encoding="utf-8"))
        found += [(p, href, text) for href, text in parser.out if href]
    return pages, found


def nav_pages():
    js = (ROOT / "assets" / "site.js").read_text(encoding="utf-8")
    return re.findall(r"\['([a-z0-9/_-]+\.html)',", js)


def fetch(url, want_body=False):
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=25) as r:
            return r.status, (r.read(200000).decode("utf-8", "replace") if want_body else "")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception as e:  # timeouts, DNS, TLS
        return 0, type(e).__name__


def main():
    pages, found = collect()
    bad = 0
    for p, href, _ in found:
        if href.startswith(("http", "#", "mailto:")): continue
        target = (p.parent / href.split("#")[0]).resolve()
        if not target.exists():
            bad += 1; print(f"BROKEN internal  {p.relative_to(ROOT)} -> {href}")
    listed = set(nav_pages())
    on_disk = {str(p.relative_to(ROOT)) for p in pages}
    for missing in sorted(listed - on_disk): bad += 1; print(f"IN NAV, NO FILE   {missing}")
    for orphan in sorted(on_disk - listed): print(f"not in nav        {orphan}")
    print(f"{len(pages)} pages, {sum(1 for _, h, _ in found if not h.startswith('http'))} internal links, {bad} problems")

    if "--external" not in sys.argv and "--titles" not in sys.argv: return bad
    ext = {}
    for p, href, text in found:
        if href.startswith("http"): ext.setdefault(href, (text, str(p.relative_to(ROOT))))
    print(f"\nchecking {len(ext)} external URLs ...")
    with cf.ThreadPoolExecutor(12) as pool:
        results = dict(zip(ext, pool.map(lambda u: fetch(u)[0:2], ext)))
    for url, (code, note) in sorted(results.items(), key=lambda kv: kv[1][0]):
        if code != 200: print(f"{code or 'ERR':>4} {note:14s} {url}   [{ext[url][1]}]")
    print(f"{sum(1 for c, _ in results.values() if c == 200)} of {len(ext)} returned 200")

    if "--titles" in sys.argv:
        ids = sorted({m.group(1) for u in ext for m in [re.search(r"arxiv\.org/abs/([\d.]+)", u)] if m})
        print(f"\n{len(ids)} arXiv ids: link text  <=>  real title")
        for i in range(0, len(ids), 40):
            q = "http://export.arxiv.org/api/query?max_results=100&id_list=" + ",".join(ids[i:i + 40])
            _, body = fetch(q, True)
            for entry in re.findall(r"<entry>(.*?)</entry>", body, re.S):
                aid = re.search(r"abs/([\d.]+)", entry).group(1)
                title = " ".join(re.search(r"<title>(.*?)</title>", entry, re.S).group(1).split())
                text = next((t for u, (t, _) in ext.items() if f"abs/{aid}" in u), "?")
                print(f"  {aid:11s} {text[:44]:44s} <=> {title[:70]}")
        print("\nYouTube: link text  <=>  real title")
        for u, (text, _) in ext.items():
            if "youtube.com/watch" in u or "youtube.com/playlist" in u:
                code, body = fetch("https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(u, safe=""), True)
                title = json.loads(body).get("title", "?") if code == 200 and body else f"NOT FOUND ({code})"
                print(f"  {text[:44]:44s} <=> {title[:70]}")
    return bad


if __name__ == "__main__":
    sys.exit(1 if main() else 0)
