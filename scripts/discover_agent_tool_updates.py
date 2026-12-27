#!/usr/bin/env python3
"""
Automated multi-channel feature-update & tutorial discovery for the 3 core AI Coding Agent tools:
  - Claude / Claude Code (Anthropic — incl. Explore, Meetings, Cowork, Auto Mode, CLI updates)
  - OpenAI Codex (CLI, Desktop App, Security, Presets/TUI/Voice)
  - Google Antigravity (IDE, CLI, ACP, Automations, Gemini 4 orchestration)

Channels covered & strictly live-verified (within freshnessMaxDays & >= minViews):
  1) Official Releases / Changelogs (GitHub Releases API + official changelog pages)
  2) YouTube tutorials (>= 10,000 views, exact datePublished verified from watch page)
  3) Bilibili tutorials (>= 10,000 views, exact BV + UP主 + pubdate verified via Bilibili API)
  4) WeChat official account articles (`mp.weixin.qq.com/s/...` verified via HTML create_time)

Reads configuration from `data/config.json` -> `agentToolWatch` and negative feedback from
`data/feedback-rules.json`, deduplicates against `data/plan.json`, and attaches structured
`discovery` provenance to every returned candidate.

Usage:
  python3 scripts/discover_agent_tool_updates.py --month 2026-12 --out /tmp/agent_tool_updates.json
"""
import argparse
import concurrent.futures
import datetime
import html as html_lib
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
PLAN_PATH = ROOT / "data" / "plan.json"
CONFIG_PATH = ROOT / "data" / "config.json"
FEEDBACK_PATH = ROOT / "data" / "feedback-rules.json"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"


def load_json(path: Path, default: dict) -> dict:
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            pass
    return default


def http_get(url: str, timeout: int = 10, extra_headers: dict | None = None) -> str:
    headers = {"User-Agent": UA, "Accept-Language": "en-US,en;q=0.9,zh-CN;q=0.8"}
    if extra_headers:
        headers.update(extra_headers)
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", errors="ignore")


def resolve_gh_bin() -> str:
    env_bin = os.environ.get("GH_BIN")
    if env_bin and Path(env_bin).exists():
        return env_bin
    for cand in ("/opt/homebrew/bin/gh", "/usr/local/bin/gh"):
        if Path(cand).exists():
            return cand
    return "gh"


def fetch_github_latest_releases(repo: str, limit: int = 3) -> list[dict]:
    if not repo:
        return []
    try:
        out = subprocess.check_output(
            [resolve_gh_bin(), "api", f"repos/{repo}/releases?per_page={limit}"],
            text=True,
            timeout=12,
            stderr=subprocess.DEVNULL,
        )
        items = json.loads(out)
        results = []
        for r in items:
            if not isinstance(r, dict) or r.get("draft"):
                continue
            pub = (r.get("published_at") or "")[:10]
            body = re.sub(r"\s+", " ", (r.get("body") or "")).strip()
            results.append({
                "tag": r.get("tag_name") or "",
                "name": (r.get("name") or r.get("tag_name") or "").strip(),
                "url": r.get("html_url") or "",
                "publishDate": pub,
                "excerpt": body[:360],
            })
        return results
    except Exception:
        return []


def search_youtube_ids(query: str, max_ids: int = 10) -> list[str]:
    try:
        u = "https://www.youtube.com/results?search_query=" + urllib.parse.quote(query)
        html = http_get(u, timeout=10)
        ids = []
        for vid in re.findall(r'"videoId":"([A-Za-z0-9_-]{11})"', html):
            if vid not in ids:
                ids.append(vid)
            if len(ids) >= max_ids:
                break
        return ids
    except Exception:
        return []


