#!/usr/bin/env python3
"""
Fast concurrent discovery & live verification of fresh X posts and WeChat articles.
- Uses `gh api search/code` to locate fresh curated URLs for the target month.
- Concurrently verifies X posts via https://publish.twitter.com/oembed (author, exact date, text).
- Concurrently verifies WeChat articles via mp.weixin.qq.com HTML (exact create_time, title, author, preview).
- Enforces >= 6-month freshness and deduplicates against data/plan.json.
"""
import argparse
import concurrent.futures
import datetime
import html as html_lib
import json
import re
import subprocess
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLAN_PATH = ROOT / "data" / "plan.json"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

MONTH_MAP = {
    "January": 1, "February": 2, "March": 3, "April": 4, "May": 5, "June": 6,
    "July": 7, "August": 8, "September": 9, "October": 10, "November": 11, "December": 12,
}


def http_get(url: str, timeout: int = 6) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", errors="ignore")


def gh_code_search(query: str, per_page: int = 3) -> list[str]:
    try:
        out = subprocess.check_output(
            ["gh", "api", "-X", "GET", "search/code", "-f", f"q={query}", "-f", f"per_page={per_page}"],
            text=True,
            timeout=10,
            stderr=subprocess.DEVNULL,
        )
        data = json.loads(out)
        return [
            it["html_url"]
            .replace("https://github.com/", "https://raw.githubusercontent.com/")
            .replace("/blob/", "/")
            for it in data.get("items", [])
        ]
    except Exception:
        return []


def verify_x_post(url: str, cutoff: str) -> dict | None:
    try:
        api = "https://publish.twitter.com/oembed?omit_script=true&url=" + urllib.parse.quote(url, safe="")
        data = json.loads(http_get(api, timeout=6))
        raw_html = data.get("html", "")
        m = re.search(
            r"(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(20\d{2})",
            raw_html,
        )
        if not m:
            return None
        pub = f"{int(m.group(3)):04d}-{MONTH_MAP[m.group(1)]:02d}-{int(m.group(2)):02d}"
        if pub < cutoff:
            return None
        p_m = re.search(r"<p[^>]*>(.*?)</p>", raw_html, re.S)
        text = html_lib.unescape(re.sub(r"<[^>]+>", " ", p_m.group(1))).strip() if p_m else ""
        text = re.sub(r"\s+", " ", text)
        if len(text) < 40:
            return None
        handle_m = re.search(r"https://(?:x|twitter)\.com/([A-Za-z0-9_]+)/status/(\d+)", url)
        handle = f"@{handle_m.group(1)}" if handle_m else ""
        canonical = f"https://x.com/{handle_m.group(1)}/status/{handle_m.group(2)}" if handle_m else url
        return {
            "url": canonical,
            "author": data.get("author_name", "").strip(),
            "handle": handle,
            "publishDate": pub,
            "text": text[:420],
        }
    except Exception:
        return None


