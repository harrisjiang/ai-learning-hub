#!/usr/bin/env python3
"""
Fetch lossless, native-structure English Markdown directly from original course URLs
(HTML <article>/<main> DOM -> clean Markdown, or raw README.md for GitHub repos, or
direct .md for LangChain/docs URLs) and update `data/kb/nb-*-sources.json` so the
In-App KB Reader's English & Bilingual views match the original webpage layout 1:1.

Zero third-party dependencies required (uses Python stdlib html.parser + urllib).
"""
import concurrent.futures
import json
import pathlib
import re
import urllib.parse
import urllib.request
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
KB_DIR = ROOT / "data" / "kb"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

ALWAYS_SKIP_TAGS = {"script", "style", "noscript", "svg", "nav", "footer", "aside", "form", "button", "input", "iframe"}
SKIP_CLASS_RE = re.compile(
    r"(?:^|[\s_-])(?:nav|navbar|site-header|top-header|footer|breadcrumb|share|social|sidebar|toc-mobile|popup|modal|newsletter|subscribe|cookie|banner|assistant|chat-widget|author-bio-card|related-posts|prev-next|series-nav|copy-btn)(?:$|[\s_-])",
    re.I,
)
BLOCK_BREAK_TAGS = {"div", "section", "p", "figure", "figcaption", "dt", "dd"}


def http_get(url: str, timeout: int = 15) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,text/markdown,text/plain,*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", errors="ignore")