def verify_youtube_video(vid: str, cutoff: str, min_views: int) -> dict | None:
    url = f"https://www.youtube.com/watch?v={vid}"
    try:
        page = http_get(url, timeout=10)
        title_m = re.search(r'<meta\s+name="title"\s+content="([^"]+)"', page) or re.search(
            r'"title":"([^"]+)"', page
        )
        date_m = re.search(r'itemprop="datePublished"\s+content="(\d{4}-\d{2}-\d{2})', page) or re.search(
            r'"publishDate":"(\d{4}-\d{2}-\d{2})', page
        )
        views_m = re.search(r'"viewCount":"(\d+)"', page) or re.search(
            r'itemprop="interactionCount"\s+content="(\d+)"', page
        )
        author_m = re.search(r'"ownerChannelName":"([^"]+)"', page) or re.search(
            r'"author":"([^"]+)"', page
        )
        desc_m = re.search(r'<meta\s+name="description"\s+content="([^"]+)"', page)

        if not title_m or not date_m or not views_m:
            return None
        pub = date_m.group(1)
        views = int(views_m.group(1))
        if pub < cutoff or views < min_views:
            return None
        title = html_lib.unescape(title_m.group(1)).strip()
        channel = html_lib.unescape(author_m.group(1)).strip() if author_m else "YouTube"
        desc = html_lib.unescape(desc_m.group(1)).strip() if desc_m else ""
        if views >= 1_000_000:
            vlabel = f"{views / 1_000_000:.1f}M+ 播放"
        elif views >= 10_000:
            vlabel = f"{views / 10_000:.1f}万+ 播放"
        else:
            vlabel = f"{views:,} 播放"
        return {
            "url": url,
            "videoId": vid,
            "title": title,
            "channel": channel,
            "publishDate": pub,
            "views": views,
            "viewsLabel": vlabel,
            "desc": desc[:260],
        }
    except Exception:
        return None


def search_bilibili_videos(query: str, cutoff: str, min_views: int, limit: int = 8) -> list[dict]:
    results = []
    try:
        params = urllib.parse.urlencode({
            "search_type": "video",
            "keyword": query,
            "order": "click",
            "page": 1,
            "page_size": 15,
        })
        api = f"https://api.bilibili.com/x/web-interface/search/type?{params}"
        raw = http_get(
            api,
            timeout=10,
            extra_headers={
                "Referer": "https://search.bilibili.com/",
                "Cookie": "buvid3=AI-MASTERY-HUB-2026-COOKIE",
            },
        )
        data = json.loads(raw)
        items = (data.get("data") or {}).get("result") or []
        for it in items:
            bvid = (it.get("bvid") or "").strip()
            if not bvid:
                continue
            play = int(it.get("play") or 0)
            pub_ts = int(it.get("pubdate") or 0)
            if not pub_ts:
                continue
            pub = datetime.datetime.fromtimestamp(
                pub_ts, tz=datetime.timezone(datetime.timedelta(hours=8))
            ).strftime("%Y-%m-%d")
            if pub < cutoff or play < min_views:
                continue
            title = html_lib.unescape(re.sub(r"<[^>]+>", "", str(it.get("title") or ""))).strip()
            author = html_lib.unescape(str(it.get("author") or "")).strip()
            desc = html_lib.unescape(str(it.get("description") or "")).strip()
            if not title:
                continue
            vlabel = f"{play / 10_000:.1f}万播放" if play >= 10_000 else f"{play}播放"
            results.append({
                "url": f"https://www.bilibili.com/video/{bvid}/",
                "bvid": bvid,
                "title": title,
                "author": author,
                "publishDate": pub,
                "views": play,
                "viewsLabel": vlabel,
                "desc": desc[:240],
            })
            if len(results) >= limit:
                break
    except Exception:
        pass
    return results


def verify_bilibili_bvid(bvid: str, cutoff: str, min_views: int) -> dict | None:
    try:
        api = f"https://api.bilibili.com/x/web-interface/view?bvid={urllib.parse.quote(bvid)}"
        data = json.loads(http_get(api, timeout=8, extra_headers={"Referer": "https://www.bilibili.com/"}))
        if data.get("code") != 0:
            return None
        d = data.get("data") or {}
        play = int((d.get("stat") or {}).get("view") or 0)
        pub_ts = int(d.get("pubdate") or 0)
        if not pub_ts:
            return None
        pub = datetime.datetime.fromtimestamp(
            pub_ts, tz=datetime.timezone(datetime.timedelta(hours=8))
        ).strftime("%Y-%m-%d")
        if pub < cutoff or play < min_views:
            return None
        title = html_lib.unescape(str(d.get("title") or "")).strip()
        author = html_lib.unescape(str((d.get("owner") or {}).get("name") or "")).strip()
        desc = html_lib.unescape(str(d.get("desc") or "")).strip()
        vlabel = f"{play / 10_000:.1f}万播放" if play >= 10_000 else f"{play}播放"
        return {
            "url": f"https://www.bilibili.com/video/{bvid}/",
            "bvid": bvid,
            "title": title,
            "author": author,
            "publishDate": pub,
            "views": play,
            "viewsLabel": vlabel,
            "desc": desc[:240],
        }
    except Exception:
        return None


