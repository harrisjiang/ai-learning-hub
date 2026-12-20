#!/usr/bin/env python3
"""
Check whether yesterday's (latest brief's) 3 daily mission tasks (input40, practice60, review20)
were all completed by reading the user's GitHub Private Gist cloud sync file (via `gh api`)
and falling back to local progress.json.

Outputs a JSON decision object for Daily AI Learning Coach:
  - advance_next_topic: bool (True ONLY when all 3 tasks of latest brief are done)
  - prev_date: str
  - completed_slots: list[str]
  - remaining_slots: list[str]
  - source: "github_gist" | "local_progress"
"""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DAILY_PATH = ROOT / "data" / "daily-updates.json"
PROGRESS_PATH = ROOT / "progress.json"
SLOTS = ["input40", "practice60", "review20"]


def load_cloud_progress() -> tuple[dict | None, str]:
    try:
        out = subprocess.check_output(
            ["gh", "api", "gists?per_page=100"],
            text=True,
            timeout=12,
            stderr=subprocess.DEVNULL,
        )
        gists = json.loads(out)
        # Prefer newest updated Private Gist containing ai-learning-hub-progress-*.json
        candidates = []
        for g in gists:
            files = g.get("files") or {}
            for fname in files:
                if fname.startswith("ai-learning-hub-progress-") and fname.endswith(".json"):
                    candidates.append((g.get("updated_at") or "", g["id"], fname))
        if not candidates:
            return None, "no_gist_found"
        candidates.sort(reverse=True)
        _, gid, fname = candidates[0]
        detail_out = subprocess.check_output(
            ["gh", "api", f"gists/{gid}"],
            text=True,
            timeout=12,
            stderr=subprocess.DEVNULL,
        )
        detail = json.loads(detail_out)
        content = detail["files"][fname].get("content") or ""
        return json.loads(content), f"github_gist:{gid}:{fname}"
    except Exception as e:
        return None, f"gist_unavailable:{e}"


def main():
    daily = json.loads(DAILY_PATH.read_text(encoding="utf-8"))
    progress = json.loads(PROGRESS_PATH.read_text(encoding="utf-8"))
    entries = daily.get("entries") or []
    prev_entry = entries[0] if entries else None
    prev_date = prev_entry.get("date") if prev_entry else ""
    prev_day_num = prev_entry.get("dayNumber", progress.get("current_day", 1)) if prev_entry else progress.get("current_day", 1)
    prev_nb = prev_entry.get("focusNotebook", "NB-1") if prev_entry else "NB-1"

    cloud, cloud_info = load_cloud_progress()
    if cloud and prev_date:
        m_done = (cloud.get("missions_done") or {}).get(prev_date) or {}
        completed = [s for s in SLOTS if bool(m_done.get(s))]
        remaining = [s for s in SLOTS if not bool(m_done.get(s))]
        day_rec = (cloud.get("daily_records") or {}).get(prev_date) or {}
        day_mins = sum(int(it.get("minutes") or 0) for it in (day_rec.get("items") or []))
        advance = len(remaining) == 0
        result = {
            "source": "github_gist",
            "source_detail": cloud_info,
            "prev_date": prev_date,
            "prev_day_number": prev_day_num,
            "prev_focus_notebook": prev_nb,
            "completed_slots": completed,
            "remaining_slots": remaining,
            "prev_day_logged_minutes": day_mins,
            "advance_next_topic": advance,
            "next_day_number": prev_day_num + 1 if advance else prev_day_num,
            "policy": (
                "All 3 missions completed — advance to next topic."
                if advance
                else f"Incomplete previous missions ({', '.join(remaining)}) — HOLD on current topic ({prev_nb}) and carry forward unfinished tasks."
            ),
        }
    else:
        completed_days = set(progress.get("completed_days") or [])
        advance = bool(prev_date and prev_date in completed_days)
        result = {
            "source": "local_progress",
            "source_detail": cloud_info,
            "prev_date": prev_date,
            "prev_day_number": prev_day_num,
            "prev_focus_notebook": prev_nb,
            "completed_slots": SLOTS if advance else [],
            "remaining_slots": [] if advance else SLOTS,
            "prev_day_logged_minutes": 0,
            "advance_next_topic": advance,
            "next_day_number": prev_day_num + 1 if advance else prev_day_num,
            "policy": (
                "Marked complete in local progress.json — advance to next topic."
                if advance
                else f"Previous day ({prev_date}) not confirmed complete (cloud Gist: {cloud_info}) — HOLD on current topic ({prev_nb}), do NOT force-jump."
            ),
        }

    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
