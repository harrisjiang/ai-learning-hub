#!/usr/bin/env python3
"""
Check whether a specific user's previous daily mission tasks (input40, practice60, review20)
were all completed by reading that user's GitHub Private Gist cloud sync file:
  ai-learning-hub-progress-<user_id>.json
and falling back to data/users/<user_id>/progress.json (or legacy root progress.json).

Usage:
  python3 scripts/check_yesterday_progress.py --user harris

Outputs a JSON decision object:
  - user_id: str
  - gist_filename: str
  - advance_next_topic: bool
  - prev_date: str
  - completed_days: list[str]
  - completed_slots: list[str]
  - remaining_slots: list[str]
  - next_day_number: int
  - source: "github_gist" | "local_progress"
"""
import argparse
import json
import os
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHARED_DAILY_PATH = ROOT / "data" / "daily-updates.json"
LEGACY_PROGRESS_PATH = ROOT / "progress.json"
USERS_DIR = ROOT / "data" / "users"
SLOTS = ["input40", "practice60", "review20"]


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


def load_cloud_progress(user_id: str) -> tuple[dict | None, str]:
    target_filename = f"ai-learning-hub-progress-{user_id}.json"
    gh_bin = resolve_gh_bin()
    try:
        out = subprocess.check_output(
            [gh_bin, "api", "gists?per_page=100"],
            text=True,
            timeout=12,
            stderr=subprocess.DEVNULL,
        )
        gists = json.loads(out)
        candidates = []
        for g in gists:
            files = g.get("files") or {}
            if target_filename in files:
                candidates.append((g.get("updated_at") or "", g["id"], target_filename))
        if not candidates:
            return None, f"no_gist_found:{target_filename}"
        candidates.sort(reverse=True)
        _, gid, fname = candidates[0]
        detail_out = subprocess.check_output(
            [gh_bin, "api", f"gists/{gid}"],
            text=True,
            timeout=12,
            stderr=subprocess.DEVNULL,
        )
        detail = json.loads(detail_out)
        content = detail["files"][fname].get("content") or ""
        return json.loads(content), f"github_gist:{gid}:{fname}"
    except Exception as e:
        return None, f"gist_unavailable:{e}"


def derive_completed_days(cloud: dict) -> list[str]:
    done_dates = set(cloud.get("completed_days") or [])
    for d, slot_map in (cloud.get("missions_done") or {}).items():
        if isinstance(slot_map, dict) and all(bool(slot_map.get(s)) for s in SLOTS):
            done_dates.add(d)
    return sorted(done_dates)


def main():
    parser = argparse.ArgumentParser(description="Check per-user completion progress from GitHub Private Gist or local user dir.")
    parser.add_argument("--user", default="harris", help="User ID (matches ai-learning-hub-progress-<user>.json)")
    args = parser.parse_args()

    user_id = normalize_user_id(args.user)
    user_dir = USERS_DIR / user_id
    user_daily_path = user_dir / "daily-updates.json"
    user_progress_path = user_dir / "progress.json"

    daily_path = user_daily_path if user_daily_path.exists() else SHARED_DAILY_PATH
    progress_path = user_progress_path if user_progress_path.exists() else LEGACY_PROGRESS_PATH

    daily = json.loads(daily_path.read_text(encoding="utf-8")) if daily_path.exists() else {"entries": []}
    progress = json.loads(progress_path.read_text(encoding="utf-8")) if progress_path.exists() else {"current_day": 1, "completed_days": []}
    entries = daily.get("entries") or []
    prev_entry = entries[0] if entries else None
    prev_date = prev_entry.get("date") if prev_entry else ""
    prev_day_num = prev_entry.get("dayNumber", progress.get("current_day", 1)) if prev_entry else progress.get("current_day", 1)
    prev_nb = prev_entry.get("focusNotebook", "NB-1") if prev_entry else "NB-1"

    cloud, cloud_info = load_cloud_progress(user_id)
    if cloud and prev_date:
        m_done = (cloud.get("missions_done") or {}).get(prev_date) or {}
        completed = [s for s in SLOTS if bool(m_done.get(s))]
        remaining = [s for s in SLOTS if not bool(m_done.get(s))]
        day_rec = (cloud.get("daily_records") or {}).get(prev_date) or {}
        day_mins = sum(int(it.get("minutes") or 0) for it in (day_rec.get("items") or []))
        completed_days = derive_completed_days(cloud)
        advance = len(remaining) == 0
        next_day_num = len(completed_days) + 1
        result = {
            "user_id": user_id,
            "gist_filename": f"ai-learning-hub-progress-{user_id}.json",
            "source": "github_gist",
            "source_detail": cloud_info,
            "prev_date": prev_date,
            "prev_day_number": prev_day_num,
            "prev_focus_notebook": prev_nb,
            "completed_days": completed_days,
            "completed_slots": completed,
            "remaining_slots": remaining,
            "prev_day_logged_minutes": day_mins,
            "advance_next_topic": advance,
            "next_day_number": next_day_num,
            "policy": (
                f"User '{user_id}' completed all 3 missions on {prev_date} — advance to Day {next_day_num}."
                if advance
                else f"User '{user_id}' has incomplete missions on {prev_date} ({', '.join(remaining)}) — HOLD on Day {prev_day_num}."
            ),
        }
    else:
        completed_days = sorted(set(progress.get("completed_days") or []))
        advance = bool(prev_date and prev_date in completed_days)
        next_day_num = len(completed_days) + 1
        result = {
            "user_id": user_id,
            "gist_filename": f"ai-learning-hub-progress-{user_id}.json",
            "source": "local_progress",
            "source_detail": cloud_info,
            "prev_date": prev_date,
            "prev_day_number": prev_day_num,
            "prev_focus_notebook": prev_nb,
            "completed_days": completed_days,
            "completed_slots": SLOTS if advance else [],
            "remaining_slots": [] if advance else SLOTS,
            "prev_day_logged_minutes": 0,
            "advance_next_topic": advance,
            "next_day_number": next_day_num,
            "policy": (
                f"User '{user_id}' marked complete in {progress_path.relative_to(ROOT)} — advance to Day {next_day_num}."
                if advance
                else f"User '{user_id}' previous day ({prev_date}) not confirmed complete ({cloud_info}) — HOLD on Day {prev_day_num}."
            ),
        }

    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