def gh_search_wechat_for_tool(query: str, cutoff: str, blocked_urls: set[str], existing_wx: set[str]) -> list[dict]:
    from scripts.discover_daily_feeds import verify_wechat_article

    try:
        out = subprocess.check_output(
            [resolve_gh_bin(), "api", "-X", "GET", "search/code", "-f", f"q={query}", "-f", "per_page=5"],
            text=True,
            timeout=12,
            stderr=subprocess.DEVNULL,
        )
        items = json.loads(out).get("items", [])
    except Exception:
        return []

    raw_urls = [
        it["html_url"].replace("https://github.com/", "https://raw.githubusercontent.com/").replace("/blob/", "/")
        for it in items
    ]
    wx_urls = []
    seen = set(existing_wx) | set(blocked_urls)
    for ru in raw_urls:
        try:
            txt = http_get(ru, timeout=8)
            for u in re.findall(r"https://mp\.weixin\.qq\.com/s/[A-Za-z0-9_-]{10,}", txt):
                nu = u.rstrip("/")
                if nu not in seen:
                    seen.add(nu)
                    wx_urls.append(nu)
        except Exception:
            continue

    verified = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        futs = {ex.submit(verify_wechat_article, u, cutoff): u for u in wx_urls[:12]}
        for fut in concurrent.futures.as_completed(futs):
            res = fut.result()
            if res:
                verified.append(res)
    return verified


def matches_tool_keywords(text: str, keywords: list[str]) -> list[str]:
    low = (text or "").lower()
    return [kw for kw in keywords if kw.lower() in low][:5]


