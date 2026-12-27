#!/usr/bin/env python3
"""
Fast concurrent discovery & live verification of fresh X posts and WeChat articles.
Loads unified settings from:
  - data/config.json -> feedDiscovery & resources.freshnessMaxDays
  - data/feedback-rules.json -> user dislike negative rules (blocked URLs/authors/domains,
    per-track negative keywords, and AI-relevance anchor guardrails)

Every returned candidate carries a structured `discovery` provenance object:
  {
    "source": "hn_algolia" | "github_code_search" | "manual_verify",
    "query": "<exact search query>",
    "matchedKeywords": ["..."],
    "aiAnchors": ["..."],
    "discoveredAt": "YYYY-MM-DD"
  }
"""
import argparse
import concurrent.futures
import datetime
import html as html_lib
import json
import os
import re
import subprocess
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLAN_PATH = ROOT / "data" / "plan.json"
CONFIG_PATH = ROOT / "data" / "config.json"
FEEDBACK_PATH = ROOT / "data" / "feedback-rules.json"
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
        "requireAiAnchorTracks": ["bio"],
        "aiRelevanceAnchors": [
            "ai", "人工智能", "大模型", "llm", "agent", "智能体", "模型", "机器学习", "深度学习",
            "神经网络", "算法", "alphafold", "boltz", "chai", "evo 2", "evo2", "medgemma",
            "ai制药", "ai医疗", "蛋白质设计", "分子生成", "虚拟筛选", "fhir",
        ],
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
            {"kind": "wx", "track": "bio", "query": '"mp.weixin.qq.com/s/" "{month}" AI制药'},
            {"kind": "wx", "track": "hardware", "query": '"mp.weixin.qq.com/s/" "{month}" 机器人'},
        ],
    },
}


def load_json_or(path: Path, default: dict) -> dict:
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            pass
    return default


CONFIG = load_json_or(CONFIG_PATH, FALLBACK_CONFIG)
FEEDBACK = load_json_or(FEEDBACK_PATH, {})
FEED_CFG = CONFIG.get("feedDiscovery") or FALLBACK_CONFIG["feedDiscovery"]
RES_CFG = CONFIG.get("resources") or FALLBACK_CONFIG["resources"]
DEFAULT_OUT = FEED_CFG.get("defaultOutputPath") or "/tmp/daily_feed_candidates.json"
DEFAULT_MAX_PER_TRACK = int(FEED_CFG.get("maxPerTrack") or 4)
FRESHNESS_MAX_DAYS = int(RES_CFG.get("freshnessMaxDays") or 183)
TRACK_KEYWORDS: dict[str, list[str]] = FEED_CFG.get("trackKeywords") or FALLBACK_CONFIG["feedDiscovery"]["trackKeywords"]
NOISE_KEYWORDS: list[str] = [k.lower() for k in (FEED_CFG.get("noiseKeywords") or [])]
REQUIRE_AI_ANCHOR_TRACKS: set[str] = set(FEED_CFG.get("requireAiAnchorTracks") or ["bio"])
AI_RELEVANCE_ANCHORS: list[str] = [
    k.lower() for k in (FEED_CFG.get("aiRelevanceAnchors") or FALLBACK_CONFIG["feedDiscovery"]["aiRelevanceAnchors"])
]

BLOCKED_URLS: set[str] = {str(u).split("#")[0].rstrip("/") for u in (FEEDBACK.get("blockedUrls") or []) if u}
BLOCKED_AUTHORS: set[str] = {str(a).strip().lower() for a in (FEEDBACK.get("blockedAuthors") or []) if str(a).strip()}
BLOCKED_DOMAINS: set[str] = {str(d).strip().lower() for d in (FEEDBACK.get("blockedDomains") or []) if str(d).strip()}
NEG_KW_BY_TRACK: dict[str, list[str]] = {
    k: [str(w).strip().lower() for w in (v or []) if str(w).strip()]
    for k, v in (FEEDBACK.get("negativeKeywordsByTrack") or {}).items()
}


def http_get(url: str, timeout: int = 8) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", errors="ignore")


