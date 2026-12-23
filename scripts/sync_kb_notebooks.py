#!/usr/bin/env python3
"""
Sync all 8 NotebookLM knowledge bases into per-notebook lazy-loaded files under data/kb/:
  - data/kb/index.json          (~8 KB, loaded on homepage for instant first paint)
  - data/kb/nb-1.json .. nb-8.json          (study guide + source metadata)
  - data/kb/nb-1-sources.json .. nb-8-sources.json  (full text + YouTube transcripts, lazy-loaded)

Supports:
  --full         Re-fetch all source contents from NotebookLM (one-time backfill)
  --incremental  Default: only fetch newly added source IDs not yet in nb-X-sources.json
  --notebooks    Optional comma-separated subset, e.g. NB-4,NB-8
"""
import argparse
import concurrent.futures
import datetime
import json
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
PLAN_PATH = ROOT / "data" / "plan.json"
LEGACY_KB_PATH = ROOT / "data" / "kb-docs.json"
KB_DIR = ROOT / "data" / "kb"
NLM_BIN = "/Users/harris/.local/bin/nlm"
MAX_CHARS_PER_SOURCE = 80000


def run_nlm_json(args: list[str], timeout: int = 25):
    proc = subprocess.run(
        [NLM_BIN, *args, "--json"],
        capture_output=True,
        text=True,
        timeout=timeout,
    )
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr.strip() or proc.stdout.strip() or f"nlm exited {proc.returncode}")
    return json.loads(proc.stdout)


def extract_youtube_id(url: str) -> str | None:
    if not url:
        return None
    m = re.search(r"(?:youtube\.com/watch\?[^#\s]*v=|youtu\.be/|youtube\.com/embed/)([A-Za-z0-9_-]{11})", url)
    return m.group(1) if m else None


def classify_source(title: str, url: str) -> tuple[str, str | None, str]:
    yt_id = extract_youtube_id(url)
    if yt_id:
        return "youtube", yt_id, "youtube.com"
    if url:
        dom = urlparse(url).netloc.replace("www.", "")
        if "mp.weixin.qq.com" in dom:
            return "wechat", None, dom
        return "web", None, dom
    if "mp.weixin.qq.com" in title or title.startswith("NB4_") or title.startswith("NB8_") or title.startswith("NB7_"):
        return "text", None, "NotebookLM 文本"
    return "text", None, "NotebookLM 文档"


def clean_source_text(text: str) -> str:
    if not text:
        return ""
    text = text.replace("\r\n", "\n").strip()
    if len(text) > MAX_CHARS_PER_SOURCE:
        text = (
            text[:MAX_CHARS_PER_SOURCE].rstrip()
            + "\n\n---\n*[注：原文较长，站内精读已截取前 80,000 字；可点击「查看原网页」或在 NotebookLM 中继续追问全文]*"
        )
    return text


def fetch_one_content(sid: str) -> tuple[str, str, int]:
    try:
        data = run_nlm_json(["source", "content", sid], timeout=25)
        raw = ""
        if isinstance(data, dict):
            raw = data.get("content") or data.get("text") or ""
            if isinstance(raw, dict):
                raw = raw.get("content") or raw.get("text") or ""
        elif isinstance(data, str):
            raw = data
        cleaned = clean_source_text(str(raw))
        return sid, cleaned, len(cleaned)
    except Exception:
        return sid, "", 0


