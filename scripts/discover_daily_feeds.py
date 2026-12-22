#!/usr/bin/env python3
"""
Fast concurrent discovery & live verification of fresh X posts and WeChat articles.
All keywords, noise filters, queries, freshness window, and defaults are loaded from:
  data/config.json -> feedDiscovery & resources.freshnessMaxDays

- Sources for X status URLs:
  1) Hacker News Algolia API (no auth, high freshness, zero rate-limit issues)
  2) GitHub Code Search (`gh api search/code`, <= 6 queries total to stay under 10 req/min limit, NO `OR` operator)
- Sources for WeChat articles (`mp.weixin.qq.com/s/...`):
  - GitHub Code Search (`gh api search/code`, simple single-keyword queries)
- Concurrently verifies X posts via https://api.fxtwitter.com (author, exact date, text, likes, views).
- Concurrently verifies WeChat articles via mp.weixin.qq.com HTML (exact create_time, title, author, preview).
- Enforces freshness window, topical relevance filtering, and deduplication against data/plan.json.
- Always saves JSON output to `--out` (default from data/config.json: /tmp/daily_feed_candidates.json).
- Also supports `--verify-x` and `--verify-wechat` to live-verify candidate URLs from search_web.
"""
import argparse
import concurrent.futures
import datetime
import html as html_lib
import json
import re
import subprocess
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLAN_PATH = ROOT / "data" / "plan.json"
CONFIG_PATH = ROOT / "data" / "config.json"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

FALLBACK_CONFIG = {
    "resources": {"freshnessMaxDays": 183},
    "feedDiscovery": {
        "maxPerTrack": 4,
        "defaultOutputPath": "/tmp/daily_feed_candidates.json",
        "trackKeywords": {
            "coding": ["claude", "codex", "cursor", "antigravity", "langgraph", "mcp", "agent", "llm", "编程", "智能体"],
            "bio": ["alphafold", "medgemma", "boltz", "chai", "protein", "peptide", "drug", "clinical", "制药", "医疗", "蛋白"],
            "hardware": ["esp32", "jetson", "hailo", "executorch", "robot", "robotics", "embodied", "机器人", "具身", "端侧", "硬件"],
        },
        "noiseKeywords": ["nemesiis", "webshell", "ransomware", "快递", "投资策略", "镜片"],
        "hnQueries": [
            {"track": "coding", "query": "x.com AnthropicAI"},
            {"track": "bio", "query": "x.com GoogleDeepMind"},
            {"track": "hardware", "query": "x.com EspressifSystem"},
        ],
        "ghQueries": [
            {"kind": "x", "track": "coding", "query": '"x.com/" "{month}" Anthropic'},
            {"kind": "x", "track": "bio", "query": '"x.com/" "{month}" protein'},
            {"kind": "x", "track": "hardware", "query": '"x.com/" "{month}" robotics'},
            {"kind": "wx", "track": "coding", "query": '"mp.weixin.qq.com/s/" "{month}" Agent'},
            {"kind": "wx", "track": "bio", "query": '"mp.weixin.qq.com/s/" "{month}" 制药'},
            {"kind": "wx", "track": "hardware", "query": '"mp.weixin.qq.com/s/" "{month}" 机器人'},
        ],
    },
}


def load_config() -> dict:
    if CONFIG_PATH.exists():
        try:
            return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return FALLBACK_CONFIG


CONFIG = load_config()
FEED_CFG = CONFIG.get("feedDiscovery") or FALLBACK_CONFIG["feedDiscovery"]
RES_CFG = CONFIG.get("resources") or FALLBACK_CONFIG["resources"]
DEFAULT_OUT = FEED_CFG.get("defaultOutputPath") or "/tmp/daily_feed_candidates.json"
DEFAULT_MAX_PER_TRACK = int(FEED_CFG.get("maxPerTrack") or 4)
FRESHNESS_MAX_DAYS = int(RES_CFG.get("freshnessMaxDays") or 183)
TRACK_KEYWORDS: dict[str, list[str]] = FEED_CFG.get("trackKeywords") or FALLBACK_CONFIG["feedDiscovery"]["trackKeywords"]
NOISE_KEYWORDS: list[str] = [k.lower() for k in (FEED_CFG.get("noiseKeywords") or [])]