class ArticleMarkdownParser(HTMLParser):
    """DOM-aware HTML -> Markdown converter focusing on <article> or <main>."""

    def __init__(self, base_url: str, target_tag: str | None = None):
        super().__init__(convert_charrefs=True)
        self.base_url = base_url
        self.target_tag = target_tag  # 'article' or 'main' or None
        self.in_target = target_tag is None
        self.target_depth = 0
        self.skip_depth = 0
        self.tag_stack: list[str] = []
        self.out: list[str] = []
        self.in_pre = False
        self.pre_lang = ""
        self.pre_buf: list[str] = []
        self.in_code_inline = False
        self.link_stack: list[tuple[str, list[str]]] = []
        self.list_stack: list[tuple[str, int]] = []
        self.in_blockquote = False
        self.in_table = False
        self.table_rows: list[list[str]] = []
        self.cur_row: list[str] = []
        self.cur_cell: list[str] | None = None
        self.heading_buf: list[str] | None = None
        self.heading_level = 0

    def _emit(self, text: str):
        if self.in_pre:
            self.pre_buf.append(text)
            return
        if self.link_stack:
            self.link_stack[-1][1].append(text)
            return
        if self.cur_cell is not None:
            self.cur_cell.append(text)
            return
        if self.heading_buf is not None:
            self.heading_buf.append(text)
            return
        self.out.append(text)

    def _should_skip(self, tag: str, attrs_dict: dict[str, str]) -> bool:
        if tag in ALWAYS_SKIP_TAGS:
            return True
        # Skip page-level <header> only when NOT inside <article> or <main>
        if tag == "header" and self.target_tag is None:
            return True
        if attrs_dict.get("aria-hidden") == "true" or "hidden" in attrs_dict:
            return True
        role = (attrs_dict.get("role") or "").lower()
        if role in {"navigation", "banner", "contentinfo", "search", "dialog"}:
            return True
        cls_id = f"{attrs_dict.get('class', '')} {attrs_dict.get('id', '')}"
        if cls_id.strip() and SKIP_CLASS_RE.search(cls_id):
            if tag not in {"article", "main", "body", "html"}:
                return True
        return False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]):
        tag = tag.lower()
        ad = {k.lower(): (v or "") for k, v in attrs}

        if not self.in_target:
            if tag == self.target_tag:
                self.in_target = True
                self.target_depth = 1
            return
        if self.target_tag:
            self.target_depth += 1

        if self.skip_depth > 0:
            self.skip_depth += 1
            return
        if self._should_skip(tag, ad):
            self.skip_depth = 1
            return

        self.tag_stack.append(tag)

        if tag in {"h1", "h2", "h3", "h4"}:
            if self.link_stack:
                self._emit(" ")
            else:
                self.heading_level = int(tag[1])
                self.heading_buf = []
        elif tag == "pre":
            self.in_pre = True
            self.pre_buf = []
            cls = ad.get("class", "") + " " + ad.get("data-language", "")
            m = re.search(r"(?:language-|lang-)([a-zA-Z0-9_+-]+)", cls)
            self.pre_lang = m.group(1) if m else ad.get("data-language", "")
        elif tag == "code":
            if self.in_pre:
                cls = ad.get("class", "")
                m = re.search(r"(?:language-|lang-)([a-zA-Z0-9_+-]+)", cls)
                if m and not self.pre_lang:
                    self.pre_lang = m.group(1)
            else:
                self.in_code_inline = True
                self._emit("`")
        elif tag in {"strong", "b"}:
            if not self.in_pre and not self.link_stack:
                self._emit("**")
        elif tag in {"em", "i"}:
            if not self.in_pre and not self.link_stack:
                self._emit("*")
        elif tag == "a":
            href = ad.get("href", "").strip()
            if href and not href.startswith(("#", "javascript:", "mailto:")):
                abs_url = urllib.parse.urljoin(self.base_url, href)
                if re.search(
                    r"(?:linkedin\.com/share|twitter\.com/intent|x\.com/intent|reddit\.com/submit|facebook\.com/sharer)",
                    abs_url,
                    re.I,
                ):
                    self.skip_depth = 1
                    self.tag_stack.pop()
                    return
                self.link_stack.append((abs_url, []))
            else:
                self.link_stack.append(("", []))
        elif tag == "ul":
            self.list_stack.append(("ul", 0))
            self._emit("\n\n")
        elif tag == "ol":
            self.list_stack.append(("ol", 0))
            self._emit("\n\n")
        elif tag == "li":
            if self.list_stack:
                kind, cnt = self.list_stack[-1]
                cnt += 1
                self.list_stack[-1] = (kind, cnt)
                indent = "  " * (len(self.list_stack) - 1)
                prefix = f"{cnt}. " if kind == "ol" else "- "
                self._emit(f"\n{indent}{prefix}")
            else:
                self._emit("\n- ")
        elif tag == "blockquote":
            self.in_blockquote = True
            self._emit("\n\n> ")
        elif tag in BLOCK_BREAK_TAGS:
            if self.link_stack:
                self._emit(" ")
            elif not self.list_stack and self.cur_cell is None and self.heading_buf is None:
                self._emit("\n\n")
        elif tag == "span":
            if self.link_stack:
                self._emit(" ")
        elif tag == "br":
            self._emit("\n" if self.in_pre else "  \n")
        elif tag == "hr":
            self._emit("\n\n---\n\n")
        elif tag == "table":
            self.in_table = True
            self.table_rows = []
        elif tag == "tr" and self.in_table:
            self.cur_row = []
        elif tag in {"th", "td"} and self.in_table:
            self.cur_cell = []

    def handle_endtag(self, tag: str):
        tag = tag.lower()
        if not self.in_target:
            return
        if self.target_tag:
            self.target_depth -= 1
            if self.target_depth <= 0:
                self.in_target = False
                return

        if self.skip_depth > 0:
            self.skip_depth -= 1
            return

        if self.tag_stack and self.tag_stack[-1] == tag:
            self.tag_stack.pop()

        if tag in {"h1", "h2", "h3", "h4"} and self.heading_buf is not None:
            txt = re.sub(r"\s+", " ", "".join(self.heading_buf)).strip()
            self.heading_buf = None
            if txt:
                hashes = "#" * self.heading_level
                self.out.append(f"\n\n{hashes} {txt}\n\n")
        elif tag == "pre" and self.in_pre:
            code = "".join(self.pre_buf).strip("\n")
            self.in_pre = False
            self.pre_buf = []
            lang = (self.pre_lang or "").strip().lower()
            if not lang:
                if re.search(r"\b(?:def|class|import|from|TypedDict|StateGraph)\b", code):
                    lang = "python"
                elif re.search(r"^(?:\$\s*)?(?:pip|uv|npm|npx|git|curl|docker|python3?|cd|export)\b", code, re.M):
                    lang = "bash"
                elif code.lstrip().startswith(("{", "[")) and '":' in code:
                    lang = "json"
                else:
                    lang = "text"
            if code.strip():
                self.out.append(f"\n\n```{lang}\n{code}\n```\n\n")
            self.pre_lang = ""
        elif tag == "code":
            if not self.in_pre and self.in_code_inline:
                self.in_code_inline = False
                self._emit("`")
        elif tag in {"strong", "b"}:
            if not self.in_pre and not self.link_stack:
                self._emit("**")
        elif tag in {"em", "i"}:
            if not self.in_pre and not self.link_stack:
                self._emit("*")
        elif tag == "a" and self.link_stack:
            href, buf = self.link_stack.pop()
            label = re.sub(r"\s+", " ", "".join(buf)).strip()
            if label and href:
                # If card-style numbered lesson link outside a list, format as clean list item
                if not self.list_stack and self.cur_cell is None and re.match(r"^\d{2}\s+", label):
                    self._emit(f"\n- [{label}]({href})\n")
                else:
                    self._emit(f"[{label}]({href})")
            elif label:
                self._emit(label)
        elif tag in {"ul", "ol"} and self.list_stack:
            self.list_stack.pop()
            self._emit("\n\n")
        elif tag == "blockquote":
            self.in_blockquote = False
            self._emit("\n\n")
        elif tag in BLOCK_BREAK_TAGS:
            if not self.link_stack and not self.list_stack and self.cur_cell is None and self.heading_buf is None:
                self._emit("\n\n")
        elif tag in {"th", "td"} and self.cur_cell is not None:
            cell_txt = re.sub(r"\s+", " ", "".join(self.cur_cell)).strip().replace("|", "\\|")
            self.cur_row.append(cell_txt)
            self.cur_cell = None
        elif tag == "tr" and self.in_table:
            if any(c.strip() for c in self.cur_row):
                self.table_rows.append(self.cur_row)
            self.cur_row = []
        elif tag == "table" and self.in_table:
            self.in_table = False
            if self.table_rows:
                cols = max(len(r) for r in self.table_rows)
                norm_rows = [r + [""] * (cols - len(r)) for r in self.table_rows]
                lines = [
                    "| " + " | ".join(norm_rows[0]) + " |",
                    "| " + " | ".join(["---"] * cols) + " |",
                ]
                for r in norm_rows[1:]:
                    lines.append("| " + " | ".join(r) + " |")
                self.out.append("\n\n" + "\n".join(lines) + "\n\n")
            self.table_rows = []

    def handle_data(self, data: str):
        if not self.in_target or self.skip_depth > 0:
            return
        if self.in_pre:
            self._emit(data)
            return
        cleaned = re.sub(r"[ \t\r\n]+", " ", data)
        if self.in_blockquote and "\n" in cleaned:
            cleaned = cleaned.replace("\n", "\n> ")
        self._emit(cleaned)

    def get_markdown(self) -> str:
        raw = "".join(self.out)
        raw = re.sub(r"\*\*\s*\*\*", "", raw)
        raw = re.sub(r"`\s*`", "", raw)
        raw = re.sub(r"[ \t]+\n", "\n", raw)
        raw = re.sub(r"\n[ \t]+", "\n", raw)
        # Re-indent nothing inside fenced code blocks? Wait: protect fenced code blocks before stripping leading spaces!
        parts = re.split(r"(```[a-zA-Z0-9_+-]*\n[\s\S]*?\n```)", "".join(self.out))
        cleaned_parts = []
        for idx, part in enumerate(parts):
            if idx % 2 == 1:
                # Inside fenced code block — preserve indentation verbatim!
                cleaned_parts.append("\n\n" + part + "\n\n")
            else:
                p = re.sub(r"\*\*\s*\*\*", "", part)
                p = re.sub(r"`\s*`", "", p)
                p = re.sub(r"[ \t]+\n", "\n", p)
                # Strip stray leading spaces on plain prose lines (not list items)
                p = re.sub(r"\n[ \t]+(?![-*+] |\d+\. )", "\n", p)
                p = re.sub(r"\n{3,}", "\n\n", p)
                cleaned_parts.append(p)
        final = "".join(cleaned_parts)
        final = re.sub(r"\n{3,}", "\n\n", final)
        return final.strip()


