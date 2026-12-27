#!/usr/bin/env python3
"""
Sync per-user progress & personalized daily-updates under:
  data/users/<user_id>/progress.json
  data/users/<user_id>/daily-updates.json

Combines:
  - Shared daily intel news from data/daily-updates.json
  - Shared static curriculum (Day 1 -> Day N) from data/curriculum/days.json
  - Per-user completed_days from GitHub Private Gist (ai-learning-hub-progress-<user_id>.json)
    or local data/users/<user_id>/progress.json

Zero extra AI calls required per user!

Usage:
  python3 scripts/sync_user_workspace.py --user harris
  python3 scripts/sync_user_workspace.py --all
"""
import argparse
import datetime
import json
import os
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHARED_DAILY_PATH = ROOT / "data" / "daily-updates.json"
CURRICULUM_PATH = ROOT / "data" / "curriculum" / "days.json"
USERS_DIR = ROOT / "data" / "users"
LEGACY_PROGRESS_PATH = ROOT / "progress.json"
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


def sync_one_user(user_id: str, shared_daily: dict, curriculum_by_day: dict[int, dict]) -> None:
    uid = normalize_user_id(user_id)
    user_dir = USERS_DIR / uid
    user_dir.mkdir(parents=True, exist_ok=True)
    prog_path = user_dir / "progress.json"
    daily_path = user_dir / "daily-updates.json"

    # Load existing user progress (or migrate legacy root progress.json for harris)
    if prog_path.exists():
        prog = json.loads(prog_path.read_text(encoding="utf-8"))
    elif uid == "harris" and LEGACY_PROGRESS_PATH.exists():
        prog = json.loads(LEGACY_PROGRESS_PATH.read_text(encoding="utf-8"))
    else:
        prog = {
            "user_id": uid,
            "mode": "continuous",
            "pace_mode": "continuous_atomic_with_systematic_courses",
            "plan_start_date": shared_daily.get("latestDate") or datetime.date.today().strftime("%Y-%m-%d"),
            "daily_hours": 2,
            "current_day": 1,
            "completed_days": [],
            "day_lesson_map": {},
        }

    prog["user_id"] = uid
    prog["gist_filename"] = f"ai-learning-hub-progress-{uid}.json"
    completed_days = set(prog.get("completed_days") or [])
    day_lesson_map: dict[str, int] = {str(k): int(v) for k, v in (prog.get("day_lesson_map") or {}).items()}

    # Merge cloud Gist progress if available
    cloud = fetch_user_gist(uid)
    if cloud:
        for d in cloud.get("completed_days") or []:
            completed_days.add(d)
        for d, slot_map in (cloud.get("missions_done") or {}).items():
            if isinstance(slot_map, dict) and all(bool(slot_map.get(s)) for s in SLOTS):
                completed_days.add(d)
        for d, dn in (cloud.get("day_lesson_map") or {}).items():
            if isinstance(dn, int) and dn >= 1:
                day_lesson_map[str(d)] = dn

    sorted_completed = sorted(completed_days)
    latest_date = shared_daily.get("latestDate") or datetime.date.today().strftime("%Y-%m-%d")

    # Preserve existing per-user daily entries map
    existing_user_entries = {}
    if daily_path.exists():
        try:
            for e in json.loads(daily_path.read_text(encoding="utf-8")).get("entries") or []:
                existing_user_entries[e["date"]] = e
        except Exception:
            pass

    # For harris initial migration, preserve exact historical dayNumber assignments from shared_daily
    shared_entries = shared_daily.get("entries") or []
    max_curriculum_day = max(curriculum_by_day.keys()) if curriculum_by_day else 1

    # Assign dayNumber for latest_date based on completed days strictly before latest_date
    completed_before_latest = [d for d in sorted_completed if d < latest_date]
    target_day_for_latest = min(max_curriculum_day, len(completed_before_latest) + 1)
    day_lesson_map[latest_date] = target_day_for_latest

    # Ensure every completed historical date has a sequential dayNumber if not yet mapped
    for idx, d in enumerate(sorted_completed, 1):
        if d not in day_lesson_map:
            day_lesson_map[d] = min(max_curriculum_day, idx)

    user_entries = []
    for se in shared_entries:
        d = se["date"]
        if d == latest_date:
            dn = target_day_for_latest
        elif d in day_lesson_map:
            dn = day_lesson_map[d]
        elif d in existing_user_entries and existing_user_entries[d].get("dayNumber"):
            dn = int(existing_user_entries[d]["dayNumber"])
        elif uid == "harris" and se.get("dayNumber"):
            dn = int(se["dayNumber"])
        else:
            # Skip dates before this user started
            if d < prog.get("plan_start_date", latest_date):
                continue
            dn = min(max_curriculum_day, len([x for x in sorted_completed if x < d]) + 1)

        lesson = curriculum_by_day.get(dn)
        if lesson:
            merged_entry = {
                "date": d,
                "dayNumber": lesson["dayNumber"],
                "courseId": lesson.get("courseId", ""),
                "lessonNumber": lesson.get("lessonNumber", lesson["dayNumber"]),
                "badge": lesson["badge"],
                "headline": f"{lesson['headline']} · 3 赛道前沿速递",
                "focusNotebook": lesson["focusNotebook"],
                "focusTrack": lesson["focusTrack"],
                "mission": lesson["mission"],
                "missionLinks": lesson["missionLinks"],
                "news": se.get("news", []),
                "studyTips": lesson["studyTips"],
                "practicePlaybook": lesson["practicePlaybook"],
                "reviewGuide": lesson.get("reviewGuide"),
            }
        else:
            merged_entry = {**se, "dayNumber": dn}
        user_entries.append(merged_entry)

    prog["completed_days"] = sorted_completed
    prog["current_day"] = target_day_for_latest
    prog["day_lesson_map"] = dict(sorted(day_lesson_map.items()))
    prog["last_daily_brief_date"] = latest_date
    prog["curriculum_total_days"] = len(curriculum_by_day)

    prog_path.write_text(json.dumps(prog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    daily_payload = {
        "user_id": uid,
        "lastUpdated": shared_daily.get("lastUpdated"),
        "latestDate": latest_date,
        "entries": user_entries,
    }
    daily_path.write_text(json.dumps(daily_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Synced user '{uid}': current_day=Day {target_day_for_latest}, completed_days={len(sorted_completed)}, entries={len(user_entries)}")


def main():
    parser = argparse.ArgumentParser(description="Sync per-user progress.json and daily-updates.json.")
    parser.add_argument("--user", default="", help="Single user ID to sync (e.g. harris)")
    parser.add_argument("--all", action="store_true", help="Sync all existing directories under data/users/ (plus harris)")
    args = parser.parse_args()

    shared_daily = json.loads(SHARED_DAILY_PATH.read_text(encoding="utf-8"))
    curriculum_by_day = {}
    if CURRICULUM_PATH.exists():
        c_data = json.loads(CURRICULUM_PATH.read_text(encoding="utf-8"))
        for item in c_data.get("days") or []:
            curriculum_by_day[int(item["dayNumber"])] = item

    users = []
    if args.user:
        users.append(args.user)
    if args.all or not args.user:
        users.append("harris")
        if USERS_DIR.exists():
            for child in sorted(USERS_DIR.iterdir()):
                if child.is_dir():
                    users.append(child.name)

    seen = set()
    for u in users:
        nu = normalize_user_id(u)
        if nu not in seen:
            seen.add(nu)
            sync_one_user(nu, shared_daily, curriculum_by_day)


if __name__ == "__main__":
    main()