def main():
    parser = argparse.ArgumentParser(description="Discover latest Claude/Codex/Antigravity feature tutorials across channels.")
    parser.add_argument("--month", default=datetime.date.today().strftime("%Y-%m"))
    parser.add_argument("--out", default="")
    parser.add_argument("--verify-yt", nargs="*", default=[], help="Explicit YouTube URLs/IDs to live-verify")
    parser.add_argument("--verify-bili", nargs="*", default=[], help="Explicit Bilibili BV IDs/URLs to live-verify")
    args = parser.parse_args()

    cfg = load_json(CONFIG_PATH, {})
    fb = load_json(FEEDBACK_PATH, {})
    plan = load_json(PLAN_PATH, {"resources": {}})
    watch = cfg.get("agentToolWatch") or {}
    tools = watch.get("tools") or []
    freshness_days = int((cfg.get("resources") or {}).get("freshnessMaxDays") or 183)
    min_yt_views = int(watch.get("minYoutubeViews") or 10000)
    min_bili_views = int(watch.get("minBilibiliViews") or 10000)
    max_per_ch = int(watch.get("maxPerChannel") or 4)

    today = datetime.date.today()
    today_str = today.strftime("%Y-%m-%d")
    cutoff = (today - datetime.timedelta(days=freshness_days)).strftime("%Y-%m-%d")

    blocked_urls = {str(u).split("#")[0].rstrip("/") for u in (fb.get("blockedUrls") or [])}
    existing_yt = {it["url"].rstrip("/") for it in plan.get("resources", {}).get("youtube", [])} | blocked_urls
    existing_bili = {it["url"].rstrip("/") for it in plan.get("resources", {}).get("bilibili", [])} | blocked_urls
    existing_wx = {it["url"].split("?")[0].rstrip("/") for it in plan.get("resources", {}).get("wechat", [])} | blocked_urls

    out_data = {
        "date": today_str,
        "cutoff": cutoff,
        "releases": {},
        "youtube": [],
        "bilibili": [],
        "wechat": [],
    }

    if args.verify_yt or args.verify_bili:
        for raw in args.verify_yt:
            m = re.search(r"(?:v=|youtu\.be/)?([A-Za-z0-9_-]{11})", raw)
            if m:
                res = verify_youtube_video(m.group(1), cutoff, min_yt_views)
                if res:
                    out_data["youtube"].append(res)
        for raw in args.verify_bili:
            m = re.search(r"(BV[A-Za-z0-9]{10})", raw)
            if m:
                res = verify_bilibili_bvid(m.group(1), cutoff, min_bili_views)
                if res:
                    out_data["bilibili"].append(res)
    else:
        seen_yt = set(existing_yt)
        seen_bili = set(existing_bili)
        yt_cands: list[tuple[dict, str, str]] = []

        for tool in tools:
            tid = tool["id"]
            if tool.get("githubRepo"):
                out_data["releases"][tid] = fetch_github_latest_releases(tool["githubRepo"], limit=3)

            # YouTube search IDs
            for q in tool.get("youtubeQueries") or []:
                for vid in search_youtube_ids(q, max_ids=8):
                    u = f"https://www.youtube.com/watch?v={vid}"
                    if u not in seen_yt:
                        seen_yt.add(u)
                        yt_cands.append((tool, vid, q))

            # Bilibili search
            for q in tool.get("bilibiliQueries") or []:
                for b in search_bilibili_videos(q, cutoff, min_bili_views, limit=5):
                    if b["url"] in seen_bili:
                        continue
                    hits = matches_tool_keywords(f"{b['title']} {b['desc']}", tool.get("keywords") or [])
                    if not hits:
                        continue
                    seen_bili.add(b["url"])
                    b["toolId"] = tid
                    b["toolName"] = tool["name"]
                    b["track"] = "coding"
                    b["discovery"] = {
                        "source": "bilibili_search",
                        "query": q,
                        "matchedKeywords": hits,
                        "discoveredAt": today_str,
                    }
                    out_data["bilibili"].append(b)
                time.sleep(0.3)

            # WeChat GitHub Code Search
            wx_q = (tool.get("wxGhQuery") or "").replace("{month}", args.month)
            if wx_q:
                time.sleep(0.5)
                for w in gh_search_wechat_for_tool(wx_q, cutoff, blocked_urls, existing_wx):
                    blob = f"{w['title']} {w['desc']} {w['preview']}"
                    hits = matches_tool_keywords(blob, tool.get("keywords") or [])
                    if not hits:
                        continue
                    existing_wx.add(w["url"].split("?")[0].rstrip("/"))
                    w["toolId"] = tid
                    w["toolName"] = tool["name"]
                    w["track"] = "coding"
                    w["discovery"] = {
                        "source": "github_code_search",
                        "query": wx_q,
                        "matchedKeywords": hits,
                        "discoveredAt": today_str,
                    }
                    out_data["wechat"].append(w)

        # Concurrently live-verify YouTube videos
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
            futs = {ex.submit(verify_youtube_video, vid, cutoff, min_yt_views): (tool, q) for tool, vid, q in yt_cands[:30]}
            for fut in concurrent.futures.as_completed(futs):
                tool, q = futs[fut]
                res = fut.result()
                if not res:
                    continue
                hits = matches_tool_keywords(f"{res['title']} {res['desc']} {res['channel']}", tool.get("keywords") or [])
                if not hits:
                    continue
                res["toolId"] = tool["id"]
                res["toolName"] = tool["name"]
                res["track"] = "coding"
                res["discovery"] = {
                    "source": "youtube_search",
                    "query": q,
                    "matchedKeywords": hits,
                    "discoveredAt": today_str,
                }
                out_data["youtube"].append(res)

        out_data["youtube"].sort(key=lambda x: (x.get("publishDate", ""), x.get("views", 0)), reverse=True)
        out_data["bilibili"].sort(key=lambda x: (x.get("publishDate", ""), x.get("views", 0)), reverse=True)
        out_data["wechat"].sort(key=lambda x: x.get("publishDate", ""), reverse=True)
        out_data["youtube"] = out_data["youtube"][: max_per_ch * 3]
        out_data["bilibili"] = out_data["bilibili"][: max_per_ch * 3]
        out_data["wechat"] = out_data["wechat"][: max_per_ch * 3]

    out_path = Path(args.out or watch.get("defaultOutputPath") or "/tmp/agent_tool_updates.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(out_data, ensure_ascii=False, indent=2), encoding="utf-8")
    summary = {
        "releases": {k: [r["tag"] for r in v[:2]] for k, v in out_data["releases"].items()},
        "youtube": len(out_data["youtube"]),
        "bilibili": len(out_data["bilibili"]),
        "wechat": len(out_data["wechat"]),
    }
    print("OUT_FILE:", str(out_path))
    print("AGENT_TOOL_DISCOVERY_DONE:", json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