def is_blocked_by_feedback(url: str, author: str = "", text: str = "", track: str = "") -> tuple[bool, str]:
    norm_url = str(url or "").split("#")[0].rstrip("/")
    if norm_url in BLOCKED_URLS or norm_url.split("?")[0] in BLOCKED_URLS:
        return True, "blocked_url"
    domain = urllib.parse.urlparse(norm_url).netloc.lower()
    if domain and any(domain == bd or domain.endswith("." + bd) for bd in BLOCKED_DOMAINS):
        return True, f"blocked_domain:{domain}"
    low_author = (author or "").strip().lower()
    if low_author and any(ba == low_author or ba in low_author for ba in BLOCKED_AUTHORS):
        return True, f"blocked_author:{low_author}"
    low_text = (text or "").lower()
    for nk in NEG_KW_BY_TRACK.get("global", []):
        if nk in low_text:
            return True, f"neg_kw_global:{nk}"
    if track:
        for nk in NEG_KW_BY_TRACK.get(track, []):
            if nk in low_text:
                return True, f"neg_kw_{track}:{nk}"
    return False, ""


def find_keyword_matches(text: str, keywords: list[str], limit: int = 6) -> list[str]:
    low = (text or "").lower()
    hits = []
    for kw in keywords:
        kl = kw.lower()
        # Avoid matching short ASCII word 'ai' inside unrelated English words like 'said' or 'claim'
        if re.fullmatch(r"[a-z]{2,3}", kl):
            if re.search(rf"(?<![a-z]){re.escape(kl)}(?![a-z])", low):
                hits.append(kw)
        elif kl in low:
            hits.append(kw)
        if len(hits) >= limit:
            break
    return hits


def classify_track_with_provenance(
    text: str,
    default_track: str,
    url: str = "",
    author: str = "",
    enforce_ai_anchor: bool = True,
) -> tuple[str | None, list[str], list[str], str]:
    """Returns (final_track_or_None, matched_track_keywords, matched_ai_anchors, reject_reason)."""
    low = (text or "").lower()
    if any(nk in low for nk in NOISE_KEYWORDS):
        return None, [], [], "noise_keyword"

    blocked, breason = is_blocked_by_feedback(url, author=author, text=text, track=default_track)
    if blocked:
        return None, [], [], breason

    matches_by_track = {tr: find_keyword_matches(text, kws, limit=8) for tr, kws in TRACK_KEYWORDS.items()}
    scores = {tr: len(hits) for tr, hits in matches_by_track.items()}
    best_tr, best_score = max(scores.items(), key=lambda kv: kv[1])
    if best_score == 0:
        return None, [], [], "no_track_keyword"
    final_tr = default_track if (scores.get(default_track, 0) >= best_score and scores.get(default_track, 0) > 0) else best_tr

    # Check feedback negative keywords for resolved track too
    blocked2, breason2 = is_blocked_by_feedback(url, author=author, text=text, track=final_tr)
    if blocked2:
        return None, [], [], breason2

    ai_anchors = find_keyword_matches(text, AI_RELEVANCE_ANCHORS, limit=5)
    if enforce_ai_anchor and final_tr in REQUIRE_AI_ANCHOR_TRACKS and not ai_anchors:
        return None, matches_by_track[final_tr], [], f"missing_ai_anchor_for_{final_tr}"

    return final_tr, matches_by_track[final_tr][:5], ai_anchors, ""


def resolve_gh_bin() -> str:
    env_bin = os.environ.get("GH_BIN")
    if env_bin and Path(env_bin).exists():
        return env_bin
    for cand in ("/opt/homebrew/bin/gh", "/usr/local/bin/gh"):
        if Path(cand).exists():
            return cand
    return "gh"