def verify_wechat_article(url: str, cutoff: str) -> dict | None:
    try:
        page = http_get(url, timeout=6)
        ct_m = re.search(r"(?:var\s+ct\s*=\s*\"|create_time\s*[:=]\s*['\"]?)(\d{10})", page)
        if not ct_m:
            return None
        ts = int(ct_m.group(1))
        dt = datetime.datetime.fromtimestamp(ts, tz=datetime.timezone(datetime.timedelta(hours=8)))
        pub = dt.strftime("%Y-%m-%d")
        if pub < cutoff:
            return None
        title_m = re.search(r'property="og:title"\s+content="([^"]+)"', page) or re.search(
            r'var\s+msg_title\s*=\s*["\']([^"\']+)', page
        )
        author_m = re.search(r'var\s+nickname\s*=\s*htmlDecode\("([^"]+)"\)', page) or re.search(
            r'id="js_name"[^>]*>(.*?)</a>', page, re.S
        )
        desc_m = re.search(r'property="og:description"\s+content="([^"]+)"', page)
        title = html_lib.unescape(title_m.group(1)).strip() if title_m else ""
        author = html_lib.unescape(re.sub(r"<[^>]+>", "", author_m.group(1))).strip() if author_m else ""
        desc = html_lib.unescape(desc_m.group(1)).strip() if desc_m else ""
        if not title or len(title) < 6:
            return None
        body_m = re.search(r'id="js_content"[^>]*>(.*?)</div>\s*<script', page, re.S)
        body_txt = html_lib.unescape(re.sub(r"<[^>]+>", " ", body_m.group(1))) if body_m else ""
        body_txt = re.sub(r"\s+", " ", body_txt).strip()
        return {
            "url": url,
            "title": title,
            "author": author or "微信公众号",
            "publishDate": pub,
            "charCount": len(body_txt),
            "desc": desc[:260],
            "preview": body_txt[:420],
        }
    except Exception:
        return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--month", default=datetime.date.today().strftime("%Y-%m"))
    parser.add_argument("--max-per-track", type=int, default=3)
    parser.add_argument("--out", default="")
    args = parser.parse_args()

    today = datetime.date.today()
    cutoff = (today - datetime.timedelta(days=183)).strftime("%Y-%m-%d")

    plan = json.loads(PLAN_PATH.read_text(encoding="utf-8"))
    existing_x = {it["url"].rstrip("/") for it in plan["resources"].get("x", [])}
    existing_wx = {it["url"].split("?")[0].rstrip("/") for it in plan["resources"].get("wechat", [])}

    x_queries = {
        "coding": f'"x.com/" "/status/" "{args.month}" Claude',
        "bio": f'"x.com/" "/status/" "{args.month}" AlphaFold',
        "hardware": f'"x.com/" "/status/" "{args.month}" robotics',
    }
    wx_queries = {
        "coding": f'"mp.weixin.qq.com/s/" "{args.month}" Agent',
        "bio": f'"mp.weixin.qq.com/s/" "{args.month}" 医疗',
        "hardware": f'"mp.weixin.qq.com/s/" "{args.month}" 机器人',
    }

    # Step 1: Collect raw GitHub files concurrently
    tasks = [("x", tr, q) for tr, q in x_queries.items()] + [("wx", tr, q) for tr, q in wx_queries.items()]
    raw_by_bucket: dict[tuple[str, str], list[str]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        fut_map = {ex.submit(gh_code_search, q, 4): (kind, tr) for kind, tr, q in tasks}
        for fut in concurrent.futures.as_completed(fut_map):
            raw_by_bucket[fut_map[fut]] = fut.result()

    # Step 2: Fetch raw Markdown files concurrently
    all_raw = list({u for lst in raw_by_bucket.values() for u in lst})
    raw_texts: dict[str, str] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        fut_map = {ex.submit(http_get, u, 6): u for u in all_raw}
        for fut in concurrent.futures.as_completed(fut_map):
            u = fut_map[fut]
            try:
                raw_texts[u] = fut.result()
            except Exception:
                raw_texts[u] = ""

    # Step 3: Extract candidate URLs per track
    x_cands: list[tuple[str, str]] = []
    seen_x = set(existing_x)
    for tr in ("coding", "bio", "hardware"):
        bucket = []
        for rf in raw_by_bucket.get(("x", tr), []):
            for u in re.findall(r"https://(?:x|twitter)\.com/[A-Za-z0-9_]+/status/\d+", raw_texts.get(rf, "")):
                norm = u.replace("https://twitter.com/", "https://x.com/").rstrip("/")
                if norm not in seen_x:
                    seen_x.add(norm)
                    bucket.append(norm)
        for u in bucket[:10]:
            x_cands.append((tr, u))

    wx_cands: list[tuple[str, str]] = []
    seen_wx = set(existing_wx)
    for tr in ("coding", "bio", "hardware"):
        bucket = []
        for rf in raw_by_bucket.get(("wx", tr), []):
            for u in re.findall(r"https://mp\.weixin\.qq\.com/s/[A-Za-z0-9_-]{10,}", raw_texts.get(rf, "")):
                norm = u.rstrip("/")
                if norm not in seen_wx:
                    seen_wx.add(norm)
                    bucket.append(norm)
        for u in bucket[:10]:
            wx_cands.append((tr, u))

    # Step 4: Verify all X and WeChat candidates concurrently
    verified_x: dict[str, list[dict]] = {"coding": [], "bio": [], "hardware": []}
    verified_wx: dict[str, list[dict]] = {"coding": [], "bio": [], "hardware": []}
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
        fx = {ex.submit(verify_x_post, u, cutoff): tr for tr, u in x_cands}
        fw = {ex.submit(verify_wechat_article, u, cutoff): tr for tr, u in wx_cands}
        for fut in concurrent.futures.as_completed(fx):
            tr = fx[fut]
            res = fut.result()
            if res and len(verified_x[tr]) < args.max_per_track:
                res["track"] = tr
                verified_x[tr].append(res)
        for fut in concurrent.futures.as_completed(fw):
            tr = fw[fut]
            res = fut.result()
            if res and len(verified_wx[tr]) < args.max_per_track:
                res["track"] = tr
                verified_wx[tr].append(res)

    result = {
        "date": today.strftime("%Y-%m-%d"),
        "cutoff": cutoff,
        "x": verified_x,
        "wechat": verified_wx,
    }
    text = json.dumps(result, ensure_ascii=False, indent=2)
    if args.out:
        Path(args.out).write_text(text, encoding="utf-8")
    counts = {
        "x": {k: len(v) for k, v in verified_x.items()},
        "wechat": {k: len(v) for k, v in verified_wx.items()},
    }
    print("DISCOVERY_DONE:", json.dumps(counts))


if __name__ == "__main__":
    main()