def http_get(url: str, timeout: int = 8) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", errors="ignore")


def classify_track(text: str, default_track: str) -> str | None:
    low = text.lower()
    if any(nk in low for nk in NOISE_KEYWORDS):
        return None
    scores = {tr: sum(1 for kw in kws if kw.lower() in low) for tr, kws in TRACK_KEYWORDS.items()}
    best_tr, best_score = max(scores.items(), key=lambda kv: kv[1])
    if best_score == 0:
        return None
    if scores.get(default_track, 0) >= best_score and scores.get(default_track, 0) > 0:
        return default_track
    return best_tr


def gh_code_search(query: str, per_page: int = 6) -> list[str]:
    try:
        out = subprocess.check_output(
            ["gh", "api", "-X", "GET", "search/code", "-f", f"q={query}", "-f", f"per_page={per_page}"],
            text=True,
            timeout=12,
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


def hn_search_x_urls(query: str, cutoff_ts: int, hits_per_page: int = 35) -> list[str]:
    urls: list[str] = []
    for ep in ("search_by_date", "search"):
        try:
            params = urllib.parse.urlencode({
                "query": query,
                "numericFilters": f"created_at_i>{cutoff_ts}",
                "hitsPerPage": hits_per_page,
            })
            api = f"https://hn.algolia.com/api/v1/{ep}?{params}"
            data = json.loads(http_get(api, timeout=7))
            for h in data.get("hits", []):
                blob = " ".join(str(h.get(k) or "") for k in ("url", "story_text", "comment_text"))
                for m in re.findall(r"https://(?:x|twitter)\.com/([A-Za-z0-9_]+)/status/(\d+)", blob):
                    norm = f"https://x.com/{m[0]}/status/{m[1]}"
                    if norm not in urls:
                        urls.append(norm)
        except Exception:
            pass
    return urls


def verify_x_post(url: str, cutoff: str) -> dict | None:
    handle_m = re.search(r"https://(?:x|twitter)\.com/([A-Za-z0-9_]+)/status/(\d+)", url)
    if not handle_m:
        return None
    user, sid = handle_m.group(1), handle_m.group(2)

    try:
        fx_api = f"https://api.fxtwitter.com/{user}/status/{sid}"
        data = json.loads(http_get(fx_api, timeout=7))
        tw = data.get("tweet") or {}
        text = re.sub(r"\s+", " ", (tw.get("text") or "").strip())
        if len(text) < 50:
            return None
        ts = tw.get("created_timestamp")
        if ts:
            dt = datetime.datetime.fromtimestamp(int(ts), tz=datetime.timezone(datetime.timedelta(hours=8)))
            pub = dt.strftime("%Y-%m-%d")
        else:
            ca = tw.get("created_at") or ""
            dt = datetime.datetime.strptime(ca, "%a %b %d %H:%M:%S %z %Y")
            pub = dt.strftime("%Y-%m-%d")
        if pub < cutoff:
            return None
        author_obj = tw.get("author") or {}
        screen = author_obj.get("screen_name") or user
        return {
            "url": f"https://x.com/{screen}/status/{sid}",
            "author": (author_obj.get("name") or screen).strip(),
            "handle": f"@{screen}",
            "publishDate": pub,
            "likes": tw.get("likes", 0),
            "views": tw.get("views", 0),
            "text": text[:520],
        }
    except Exception:
        return None


def verify_wechat_article(url: str, cutoff: str) -> dict | None:
    try:
        clean_url = url.split("#")[0].strip()
        page = http_get(clean_url, timeout=8)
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
            "url": clean_url,
            "title": title,
            "author": author or "微信公众号",
            "publishDate": pub,
            "charCount": len(body_txt),
            "desc": desc[:260],
            "preview": body_txt[:480],
        }
    except Exception:
        return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--month", default=datetime.date.today().strftime("%Y-%m"))
    parser.add_argument("--max-per-track", type=int, default=DEFAULT_MAX_PER_TRACK)
    parser.add_argument("--out", default=DEFAULT_OUT)
    parser.add_argument("--verify-x", nargs="*", default=[], help="Explicit X status URLs (track:url or url)")
    parser.add_argument("--verify-wechat", nargs="*", default=[], help="Explicit WeChat URLs (track:url or url)")
    args = parser.parse_args()

    today = datetime.date.today()
    cutoff_date = today - datetime.timedelta(days=FRESHNESS_MAX_DAYS)
    cutoff = cutoff_date.strftime("%Y-%m-%d")
    cutoff_ts = int(
        datetime.datetime(cutoff_date.year, cutoff_date.month, cutoff_date.day, tzinfo=datetime.timezone.utc).timestamp()
    )

    plan = json.loads(PLAN_PATH.read_text(encoding="utf-8"))
    existing_x = {it["url"].rstrip("/") for it in plan["resources"].get("x", [])}
    existing_wx = {it["url"].split("?")[0].rstrip("/") for it in plan["resources"].get("wechat", [])}

    x_cands: list[tuple[str, str]] = []
    wx_cands: list[tuple[str, str]] = []
    seen_x = set(existing_x)
    seen_wx = set(existing_wx)
    explicit_mode = bool(args.verify_x or args.verify_wechat)

    if explicit_mode:
        for item in args.verify_x:
            tr, u = item.split(":", 1) if item.startswith(("coding:", "bio:", "hardware:")) else ("coding", item)
            norm = u.replace("https://twitter.com/", "https://x.com/").split("?")[0].rstrip("/")
            if norm not in seen_x:
                seen_x.add(norm)
                x_cands.append((tr, norm))
        for item in args.verify_wechat:
            tr, u = item.split(":", 1) if item.startswith(("coding:", "bio:", "hardware:")) else ("coding", item)
            norm = u.split("#")[0].rstrip("/")
            if norm.split("?")[0] not in seen_wx:
                seen_wx.add(norm.split("?")[0])
                wx_cands.append((tr, norm))
    else:
        # 1) Fast Hacker News Algolia discovery for X status posts (loaded from data/config.json)
        hn_queries = [
            (q_obj["track"], q_obj["query"])
            for q_obj in (FEED_CFG.get("hnQueries") or [])
            if q_obj.get("track") and q_obj.get("query")
        ]
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            futs = {ex.submit(hn_search_x_urls, q, cutoff_ts, 35): tr for tr, q in hn_queries}
            for fut in concurrent.futures.as_completed(futs):
                tr = futs[fut]
                for u in fut.result():
                    if u not in seen_x:
                        seen_x.add(u)
                        x_cands.append((tr, u))

        # 2) GitHub Code Search (loaded from data/config.json; keep <= 8 single-keyword queries without OR)
        gh_queries = [
            (q_obj["kind"], q_obj["track"], q_obj["query"].replace("{month}", args.month))
            for q_obj in (FEED_CFG.get("ghQueries") or [])
            if q_obj.get("kind") and q_obj.get("track") and q_obj.get("query")
        ]
        raw_by_bucket: dict[tuple[str, str], list[str]] = {}
        for idx, (kind, tr, q) in enumerate(gh_queries):
            if idx > 0:
                time.sleep(0.4)
            raw_by_bucket[(kind, tr)] = gh_code_search(q, per_page=6)

        all_raw = list({u for lst in raw_by_bucket.values() for u in lst})
        raw_texts: dict[str, str] = {}
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
            fut_map = {ex.submit(http_get, u, 8): u for u in all_raw}
            for fut in concurrent.futures.as_completed(fut_map):
                u = fut_map[fut]
                try:
                    raw_texts[u] = fut.result()
                except Exception:
                    raw_texts[u] = ""

        for tr in ("coding", "bio", "hardware"):
            bucket = []
            for rf in raw_by_bucket.get(("x", tr), []):
                for u in re.findall(r"https://(?:x|twitter)\.com/[A-Za-z0-9_]+/status/\d+", raw_texts.get(rf, "")):
                    norm = u.replace("https://twitter.com/", "https://x.com/").rstrip("/")
                    if norm not in seen_x:
                        seen_x.add(norm)
                        bucket.append(norm)
            for u in bucket[:14]:
                x_cands.append((tr, u))

        for tr in ("coding", "bio", "hardware"):
            bucket = []
            for rf in raw_by_bucket.get(("wx", tr), []):
                for u in re.findall(r"https://mp\.weixin\.qq\.com/s/[A-Za-z0-9_-]{10,}", raw_texts.get(rf, "")):
                    norm = u.rstrip("/")
                    if norm not in seen_wx:
                        seen_wx.add(norm)
                        bucket.append(norm)
            for u in bucket[:16]:
                wx_cands.append((tr, u))

    def cap_per_track(items: list[tuple[str, str]], limit: int = 20) -> list[tuple[str, str]]:
        counts_t: dict[str, int] = {}
        out_t: list[tuple[str, str]] = []
        for tr, u in items:
            if counts_t.get(tr, 0) < limit:
                counts_t[tr] = counts_t.get(tr, 0) + 1
                out_t.append((tr, u))
        return out_t

    x_cands = cap_per_track(x_cands, 20)
    wx_cands = cap_per_track(wx_cands, 16)

    verified_x: dict[str, list[dict]] = {"coding": [], "bio": [], "hardware": []}
    verified_wx: dict[str, list[dict]] = {"coding": [], "bio": [], "hardware": []}
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
        fx = {ex.submit(verify_x_post, u, cutoff): tr for tr, u in x_cands}
        fw = {ex.submit(verify_wechat_article, u, cutoff): tr for tr, u in wx_cands}
        for fut in concurrent.futures.as_completed(fx):
            tr = fx[fut]
            res = fut.result()
            if not res:
                continue
            final_tr = tr if explicit_mode else classify_track(res["text"] + " " + res["author"], tr)
            if final_tr and len(verified_x[final_tr]) < args.max_per_track:
                res["track"] = final_tr
                verified_x[final_tr].append(res)
        for fut in concurrent.futures.as_completed(fw):
            tr = fw[fut]
            res = fut.result()
            if not res:
                continue
            blob = f"{res['title']} {res['desc']} {res['preview']}"
            final_tr = tr if explicit_mode else classify_track(blob, tr)
            if final_tr and len(verified_wx[final_tr]) < args.max_per_track:
                res["track"] = final_tr
                verified_wx[final_tr].append(res)

    for bucket in (verified_x, verified_wx):
        for tr in bucket:
            bucket[tr].sort(key=lambda it: it.get("publishDate", ""), reverse=True)

    result = {
        "date": today.strftime("%Y-%m-%d"),
        "cutoff": cutoff,
        "configSource": str(CONFIG_PATH),
        "x": verified_x,
        "wechat": verified_wx,
    }
    text = json.dumps(result, ensure_ascii=False, indent=2)
    out_path = Path(args.out or DEFAULT_OUT)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(text, encoding="utf-8")
    counts = {
        "x": {k: len(v) for k, v in verified_x.items()},
        "wechat": {k: len(v) for k, v in verified_wx.items()},
    }
    print("CONFIG:", str(CONFIG_PATH))
    print("OUT_FILE:", str(out_path))
    print("DISCOVERY_DONE:", json.dumps(counts))


if __name__ == "__main__":
    main()