def gh_code_search(query: str, per_page: int = 6) -> list[str]:
    try:
        out = subprocess.check_output(
            [resolve_gh_bin(), "api", "-X", "GET", "search/code", "-f", f"q={query}", "-f", f"per_page={per_page}"],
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
    parser.add_argument("--query-note", default="", help="Optional search query provenance note for --verify-* mode")
    args = parser.parse_args()

    today = datetime.date.today()
    today_str = today.strftime("%Y-%m-%d")
    cutoff_date = today - datetime.timedelta(days=FRESHNESS_MAX_DAYS)
    cutoff = cutoff_date.strftime("%Y-%m-%d")
    cutoff_ts = int(
        datetime.datetime(cutoff_date.year, cutoff_date.month, cutoff_date.day, tzinfo=datetime.timezone.utc).timestamp()
    )

    plan = json.loads(PLAN_PATH.read_text(encoding="utf-8"))
    existing_x = {it["url"].rstrip("/") for it in plan["resources"].get("x", [])} | BLOCKED_URLS
    existing_wx = {it["url"].split("?")[0].rstrip("/") for it in plan["resources"].get("wechat", [])} | {
        u.split("?")[0].rstrip("/") for u in BLOCKED_URLS
    }

    # Each candidate tuple: (track, url, source_channel, query_string)
    x_cands: list[tuple[str, str, str, str]] = []
    wx_cands: list[tuple[str, str, str, str]] = []
    seen_x = set(existing_x)
    seen_wx = set(existing_wx)
    explicit_mode = bool(args.verify_x or args.verify_wechat)

    if explicit_mode:
        qnote = args.query_note or "web_search_fallback"
        for item in args.verify_x:
            tr, u = item.split(":", 1) if item.startswith(("coding:", "bio:", "hardware:")) else ("coding", item)
            norm = u.replace("https://twitter.com/", "https://x.com/").split("?")[0].rstrip("/")
            if norm not in seen_x:
                seen_x.add(norm)
                x_cands.append((tr, norm, "web_search", qnote))
        for item in args.verify_wechat:
            tr, u = item.split(":", 1) if item.startswith(("coding:", "bio:", "hardware:")) else ("coding", item)
            norm = u.split("#")[0].rstrip("/")
            if norm.split("?")[0] not in seen_wx:
                seen_wx.add(norm.split("?")[0])
                wx_cands.append((tr, norm, "web_search", qnote))
    else:
        # 1) Fast Hacker News Algolia discovery for X status posts
        hn_queries = [
            (q_obj["track"], q_obj["query"])
            for q_obj in (FEED_CFG.get("hnQueries") or [])
            if q_obj.get("track") and q_obj.get("query")
        ]
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            futs = {ex.submit(hn_search_x_urls, q, cutoff_ts, 35): (tr, q) for tr, q in hn_queries}
            for fut in concurrent.futures.as_completed(futs):
                tr, q = futs[fut]
                for u in fut.result():
                    if u not in seen_x:
                        seen_x.add(u)
                        x_cands.append((tr, u, "hn_algolia", q))

        # 2) GitHub Code Search
        gh_queries = [
            (q_obj["kind"], q_obj["track"], q_obj["query"].replace("{month}", args.month))
            for q_obj in (FEED_CFG.get("ghQueries") or [])
            if q_obj.get("kind") and q_obj.get("track") and q_obj.get("query")
        ]
        raw_by_bucket: dict[tuple[str, str], tuple[str, list[str]]] = {}
        for idx, (kind, tr, q) in enumerate(gh_queries):
            if idx > 0:
                time.sleep(0.4)
            raw_by_bucket[(kind, tr)] = (q, gh_code_search(q, per_page=6))

        all_raw = list({u for _, lst in raw_by_bucket.values() for u in lst})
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
            q, rfs = raw_by_bucket.get(("x", tr), ("", []))
            bucket = []
            for rf in rfs:
                for u in re.findall(r"https://(?:x|twitter)\.com/[A-Za-z0-9_]+/status/\d+", raw_texts.get(rf, "")):
                    norm = u.replace("https://twitter.com/", "https://x.com/").rstrip("/")
                    if norm not in seen_x:
                        seen_x.add(norm)
                        bucket.append(norm)
            for u in bucket[:14]:
                x_cands.append((tr, u, "github_code_search", q))

        for tr in ("coding", "bio", "hardware"):
            q, rfs = raw_by_bucket.get(("wx", tr), ("", []))
            bucket = []
            for rf in rfs:
                for u in re.findall(r"https://mp\.weixin\.qq\.com/s/[A-Za-z0-9_-]{10,}", raw_texts.get(rf, "")):
                    norm = u.rstrip("/")
                    if norm not in seen_wx:
                        seen_wx.add(norm)
                        bucket.append(norm)
            for u in bucket[:16]:
                wx_cands.append((tr, u, "github_code_search", q))

    def cap_per_track(items: list[tuple[str, str, str, str]], limit: int = 20) -> list[tuple[str, str, str, str]]:
        counts_t: dict[str, int] = {}
        out_t: list[tuple[str, str, str, str]] = []
        for item in items:
            tr = item[0]
            if counts_t.get(tr, 0) < limit:
                counts_t[tr] = counts_t.get(tr, 0) + 1
                out_t.append(item)
        return out_t

    x_cands = cap_per_track(x_cands, 20)
    wx_cands = cap_per_track(wx_cands, 16)

    verified_x: dict[str, list[dict]] = {"coding": [], "bio": [], "hardware": []}
    verified_wx: dict[str, list[dict]] = {"coding": [], "bio": [], "hardware": []}
    rejected_log: list[dict] = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as ex:
        fx = {ex.submit(verify_x_post, u, cutoff): (tr, src, q) for tr, u, src, q in x_cands}
        fw = {ex.submit(verify_wechat_article, u, cutoff): (tr, src, q) for tr, u, src, q in wx_cands}

        for fut in concurrent.futures.as_completed(fx):
            tr, src, q = fx[fut]
            res = fut.result()
            if not res:
                continue
            blob = f"{res['text']} {res['author']} {res.get('handle', '')}"
            final_tr, kw_hits, ai_hits, rej = classify_track_with_provenance(
                blob,
                tr,
                url=res["url"],
                author=f"{res['author']} {res.get('handle', '')}",
                enforce_ai_anchor=True,
            )
            if not final_tr:
                if explicit_mode and rej == "no_track_keyword":
                    final_tr = tr
                else:
                    rejected_log.append({"url": res["url"], "title": res["text"][:80], "reason": rej, "query": q})
                    continue
            if len(verified_x[final_tr]) < args.max_per_track:
                res["track"] = final_tr
                res["discovery"] = {
                    "source": src,
                    "query": q,
                    "matchedKeywords": kw_hits,
                    "aiAnchors": ai_hits,
                    "discoveredAt": today_str,
                }
                verified_x[final_tr].append(res)

        for fut in concurrent.futures.as_completed(fw):
            tr, src, q = fw[fut]
            res = fut.result()
            if not res:
                continue
            blob = f"{res['title']} {res['desc']} {res['preview']}"
            final_tr, kw_hits, ai_hits, rej = classify_track_with_provenance(
                blob,
                tr,
                url=res["url"],
                author=res.get("author", ""),
                enforce_ai_anchor=True,
            )
            if not final_tr:
                if explicit_mode and rej == "no_track_keyword":
                    final_tr = tr
                else:
                    rejected_log.append({"url": res["url"], "title": res["title"][:80], "reason": rej, "query": q})
                    continue
            if len(verified_wx[final_tr]) < args.max_per_track:
                res["track"] = final_tr
                res["discovery"] = {
                    "source": src,
                    "query": q,
                    "matchedKeywords": kw_hits,
                    "aiAnchors": ai_hits,
                    "discoveredAt": today_str,
                }
                verified_wx[final_tr].append(res)

    for bucket in (verified_x, verified_wx):
        for tr in bucket:
            bucket[tr].sort(key=lambda it: it.get("publishDate", ""), reverse=True)

    result = {
        "date": today_str,
        "cutoff": cutoff,
        "configSource": str(CONFIG_PATH),
        "feedbackRulesSource": str(FEEDBACK_PATH),
        "x": verified_x,
        "wechat": verified_wx,
        "rejectedByQualityGate": rejected_log[:20],
    }
    text = json.dumps(result, ensure_ascii=False, indent=2)
    out_path = Path(args.out or DEFAULT_OUT)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(text, encoding="utf-8")
    counts = {
        "x": {k: len(v) for k, v in verified_x.items()},
        "wechat": {k: len(v) for k, v in verified_wx.items()},
        "rejected": len(rejected_log),
    }
    print("CONFIG:", str(CONFIG_PATH))
    print("FEEDBACK:", str(FEEDBACK_PATH))
    print("OUT_FILE:", str(out_path))
    print("DISCOVERY_DONE:", json.dumps(counts))


if __name__ == "__main__":
    main()
