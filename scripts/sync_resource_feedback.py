#!/usr/bin/env python3
"""
Sync user `disliked_resources` feedback from GitHub Private Gist
(`ai-learning-hub-progress-<user_id>.json`) into shared `data/feedback-rules.json`
so future daily feed discovery (`discover_daily_feeds.py` & Daily AI Learning Coach)
automatically avoids disliked URLs, blocked authors/domains, and negative keywords.

Usage:
  python3 scripts/sync_resource_feedback.py --user harris
  python3 scripts/sync_resource_feedback.py --user harris --prune-plan
"""
import argparse
import datetime
import json
import os
import re
import subprocess
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FEEDBACK_PATH = ROOT / "data" / "feedback-rules.json"
PLAN_PATH = ROOT / "data" / "plan.json"


def normalize_user_id(raw: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "-", (raw or "harris").strip().lower()).strip("-")
    return cleaned or "harris"


def resolve_gh_bin() -> str:
    env_bin = os.environ.get("GH_BIN")
    if env_bin and Path(env_bin).exists():
        return env_bin
    for cand in ("/opt/homebrew/bin/gh", "/usr/local/bin/gh"):
        if Path(cand).exists():
            return cand
    return "gh"


def fetch_user_gist(user_id: str) -> dict | None:
    target_filename = f"ai-learning-hub-progress-{user_id}.json"
    gh_bin = resolve_gh_bin()
    try:
        out = subprocess.check_output(
            [gh_bin, "api", "gists?per_page=100"], text=True, timeout=12, stderr=subprocess.DEVNULL
        )
        gists = json.loads(out)
        matches = [
            (g.get("updated_at") or "", g["id"])
            for g in gists
            if target_filename in (g.get("files") or {})
        ]
        if not matches:
            return None
        matches.sort(reverse=True)
        gid = matches[0][1]
        detail = json.loads(
            subprocess.check_output([gh_bin, "api", f"gists/{gid}"], text=True, timeout=12, stderr=subprocess.DEVNULL)
        )
        return json.loads(detail["files"][target_filename].get("content") or "{}")
    except Exception:
        return None


def main():
    parser = argparse.ArgumentParser(description="Merge user dislike feedback from Gist into data/feedback-rules.json.")
    parser.add_argument("--user", default="harris", help="User ID whose Private Gist holds disliked_resources")
    parser.add_argument("--prune-plan", action="store_true", help="Remove blocked URLs from data/plan.json")
    args = parser.parse_args()

    uid = normalize_user_id(args.user)
    rules = json.loads(FEEDBACK_PATH.read_text(encoding="utf-8")) if FEEDBACK_PATH.exists() else {
        "schemaVersion": 1,
        "updatedAt": datetime.date.today().strftime("%Y-%m-%d"),
        "blockedUrls": [],
        "blockedAuthors": [],
        "blockedDomains": [],
        "negativeKeywordsByTrack": {"global": [], "coding": [], "bio": [], "hardware": []},
        "recentDislikes": [],
    }

    cloud = fetch_user_gist(uid)
    dislikes = (cloud or {}).get("disliked_resources") or {}
    if not isinstance(dislikes, dict):
        dislikes = {}

    blocked_urls = set(rules.get("blockedUrls") or [])
    blocked_authors = set(rules.get("blockedAuthors") or [])
    blocked_domains = set(rules.get("blockedDomains") or [])
    neg_by_track = {
        k: list(v or [])
        for k, v in (rules.get("negativeKeywordsByTrack") or {"global": [], "coding": [], "bio": [], "hardware": []}).items()
    }
    for k in ("global", "coding", "bio", "hardware"):
        neg_by_track.setdefault(k, [])

    recent_map = {str(it.get("url") or ""): it for it in (rules.get("recentDislikes") or []) if it.get("url")}
    added_count = 0

    for _, item in dislikes.items():
        if not isinstance(item, dict):
            continue
        url = str(item.get("url") or "").split("#")[0].rstrip("/")
        if not url:
            continue
        if url not in blocked_urls:
            blocked_urls.add(url)
            added_count += 1

        reasons = [str(r) for r in (item.get("reasons") or [])]
        track = str(item.get("track") or "global")
        if track not in neg_by_track:
            track = "global"

        if "bad_source_account" in reasons:
            author = str(item.get("author") or "").strip()
            if author and author not in {"微信公众号", "YouTube", "Bilibili"}:
                blocked_authors.add(author)
            dom = urllib.parse.urlparse(url).netloc.lower()
            if dom and dom not in {"mp.weixin.qq.com", "x.com", "twitter.com", "www.youtube.com", "youtu.be", "www.bilibili.com", "github.com"}:
                blocked_domains.add(dom)

        for kw in (item.get("excludeKeywords") or []):
            clean_kw = str(kw).strip()
            if len(clean_kw) >= 2 and clean_kw not in neg_by_track[track]:
                neg_by_track[track].append(clean_kw)

        recent_map[url] = {
            "url": url,
            "title": str(item.get("title") or "")[:120],
            "platform": str(item.get("platform") or ""),
            "track": str(item.get("track") or ""),
            "author": str(item.get("author") or ""),
            "reasons": reasons,
            "excludeKeywords": [str(k).strip() for k in (item.get("excludeKeywords") or []) if str(k).strip()],
            "note": str(item.get("note") or "")[:240],
            "discovery": item.get("discovery") or None,
            "dislikedAt": str(item.get("dislikedAt") or datetime.datetime.now(datetime.timezone.utc).isoformat()),
        }

    recent_list = sorted(recent_map.values(), key=lambda x: str(x.get("dislikedAt") or ""), reverse=True)[:50]
    rules["updatedAt"] = datetime.date.today().strftime("%Y-%m-%d")
    rules["blockedUrls"] = sorted(blocked_urls)
    rules["blockedAuthors"] = sorted(blocked_authors)
    rules["blockedDomains"] = sorted(blocked_domains)
    rules["negativeKeywordsByTrack"] = neg_by_track
    rules["recentDislikes"] = recent_list
    FEEDBACK_PATH.write_text(json.dumps(rules, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    pruned = 0
    if args.prune_plan and blocked_urls and PLAN_PATH.exists():
        plan = json.loads(PLAN_PATH.read_text(encoding="utf-8"))
        norm_blocked = {u.split("?")[0].rstrip("/") for u in blocked_urls} | blocked_urls
        for ch in ("youtube", "bilibili", "blogs", "x", "wechat"):
            arr = plan["resources"].get(ch) or []
            kept = []
            for it in arr:
                u = str(it.get("url") or "").split("#")[0].rstrip("/")
                if u in norm_blocked or u.split("?")[0] in norm_blocked:
                    pruned += 1
                else:
                    kept.append(it)
            plan["resources"][ch] = kept
        if pruned:
            PLAN_PATH.write_text(json.dumps(plan, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(
        json.dumps(
            {
                "user": uid,
                "gist_found": cloud is not None,
                "gist_dislikes_count": len(dislikes),
                "newly_blocked_urls": added_count,
                "total_blocked_urls": len(blocked_urls),
                "total_blocked_authors": len(blocked_authors),
                "pruned_from_plan": pruned,
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
