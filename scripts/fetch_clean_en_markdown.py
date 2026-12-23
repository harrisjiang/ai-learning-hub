#!/usr/bin/env python3
"""
Fetch lossless, native-structure English Markdown directly from original course URLs
(HTML <article>/<main> DOM -> clean Markdown, raw Markdown endpoints, or GitHub README.md)
and update `data/kb/nb-*-sources.json` so the In-App KB Reader's English & Bilingual views
match the original webpage layout 1:1.

Includes a built-in structural parity & quality audit (`--audit`) to catch layout regressions
(raw HTML leaks, crushed single-line docs, unformatted callouts/TOC boxes, author/related-card
pollution, broken code fences) before writing or deploying.

Zero third-party dependencies required (Python stdlib html.parser + urllib).
"""
import argparse
import concurrent.futures
import json
import pathlib
import re
import sys
import urllib.parse
import urllib.request
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
KB_DIR = ROOT / "data" / "kb"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
}
ALWAYS_SKIP_TAGS = {
    "script", "style", "noscript", "svg", "nav", "footer",
    "aside", "form", "button", "input", "iframe",
}
SKIP_CLASS_RE = re.compile(
    r"(?:^|[\s_-])(?:"
    r"nav|navbar|site-header|top-header|footer|breadcrumb|share|share-row|social|"
    r"sidebar|toc-mobile|popup|modal|newsletter|subscribe|cookie|banner-cta|"
    r"assistant|chat-widget|copy-btn|article-cat-badge|article-hero|"
    r"series-banner-nav|series-nav|author-box|author-bio|author-links|"
    r"clap-section|related-section|related-posts|related-grid|r-card|"
    r"prev-next|post-navigation|comments|comment-respond|cta-box|cta-section|"
    r"consult-cta|hire-cta|work-with-me"
    r")(?:$|[\s_-])",
    re.I,
)
BLOCK_BREAK_TAGS = {"div", "section", "p", "figure", "figcaption", "dt", "dd"}