def html_to_markdown(html_str: str, url: str) -> str:
    candidates = []
    for target in ("article", "main"):
        if f"<{target}" not in html_str.lower():
            continue
        p = ArticleMarkdownParser(url, target_tag=target)
        p.feed(html_str)
        md = p.get_markdown()
        if md:
            candidates.append((len(md), target, md))
    if candidates:
        # Pick the richest extraction (avoids tiny teaser <article> cards on pages like hamel.dev!)
        candidates.sort(key=lambda x: x[0], reverse=True)
        best_len, _, best_md = candidates[0]
        if best_len >= 800:
            return best_md
    p = ArticleMarkdownParser(url, target_tag=None)
    p.feed(html_str)
    md = p.get_markdown()
    return md if len(md) >= 800 else ""


def fetch_clean_markdown_for_url(url: str) -> tuple[str | None, bool]:
    """Returns (markdown_text, is_raw_markdown_source)."""
    if not url or not url.startswith("http"):
        return None, False
    if "youtube.com" in url or "youtu.be" in url or "notebook.google.com" in url:
        return None, False

    if url.rstrip("/").endswith(".md"):
        try:
            md = http_get(url, timeout=15).strip()
            if len(md) >= 400:
                return md, True
        except Exception:
            return None, False

    gh_m = re.match(r"^https://github\.com/([^/]+)/([^/?#]+)/?$", url.strip())
    if gh_m:
        owner, repo = gh_m.group(1), gh_m.group(2)
        for branch in ("main", "master"):
            for fname in ("README.md", "readme.md", "Readme.md"):
                raw_u = f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{fname}"
                try:
                    md = http_get(raw_u, timeout=12).strip()
                    if len(md) >= 400:
                        return md, True
                except Exception:
                    continue
        return None, False

    try:
        page = http_get(url, timeout=15)
        if not page or len(page) < 500:
            return None, False
        md = html_to_markdown(page, url)
        if md and len(md) >= 600:
            return md, False
    except Exception:
        return None, False
    return None, False