def load_existing_guide(code: str, legacy_kb: dict) -> dict:
    nb_file = KB_DIR / f"{code.lower()}.json"
    if nb_file.exists():
        try:
            return json.loads(nb_file.read_text(encoding="utf-8"))
        except Exception:
            pass
    return legacy_kb.get("notebooks", {}).get(code, {})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--full", action="store_true", help="Re-fetch all source contents")
    parser.add_argument("--incremental", action="store_true", help="Only fetch missing source contents (default)")
    parser.add_argument("--notebooks", default="", help="Comma-separated notebook codes, e.g. NB-4,NB-8")
    parser.add_argument("--workers", type=int, default=8)
    args = parser.parse_args()

    KB_DIR.mkdir(parents=True, exist_ok=True)
    plan = json.loads(PLAN_PATH.read_text(encoding="utf-8"))
    legacy_kb = json.loads(LEGACY_KB_PATH.read_text(encoding="utf-8")) if LEGACY_KB_PATH.exists() else {}

    target_codes = (
        {c.strip().upper() for c in args.notebooks.split(",") if c.strip()}
        if args.notebooks
        else {nb["code"] for nb in plan["notebooks"]}
    )

    today = datetime.date.today().strftime("%Y-%m-%d")
    index_path = KB_DIR / "index.json"
    existing_index = json.loads(index_path.read_text(encoding="utf-8")) if index_path.exists() else {"notebooks": {}}
    index_notebooks = dict(existing_index.get("notebooks", {}))

    for nb_meta in plan["notebooks"]:
        code = nb_meta["code"]
        nb_id = nb_meta["id"]
        if code not in target_codes:
            continue

        guide = load_existing_guide(code, legacy_kb)
        src_file = KB_DIR / f"{code.lower()}-sources.json"
        existing_contents = {}
        if not args.full and src_file.exists():
            try:
                existing_contents = json.loads(src_file.read_text(encoding="utf-8")).get("contents", {})
            except Exception:
                existing_contents = {}

        # Fetch live source list from NotebookLM
        live_raw = run_nlm_json(["source", "list", nb_id], timeout=25)
        raw_list = live_raw if isinstance(live_raw, list) else live_raw.get("sources", [])

        # Filter out any failed raw-URL sources defensively
        valid_live = []
        for s in raw_list:
            sid = s.get("id") or s.get("source_id")
            title = str(s.get("title") or "").strip()
            url = str(s.get("url") or "").strip()
            if not sid or not title or title.startswith("http://") or title.startswith("https://"):
                continue
            valid_live.append({"id": sid, "title": title, "url": url})

        # Determine which source IDs need content fetching
        to_fetch = [s["id"] for s in valid_live if s["id"] not in existing_contents or not existing_contents[s["id"]].get("text")]
        print(f"[{code}] live valid={len(valid_live)}, cached={len(valid_live) - len(to_fetch)}, fetching={len(to_fetch)}", flush=True)

        fetched_map: dict[str, tuple[str, int]] = {}
        if to_fetch:
            with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
                futs = [ex.submit(fetch_one_content, sid) for sid in to_fetch]
                for fut in concurrent.futures.as_completed(futs):
                    sid, txt, clen = fut.result()
                    fetched_map[sid] = (txt, clen)

        new_sources_meta = []
        new_contents = {}
        yt_count = 0
        ft_count = 0

        for s in valid_live:
            sid = s["id"]
            title = s["title"]
            url = s["url"]
            kind, yt_id, domain = classify_source(title, url)
            if kind == "youtube":
                yt_count += 1

            prev_fmt = None
            if sid in fetched_map:
                text, clen = fetched_map[sid]
            else:
                prev = existing_contents.get(sid, {})
                text = prev.get("text", "")
                clen = len(text)
                prev_fmt = prev.get("format")

            # Extract embedded WeChat URL from text header if source was uploaded as .md file
            if not url and text:
                m_src = re.search(r"Source:\s*(https://\S+)", text[:400])
                if m_src:
                    url = m_src.group(1).strip()
                    kind, yt_id, domain = classify_source(title, url)

            has_content = clen >= 60
            if has_content:
                ft_count += 1
                entry_obj = {
                    "id": sid,
                    "title": title,
                    "url": url,
                    "domain": domain,
                    "kind": kind,
                    "youtubeId": yt_id,
                    "charCount": clen,
                    "text": text,
                }
                if prev_fmt:
                    entry_obj["format"] = prev_fmt
                new_contents[sid] = entry_obj

            est_mins = max(1, round(clen / 1800)) if has_content else 0
            new_sources_meta.append({
                "id": sid,
                "title": title,
                "url": url,
                "domain": domain,
                "kind": kind,
                "youtubeId": yt_id,
                "hasContent": has_content,
                "charCount": clen,
                "readingMinutes": est_mins,
            })

        # Write per-notebook guide + source metadata file
        nb_doc = {
            "code": code,
            "id": nb_id,
            "track": nb_meta.get("track") or guide.get("track") or "coding",
            "readingMinutes": guide.get("readingMinutes", 25),
            "infographicPath": guide.get("infographicPath", ""),
            "tldr": guide.get("tldr", ""),
            "architectureDiagram": guide.get("architectureDiagram", ""),
            "sections": guide.get("sections", []),
            "handsOnLab": guide.get("handsOnLab"),
            "selfCheck": guide.get("selfCheck", []),
            "studioArtifacts": guide.get("studioArtifacts", []),
            "sourceCount": len(new_sources_meta),
            "fullTextCount": ft_count,
            "youtubeCount": yt_count,
            "lastSynced": today,
            "sources": new_sources_meta,
        }
        (KB_DIR / f"{code.lower()}.json").write_text(
            json.dumps(nb_doc, ensure_ascii=False, indent=2), encoding="utf-8"
        )

        # Write per-notebook lazy-loaded full-text sources file
        src_payload = {
            "code": code,
            "lastSynced": today,
            "count": len(new_contents),
            "contents": new_contents,
        }
        src_file.write_text(
            json.dumps(src_payload, ensure_ascii=False), encoding="utf-8"
        )

        zh_file = KB_DIR / f"{code.lower()}-zh.json"
        zh_count = 0
        if zh_file.exists():
            try:
                zh_count = len(json.loads(zh_file.read_text(encoding="utf-8")).get("items", {}))
            except Exception:
                zh_count = 0

        index_notebooks[code] = {
            "code": code,
            "id": nb_id,
            "track": nb_doc["track"],
            "sourceCount": len(new_sources_meta),
            "fullTextCount": ft_count,
            "youtubeCount": yt_count,
            "zhCount": zh_count,
            "readingMinutes": nb_doc["readingMinutes"],
            "infographicPath": nb_doc["infographicPath"],
            "lastSynced": today,
        }
        nb_meta["sources"] = len(new_sources_meta)
        print(f"  -> Saved {code.lower()}.json & {code.lower()}-sources.json ({ft_count}/{len(new_sources_meta)} full-text, {yt_count} YouTube, {zh_count} ZH, {src_file.stat().st_size/1024:.0f} KB)", flush=True)

    for c_key, c_meta in index_notebooks.items():
        if "zhCount" not in c_meta:
            zf = KB_DIR / f"{c_key.lower()}-zh.json"
            c_meta["zhCount"] = len(json.loads(zf.read_text(encoding="utf-8")).get("items", {})) if zf.exists() else 0

    total_sources = sum(v.get("sourceCount", 0) for v in index_notebooks.values())
    total_ft = sum(v.get("fullTextCount", 0) for v in index_notebooks.values())
    total_yt = sum(v.get("youtubeCount", 0) for v in index_notebooks.values())
    total_zh = sum(v.get("zhCount", 0) for v in index_notebooks.values())

    index_payload = {
        "lastSynced": today,
        "totalNotebooks": len(index_notebooks),
        "totalSources": total_sources,
        "totalFullTextSources": total_ft,
        "totalYoutubeSources": total_yt,
        "totalZhSources": total_zh,
        "notebooks": index_notebooks,
    }
    index_path.write_text(json.dumps(index_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    plan["meta"]["totalSources"] = total_sources
    PLAN_PATH.write_text(json.dumps(plan, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nALL DONE: {total_sources} valid sources ({total_ft} full-text, {total_yt} YouTube) synced across {len(index_notebooks)} per-notebook files.")


if __name__ == "__main__":
    main()