def http_get(url: str, timeout: int = 15) -> tuple[str, str]:
    """Returns (decoded_text, content_type_lower)."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": UA,
            "Accept": "text/html,application/xhtml+xml,text/markdown,text/plain;q=0.9,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as r:
        ctype = (r.headers.get("Content-Type") or "").lower()
        return r.read().decode("utf-8", errors="ignore"), ctype


def looks_like_raw_markdown(text: str, ctype: str) -> bool:
    if any(k in ctype for k in ("text/markdown", "text/x-markdown", "text/plain")):
        return True
    head = text.lstrip()[:600].lower()
    if head.startswith(("<!doctype", "<html", "<head", "<body", "<div", "<article", "<main")):
        return False
    if re.search(r"^#{1,3}\s+\S", text, re.M) and "<html" not in head and "<body" not in head:
        return True
    return False


def compact_ascii_diagram_code(code: str, lang: str) -> str:
    """For ASCII arrow flowcharts (e.g. User Prompt -> ↓ -> LLM), collapse redundant blank lines."""
    if lang not in {"", "text", "plaintext", "ascii"}:
        return code
    if not re.search(r"[↓↑→←↙↘]", code):
        return code
    lines = [ln.rstrip() for ln in code.splitlines()]
    non_empty = [ln for ln in lines if ln.strip()]
    if len(non_empty) >= 3 and len(lines) >= len(non_empty) * 1.6:
        return "\n".join(non_empty)
    return code


def normalize_markdown_embedded_html(md: str, base_url: str = "") -> str:
    """
    Convert raw HTML blocks commonly embedded inside GitHub README.md files
    (<h1>, <p align='center'>, <a>, <details>/<summary>, <img> badge walls, <br>)
    into clean Markdown while preserving fenced code blocks verbatim.
    """
    parts = re.split(r"(```[a-zA-Z0-9_+-]*\n[\s\S]*?\n```)", md)
    out_parts = []
    for idx, part in enumerate(parts):
        if idx % 2 == 1:
            out_parts.append(part)
            continue
        p = part
        # Remove HTML comments
        p = re.sub(r"<!--[\s\S]*?-->", "", p)
        # Convert HTML headings <h1..h4>...</h1..h4>
        for lvl in range(1, 5):
            hashes = "#" * lvl
            p = re.sub(
                rf"<h{lvl}\b[^>]*>([\s\S]*?)</h{lvl}>",
                lambda m, h=hashes: f"\n\n{h} " + re.sub(r"<[^>]+>", "", m.group(1)).strip() + "\n\n",
                p,
                flags=re.I,
            )
        # Convert <details><summary>Title</summary>...</details>
        p = re.sub(
            r"<summary\b[^>]*>([\s\S]*?)</summary>",
            lambda m: "\n\n**" + re.sub(r"<[^>]+>", "", m.group(1)).strip() + "**\n\n",
            p,
            flags=re.I,
        )
        p = re.sub(r"</?details\b[^>]*>", "\n\n", p, flags=re.I)
        # Convert <a href="...">text</a> (drop image-only badge links)
        def _conv_a(m):
            href = m.group(1).strip()
            inner = m.group(2)
            label = re.sub(r"<[^>]+>", "", inner).strip()
            if not label:
                return ""
            if base_url and not href.startswith(("http://", "https://", "#", "mailto:")):
                href = urllib.parse.urljoin(base_url.rstrip("/") + "/", href)
            return f"[{label}]({href})"

        p = re.sub(r'<a\b[^>]*href=["\']([^"\']+)["\'][^>]*>([\s\S]*?)</a>', _conv_a, p, flags=re.I)
        # Drop empty HTML anchor markers like <a id="section-name"></a>
        p = re.sub(r"<a\b[^>]*>\s*</a>", "", p, flags=re.I)
        # Drop standalone <img> tags (typically shields.io badges or broken relative logos)
        p = re.sub(r"<img\b[^>]*/?>", "", p, flags=re.I)
        # Convert <strong>/<b>, <em>/<i>, <code>, <br>, <hr>
        p = re.sub(r"<(?:strong|b)\b[^>]*>([\s\S]*?)</(?:strong|b)>", r"**\1**", p, flags=re.I)
        p = re.sub(r"<(?:em|i)\b[^>]*>([\s\S]*?)</(?:em|i)>", r"*\1*", p, flags=re.I)
        p = re.sub(r"<code\b[^>]*>([\s\S]*?)</code>", r"`\1`", p, flags=re.I)
        p = re.sub(r"<br\s*/?>", "\n", p, flags=re.I)
        p = re.sub(r"<hr\s*/?>", "\n\n---\n\n", p, flags=re.I)
        # Convert simple HTML <li>, <tr>/<td>/<th>, <p>/<div> wrappers
        p = re.sub(r"<li\b[^>]*>([\s\S]*?)</li>", lambda m: "\n- " + re.sub(r"<[^>]+>", "", m.group(1)).strip(), p, flags=re.I)
        p = re.sub(r"</?(?:ul|ol|p|div|span|center|picture|source|figure|figcaption|table|thead|tbody|tr|td|th|sup|sub|kbd)\b[^>]*>", "\n", p, flags=re.I)
        p = re.sub(r"\n{3,}", "\n\n", p)
        out_parts.append(p)
    return "".join(out_parts).strip()


class ArticleMarkdownParser(HTMLParser):
    """DOM-aware HTML -> Markdown converter with proper void-tag tracking & semantic callout handling."""

    def __init__(self, base_url: str, target_tag: str | None = None):
        super().__init__(convert_charrefs=True)
        self.base_url = base_url
        self.target_tag = target_tag
        self.in_target = target_tag is None
        self.target_depth = 0
        self.skip_depth = 0
        self.out: list[str] = []

        self.in_pre = False
        self.pre_lang = ""
        self.pre_buf: list[str] = []
        self.in_code_inline = False
        self.link_stack: list[tuple[str, list[str]]] = []
        self.list_stack: list[tuple[str, int]] = []
        self.in_blockquote = False

        # Semantic capture buffers (meta-row, series-banner, learn-box, callout/tldr)
        self.meta_depth = 0
        self.meta_author: list[str] = []
        self.meta_date: list[str] = []
        self.meta_read: list[str] = []
        self.meta_field: str | None = None
        self.meta_field_depth = 0

        self.series_depth = 0
        self.series_name: list[str] = []
        self.series_href = ""
        self.series_day: list[str] = []
        self.series_field: str | None = None
        self.series_field_depth = 0

        self.learn_label_depth = 0
        self.learn_label_buf: list[str] = []
        self.learn_item_depth = 0
        self.learn_item_buf: list[str] = []

        self.callout_depth = 0
        self.callout_label_depth = 0
        self.callout_label_buf: list[str] = []
        self.callout_text_buf: list[str] = []

        # Tables & headings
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
        if self.meta_depth > 0:
            if self.meta_field == "author":
                self.meta_author.append(text)
            elif self.meta_field == "date":
                self.meta_date.append(text)
            elif self.meta_field == "read":
                self.meta_read.append(text)
            return
        if self.series_depth > 0:
            if self.series_field == "name":
                self.series_name.append(text)
            elif self.series_field == "day":
                self.series_day.append(text)
            return
        if self.learn_label_depth > 0:
            self.learn_label_buf.append(text)
            return
        if self.learn_item_depth > 0:
            self.learn_item_buf.append(text)
            return
        if self.callout_depth > 0:
            if self.callout_label_depth > 0:
                self.callout_label_buf.append(text)
            else:
                self.callout_text_buf.append(text)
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

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]):
        tag = tag.lower()
        if not self.in_target or self.skip_depth > 0:
            return
        if tag == "br":
            self._emit("\n" if self.in_pre else "  \n")
        elif tag == "hr":
            self._emit("\n\n---\n\n")

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]):
        tag = tag.lower()
        ad = {k.lower(): (v or "") for k, v in attrs}
        is_void = tag in VOID_TAGS
        cls = ad.get("class", "")
        cls_tokens = set(cls.split())
        role = (ad.get("role") or "").lower()

        if not self.in_target:
            if tag == self.target_tag:
                self.in_target = True
                self.target_depth = 1
            return

        if is_void:
            if self.skip_depth == 0:
                if tag == "br":
                    self._emit("\n" if self.in_pre else "  \n")
                elif tag == "hr":
                    self._emit("\n\n---\n\n")
            return

        if self.target_tag:
            self.target_depth += 1

        if self.skip_depth > 0:
            self.skip_depth += 1
            return
        if self._should_skip(tag, ad):
            self.skip_depth = 1
            return

        # Semantic box: article meta-row (author / date / reading time)
        if self.meta_depth > 0:
            self.meta_depth += 1
            if self.meta_field_depth > 0:
                self.meta_field_depth += 1
            elif "author-name" in cls_tokens:
                self.meta_field = "author"
                self.meta_field_depth = 1
            elif "article-date" in cls_tokens:
                self.meta_field = "date"
                self.meta_field_depth = 1
            elif "meta-pill" in cls_tokens:
                self.meta_field = "read"
                self.meta_field_depth = 1
            return
        if "meta-row" in cls_tokens:
            self.meta_depth = 1
            self.meta_author, self.meta_date, self.meta_read = [], [], []
            self.meta_field = None
            self.meta_field_depth = 0
            return

        # Semantic box: series-banner (capture Series name + Day X of Y cleanly)
        if self.series_depth > 0:
            self.series_depth += 1
            if self.series_field_depth > 0:
                self.series_field_depth += 1
            elif "series-banner-name" in cls_tokens:
                self.series_field = "name"
                self.series_field_depth = 1
                href = ad.get("href", "").strip()
                if href:
                    self.series_href = urllib.parse.urljoin(self.base_url, href)
            elif "series-banner-day" in cls_tokens:
                self.series_field = "day"
                self.series_field_depth = 1
            return
        if "series-banner" in cls_tokens:
            self.series_depth = 1
            self.series_name, self.series_day, self.series_href = [], [], ""
            self.series_field = None
            self.series_field_depth = 0
            return

        # Semantic box: What You Will Learn label + items
        if self.learn_label_depth > 0:
            self.learn_label_depth += 1
            return
        if "article-learn-label" in cls_tokens:
            self.learn_label_depth = 1
            self.learn_label_buf = []
            return
        if self.learn_item_depth > 0:
            self.learn_item_depth += 1
            return
        if "article-learn-item" in cls_tokens:
            self.learn_item_depth = 1
            self.learn_item_buf = []
            return

        # Semantic box: Quick Answer / TL;DR / Callout (role="note" or qp-tldr-box)
        if self.callout_depth > 0:
            self.callout_depth += 1
            if self.callout_label_depth > 0:
                self.callout_label_depth += 1
            elif "qp-tldr-label" in cls_tokens or "callout-title" in cls_tokens:
                self.callout_label_depth = 1
                self.callout_label_buf = []
            elif tag in {"strong", "b"}:
                self._emit("**")
            elif tag == "code":
                self._emit("`")
            return
        if "qp-tldr-box" in cls_tokens or (role == "note" and tag in {"div", "section"}):
            self.callout_depth = 1
            self.callout_label_depth = 0
            self.callout_label_buf = []
            self.callout_text_buf = []
            return

        if tag in {"h1", "h2", "h3", "h4"}:
            if self.link_stack:
                self._emit(" ")
            else:
                self.heading_level = int(tag[1])
                self.heading_buf = []
        elif tag == "pre":
            self.in_pre = True
            self.pre_buf = []
            lang_src = cls + " " + ad.get("data-language", "")
            m = re.search(r"(?:language-|lang-)([a-zA-Z0-9_+-]+)", lang_src)
            self.pre_lang = m.group(1) if m else ad.get("data-language", "")
        elif tag == "code":
            if self.in_pre:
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
        elif tag == "table":
            self.in_table = True
            self.table_rows = []
        elif tag == "tr" and self.in_table:
            self.cur_row = []
        elif tag in {"th", "td"} and self.in_table:
            self.cur_cell = []

    def handle_endtag(self, tag: str):
        tag = tag.lower()
        if not self.in_target or tag in VOID_TAGS:
            return
        if self.target_tag:
            self.target_depth -= 1
            if self.target_depth <= 0:
                self.in_target = False
                return

        if self.skip_depth > 0:
            self.skip_depth -= 1
            return

        # Close semantic capture buffers
        if self.meta_depth > 0:
            if self.meta_field_depth > 0:
                self.meta_field_depth -= 1
                if self.meta_field_depth == 0:
                    self.meta_field = None
            self.meta_depth -= 1
            if self.meta_depth == 0:
                bits = []
                author = re.sub(r"\s+", " ", "".join(self.meta_author)).strip()
                date_s = re.sub(r"\s+", " ", "".join(self.meta_date)).strip()
                read_s = re.sub(r"\s+", " ", "".join(self.meta_read)).strip()
                if author:
                    bits.append(f"Author: {author}")
                if date_s:
                    bits.append(date_s)
                if read_s:
                    bits.append(read_s)
                if bits:
                    self.out.append("\n\n> " + " | ".join(bits) + "\n\n")
            return

        if self.series_depth > 0:
            if self.series_field_depth > 0:
                self.series_field_depth -= 1
                if self.series_field_depth == 0:
                    self.series_field = None
            self.series_depth -= 1
            if self.series_depth == 0:
                sname = re.sub(r"\s+", " ", "".join(self.series_name)).strip()
                sday = re.sub(r"\s+", " ", "".join(self.series_day)).strip()
                if sname:
                    link = f"[{sname}]({self.series_href})" if self.series_href else sname
                    suffix = f" ({sday})" if sday else ""
                    self.out.append(f"\n\n> Series: {link}{suffix}\n\n")
            return

        if self.learn_label_depth > 0:
            self.learn_label_depth -= 1
            if self.learn_label_depth == 0:
                lbl = re.sub(r"\s+", " ", "".join(self.learn_label_buf)).strip()
                if lbl:
                    self.out.append(f"\n\n### {lbl}\n\n")
            return

        if self.learn_item_depth > 0:
            self.learn_item_depth -= 1
            if self.learn_item_depth == 0:
                it = re.sub(r"\s+", " ", "".join(self.learn_item_buf)).strip()
                if it:
                    self.out.append(f"\n- {it}")
            return

        if self.callout_depth > 0:
            if self.callout_label_depth > 0:
                self.callout_label_depth -= 1
            elif tag in {"strong", "b"}:
                self._emit("**")
            elif tag == "code":
                self._emit("`")
            self.callout_depth -= 1
            if self.callout_depth == 0:
                lbl = re.sub(r"\s+", " ", "".join(self.callout_label_buf)).strip()
                body = re.sub(r"\s+", " ", "".join(self.callout_text_buf)).strip()
                if lbl and body:
                    self.out.append(f"\n\n> **{lbl}** — {body}\n\n")
                elif body:
                    self.out.append(f"\n\n> {body}\n\n")
            return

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
                elif re.search(r"^(?:\$\s*)?(?:pip|uv|npm|npx|git|curl|docker|python3?|cd|export|mkdir)\b", code, re.M):
                    lang = "bash"
                elif code.lstrip().startswith(("{", "[")) and '":' in code:
                    lang = "json"
                else:
                    lang = "text"
            code = compact_ascii_diagram_code(code, lang)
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
        parts = re.split(r"(```[a-zA-Z0-9_+-]*\n[\s\S]*?\n```)", raw)
        cleaned_parts = []
        for idx, part in enumerate(parts):
            if idx % 2 == 1:
                cleaned_parts.append("\n\n" + part + "\n\n")
            else:
                p = re.sub(r"\*\*\s*\*\*", "", part)
                p = re.sub(r"`\s*`", "", p)
                p = re.sub(r"[ \t]+\n", "\n", p)
                p = re.sub(r"\n[ \t]+(?![-*+] |\d+\. )", "\n", p)
                p = re.sub(r"\n{3,}", "\n\n", p)
                # Merge adjacent metadata blockquotes (> Author... \n\n > Series...) into one clean blockquote
                p = re.sub(r"(?m)^(> Author:[^\n]+)\n\n(> Series:[^\n]+)$", r"\1\n\2", p)
                cleaned_parts.append(p)
        final = "".join(cleaned_parts)
        # Strip trailing site consultation/CTA boilerplate if present outside articleBody
        final = re.sub(
            r"\n+(?:Need this built for your team\?|##?\s+Have something to build, test or grow\?|###\s+I build production-grade QA automation for teams)[\s\S]*$",
            "",
            final,
            flags=re.I,
        )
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
            md, _ = http_get(url, timeout=15)
            md = normalize_markdown_embedded_html(md.strip(), url)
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
                    md, _ = http_get(raw_u, timeout=12)
                    md = normalize_markdown_embedded_html(md.strip(), url)
                    if len(md) >= 400:
                        return md, True
                except Exception:
                    continue
        return None, False

    try:
        page, ctype = http_get(url, timeout=15)
        if not page or len(page) < 500:
            return None, False
        if looks_like_raw_markdown(page, ctype):
            md = normalize_markdown_embedded_html(page.strip(), url)
            return (md, True) if len(md) >= 400 else (None, False)
        md = html_to_markdown(page, url)
        if md and len(md) >= 600:
            return md, False
    except Exception:
        return None, False
    return None, False


def audit_markdown_text(text: str, url: str = "") -> list[str]:
    """Automated structural quality gate — catches layout defects before deployment."""
    issues = []
    parts = re.split(r"(```[a-zA-Z0-9_+-]*\n[\s\S]*?\n```)", text)
    prose_only = "\n".join(parts[i] for i in range(0, len(parts), 2))

    # 1. Balanced code fences
    if len(re.findall(r"^```", text, re.M)) % 2 != 0:
        issues.append("unbalanced_code_fences")

    # 2. Crushed single-line Markdown (catches raw Markdown fed into HTMLParser!)
    max_line = max((len(ln) for ln in prose_only.splitlines() if not ln.startswith("|")), default=0)
    if max_line > 2500:
        issues.append(f"crushed_long_line={max_line}")

    # 3. Minimum heading structure
    h_cnt = len(re.findall(r"^#{1,4}\s+\S", prose_only, re.M))
    if h_cnt < 1:
        issues.append("zero_headings")

    # 4. Raw HTML leaks outside code blocks
    if re.search(r"</?(?:div|p|h[1-4]|img|a|table|tr|td|center|details)\b", prose_only, re.I):
        issues.append("stray_html_tags")

    # 5. Unformatted semantic boxes / boilerplate pollution
    if re.search(r"(?m)^What You Will Learn$", prose_only):
        issues.append("plain_learn_box")
    if re.search(r"(?m)^⚡ Quick Answer$", prose_only):
        issues.append("plain_quick_answer")
    if re.search(r"(?:linkedin\.com/shareArticle|twitter\.com/intent/tweet|Clap to let|Have something to build, test or grow\?)", prose_only, re.I):
        issues.append("boilerplate_pollution")
    first_ln = text.lstrip().splitlines()[0] if text.strip() else ""
    if first_ln.startswith("[") and "](" in first_ln and not first_ln.startswith("[!["):
        issues.append("top_cat_badge")

    # 6. Double-spaced ASCII arrow diagrams inside code blocks
    code_blocks = [parts[i] for i in range(1, len(parts), 2)]
    arrow_double = sum(1 for b in code_blocks if re.search(r"\n\n[↓↑]\n\n", b))
    if arrow_double:
        issues.append(f"double_spaced_arrows={arrow_double}")

    return issues


def run_audit() -> int:
    total = 0
    failed = 0
    for p in sorted(KB_DIR.glob("nb-*-sources.json")):
        nb = p.name.replace("-sources.json", "").upper()
        doc = json.loads(p.read_text(encoding="utf-8"))
        meta_doc = json.loads((KB_DIR / f"{nb.lower()}.json").read_text(encoding="utf-8"))
        meta_map = {s["id"]: s for s in meta_doc["sources"]}
        for sid, c in doc["contents"].items():
            if c.get("format") != "markdown":
                continue
            total += 1
            url = meta_map.get(sid, {}).get("url", "")
            issues = audit_markdown_text(c["text"], url)
            status = "PASS" if not issues else "FAIL"
            if issues:
                failed += 1
                print(f"  [{status}] {nb} {sid[:8]} | {issues} | {url}")
    print(f"\nAUDIT SUMMARY: {total - failed}/{total} native-Markdown sources passed all structural layout checks.")
    return 1 if failed else 0


def main():
    parser = argparse.ArgumentParser(description="Fetch & audit native English Markdown for course KB sources.")
    parser.add_argument("--audit", action="store_true", help="Only run structural quality audit on existing markdown sources.")
    args = parser.parse_args()

    if args.audit:
        sys.exit(run_audit())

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
        ("NB-7", "2b1019e9-a622-44e5-89c1-1f6c76533725", "https://elanapearl.github.io/blog/2024/the-illustrated-alphafold/"),
        ("NB-7", "f888bbd0-0a44-404b-bad0-2e7d8fe72c13", "https://www.ebi.ac.uk/training/online/courses/alphafold/"),
        ("NB-7", "5319b44b-bac9-4d41-9398-665f9aa53332", "https://github.com/sokrypton/ColabFold"),
        ("NB-8", "6796ffa4-dbcb-49ef-afe5-1e110978ee52", "https://github.com/ArtLabss/tennis-tracking"),
        ("NB-3", "a8f80b0c-c404-49c3-af04-2041005a59f5", "https://hamel.dev"),
    ]:
        targets[(nb, sid)] = url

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
            if md and (is_raw or orig_len == 0 or len(md) >= orig_len * 0.35 or "/series/" in u):
                issues = audit_markdown_text(md, u)
                fetched[(nb, sid)] = md
                tag = "OK" if not issues else f"WARN:{issues}"
                print(f"  {tag:28s} [{nb}] {len(md):6d}ch (orig {orig_len:6d}) | {u}")
            else:
                print(f"  SKIP                         [{nb}] (got {len(md) if md else 0} vs orig {orig_len}) | {u}")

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

    print(f"\nDONE: upgraded {len(fetched)}/{len(targets)} course sources.")
    sys.exit(run_audit())


if __name__ == "__main__":
    main()