def main():
    curr = json.loads((ROOT / "data/curriculum/days.json").read_text(encoding="utf-8"))
    targets: dict[tuple[str, str], str] = {}
    for d in curr["days"]:
        for slot in ("input40", "practice60", "review20"):
            o = (d.get("missionLinks") or {}).get(slot) or {}
            if o.get("nbCode") and o.get("sourceId") and o.get("url"):
                targets[(o["nbCode"], o["sourceId"])] = o["url"]
            for lk in o.get("links") or []:
                if lk.get("nbCode") and lk.get("sourceId") and lk.get("url"):
                    targets[(lk["nbCode"], lk["sourceId"])] = lk["url"]

    for nb, sid, url in [
        ("NB-7", "cf7627ab-a339-41fd-a6da-b6e9149d8e20", "https://github.com/ArcInstitute/evo2"),
        ("NB-8", "6796ffa4-dbcb-49ef-afe5-1e110978ee52", "https://github.com/ArtLabss/tennis-tracking"),
        ("NB-3", "a8f80b0c-c404-49c3-af04-2041005a59f5", "https://hamel.dev"),
    ]:
        targets[(nb, sid)] = url

    # Load original source lengths from nb-X.json to guard against partial HTML truncation
    orig_len_map: dict[tuple[str, str], int] = {}
    for i in range(1, 9):
        nb = f"NB-{i}"
        for s in json.loads((KB_DIR / f"nb-{i}.json").read_text(encoding="utf-8"))["sources"]:
            orig_len_map[(nb, s["id"])] = int(s.get("charCount") or 0)

    fetched: dict[tuple[str, str], str] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(fetch_clean_markdown_for_url, u): (nb, sid, u) for (nb, sid), u in targets.items()}
        for fut in concurrent.futures.as_completed(futs):
            nb, sid, u = futs[fut]
            md, is_raw = fut.result()
            orig_len = orig_len_map.get((nb, sid), 0)
            if md and (is_raw or orig_len == 0 or len(md) >= orig_len * 0.40 or "/series/" in u):
                fetched[(nb, sid)] = md
                print(f"  OK [{nb}] {len(md):6d} chars (orig {orig_len:6d}) | {u}")
            else:
                print(f"  SKIP [{nb}] (got {len(md) if md else 0} vs orig {orig_len}) | {u}")

    by_nb: dict[str, list[tuple[str, str]]] = {}
    for (nb, sid), md in fetched.items():
        by_nb.setdefault(nb, []).append((sid, md))

    for nb, pairs in sorted(by_nb.items()):
        p = KB_DIR / f"{nb.lower()}-sources.json"
        doc = json.loads(p.read_text(encoding="utf-8"))
        for sid, md in pairs:
            if sid in doc["contents"]:
                doc["contents"][sid]["text"] = md
                doc["contents"][sid]["charCount"] = len(md)
                doc["contents"][sid]["format"] = "markdown"
        p.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"UPDATED {p.name}: {len(pairs)} native Markdown sources")

    print(f"\nDONE: upgraded {len(fetched)}/{len(targets)} course sources to lossless native Markdown.")


if __name__ == "__main__":
    main()
