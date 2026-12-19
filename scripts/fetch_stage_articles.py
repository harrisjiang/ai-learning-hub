#!/usr/bin/env python3
"""
Fetch clean Markdown full-text for the active stage's flagship original articles
into data/stage-articles.json so the in-page Knowledge Base Reader can render
original articles directly without jumping away.

Usage:
  python3 scripts/fetch_stage_articles.py --stage 1
"""
import argparse
import json
import os
import re
import subprocess
from datetime import datetime
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PATH = os.path.join(ROOT, 'data', 'stage-articles.json')
URL_MD_BIN = '/Users/harris/.url-md/bin/url-md'

STAGES = {
    1: {
        'id': 'stage-1',
        'name': '第一阶段 · AI 编程底座与多 Agent 工程化',
        'weeks': [1, 2],
        'track': 'coding',
        'notebooks': ['NB-1', 'NB-2', 'NB-3', 'NB-4'],
        'articles': [
            {
                'id': 'nb1-anthropic-context',
                'nbCode': 'NB-1',
                'week': 1,
                'track': 'coding',
                'title': 'Effective context engineering for AI agents',
                'source': 'Anthropic Engineering',
                'url': 'https://www.anthropic.com/research/effective-context-engineering-for-ai-agents',
            },
            {
                'id': 'nb1-instructor-pydantic',
                'nbCode': 'NB-1',
                'week': 1,
                'track': 'coding',
                'title': "Enhancing AI Validations with Pydantic's Framework (Reask Validation)",
                'source': 'Instructor Docs',
                'url': 'https://python.useinstructor.com/concepts/reask_validation/',
            },
            {
                'id': 'nb4-anthropic-tools',
                'nbCode': 'NB-4',
                'week': 1,
                'track': 'coding',
                'title': 'Writing effective tools for AI agents',
                'source': 'Anthropic Engineering',
                'url': 'https://www.anthropic.com/research/writing-tools-for-agents',
            },
            {
                'id': 'nb4-langchain-context',
                'nbCode': 'NB-4',
                'week': 1,
                'track': 'coding',
                'title': 'Context Engineering for Agents',
                'source': 'LangChain Blog',
                'url': 'https://www.langchain.com/blog/context-engineering-for-agents',
            },
            {
                'id': 'nb2-anthropic-mcp-code',
                'nbCode': 'NB-2',
                'week': 2,
                'track': 'coding',
                'title': 'Code execution with MCP for efficient agents',
                'source': 'Anthropic Engineering',
                'url': 'https://www.anthropic.com/research/code-execution-with-mcp',
            },
            {
                'id': 'nb2-fastmcp-quickstart',
                'nbCode': 'NB-2',
                'week': 2,
                'track': 'coding',
                'title': 'FastMCP Quickstart: Build Your First Python MCP Server',
                'source': 'FastMCP Docs',
                'url': 'https://gofastmcp.com/docs/getting-started/quickstart',
            },
            {
                'id': 'nb3-otel-genai',
                'nbCode': 'NB-3',
                'week': 2,
                'track': 'coding',
                'title': 'Inside the LLM Call: GenAI Observability with OpenTelemetry',
                'source': 'OpenTelemetry Blog',
                'url': 'https://opentelemetry.io/blog/2026/genai-observability/',
            },
            {
                'id': 'nb3-ragas-metrics',
                'nbCode': 'NB-3',
                'week': 2,
                'track': 'coding',
                'title': 'Answer Relevance & RAG Evaluation Metrics',
                'source': 'Ragas Docs',
                'url': 'https://docs.ragas.io/en/v0.1.21/concepts/metrics/answer_relevance.html',
            },
        ],
    },
    2: {
        'id': 'stage-2',
        'name': '第二阶段 · AI 医疗与生物研发专攻',
        'weeks': [3, 4],
        'track': 'bio',
        'notebooks': ['NB-7', 'NB-3'],
        'articles': [
            {
                'id': 'nb7-medgemma2',
                'nbCode': 'NB-7',
                'week': 4,
                'track': 'bio',
                'title': 'Introducing MedGemma 2: Open Model for Health AI Developers',
                'source': 'Google Research',
                'url': 'https://research.google/blog/introducing-medgemma-2-our-most-capable-open-model-for-health-ai-developers/',
            },
            {
                'id': 'nb7-boltz-readme',
                'nbCode': 'NB-7',
                'week': 3,
                'track': 'bio',
                'title': 'Boltz-2: Biomolecular Interaction & Affinity Prediction',
                'source': 'MIT Boltz GitHub',
                'url': 'https://github.com/jwohlwend/boltz',
            },
            {
                'id': 'nb7-evo2',
                'nbCode': 'NB-7',
                'week': 3,
                'track': 'bio',
                'title': 'Evo 2: Genome Modeling and Design Across All Domains of Life',
                'source': 'Arc Institute',
                'url': 'https://arcinstitute.org/tools/evo',
            },
        ],
    },
    3: {
        'id': 'stage-3',
        'name': '第三阶段 · AIoT 与AI硬件专攻',
        'weeks': [5, 6],
        'track': 'hardware',
        'notebooks': ['NB-8', 'NB-6', 'NB-5'],
        'articles': [
            {
                'id': 'nb6-executorch-export',
                'nbCode': 'NB-6',
                'week': 5,
                'track': 'hardware',
                'title': 'Using ExecuTorch Export & Lowering for Edge Deployment',
                'source': 'PyTorch ExecuTorch',
                'url': 'https://docs.pytorch.org/executorch/stable/using-executorch-export.html',
            },
            {
                'id': 'nb8-swingcourt',
                'nbCode': 'NB-8',
                'week': 6,
                'track': 'hardware',
                'title': 'Swing Court: AI-Powered Smart Tennis Court Architecture',
                'source': 'SwingVision',
                'url': 'https://swing.vision/swing-court',
            },
        ],
    },
}


def clean_markdown(md: str) -> str:
    md = md.replace('\r\n', '\n').strip()
    # Strip YAML frontmatter if url-md emits it
    if md.startswith('---'):
        end = md.find('\n---', 3)
        if end != -1:
            md = md[end + 4:].strip()
    # Collapse excessive blank lines
    md = re.sub(r'\n{3,}', '\n\n', md)
    # Trim extremely long pages (> 32k chars) cleanly at paragraph boundary to keep static JSON snappy
    if len(md) > 32000:
        cut = md.rfind('\n\n', 0, 32000)
        md = md[: cut if cut > 20000 else 32000].strip() + '\n\n> *（全文较长，已精选展示核心前 32,000 字符；点击右上角「查看原网页 ↗」可继续浏览剩余内容。）*'
    return md


import urllib.request
from html.parser import HTMLParser


class SimpleArticleHTMLToMD(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_skip = 0
        self.in_pre = False
        self.in_code = False
        self.link_href = None
        self.link_buf = []
        self.out = []
        self.skip_tags = {'script', 'style', 'noscript', 'svg', 'nav', 'footer', 'header', 'aside', 'form'}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in self.skip_tags:
            self.in_skip += 1
            return
        if self.in_skip:
            return
        if tag in ('h1', 'h2', 'h3', 'h4'):
            self.out.append('\n\n' + '#' * int(tag[1]) + ' ')
        elif tag == 'p':
            self.out.append('\n\n')
        elif tag == 'br':
            self.out.append('\n')
        elif tag == 'li':
            self.out.append('\n- ')
        elif tag == 'blockquote':
            self.out.append('\n\n> ')
        elif tag == 'pre':
            self.in_pre = True
            self.out.append('\n\n```\n')
        elif tag == 'code' and not self.in_pre:
            self.in_code = True
            self.out.append('`')
        elif tag == 'strong' or tag == 'b':
            self.out.append('**')
        elif tag == 'a' and attrs.get('href', '').startswith('http'):
            self.link_href = attrs['href']
            self.link_buf = []

    def handle_endtag(self, tag):
        if tag in self.skip_tags:
            self.in_skip = max(0, self.in_skip - 1)
            return
        if self.in_skip:
            return
        if tag == 'pre':
            self.in_pre = False
            self.out.append('\n```\n\n')
        elif tag == 'code' and not self.in_pre:
            self.in_code = False
            self.out.append('`')
        elif tag == 'strong' or tag == 'b':
            self.out.append('**')
        elif tag == 'a' and self.link_href:
            label = ''.join(self.link_buf).strip()
            if label:
                self.out.append(f'[{label}]({self.link_href})')
            self.link_href = None
            self.link_buf = []
        elif tag in ('h1', 'h2', 'h3', 'h4', 'p', 'div', 'section'):
            self.out.append('\n')

    def handle_data(self, data):
        if self.in_skip:
            return
        if self.link_href is not None:
            self.link_buf.append(data)
            return
        if self.in_pre:
            self.out.append(data)
        else:
            cleaned = re.sub(r'[ \t\r\n]+', ' ', data)
            if cleaned:
                self.out.append(cleaned)


def fetch_markdown_fallback(url: str) -> str:
    req = urllib.request.Request(
        url,
        headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'},
    )
    html = urllib.request.urlopen(req, timeout=15).read().decode('utf-8', 'ignore')
    m = re.search(r'<article\b[^>]*>([\s\S]*?)</article>', html, re.I) or re.search(r'<main\b[^>]*>([\s\S]*?)</main>', html, re.I)
    chunk = m.group(1) if m else html
    parser = SimpleArticleHTMLToMD()
    parser.feed(chunk)
    text = ''.join(parser.out)
    text = re.sub(r'[ \t]+\n', '\n', text)
    text = re.sub(r'\n[ \t]+', '\n', text)
    if len(text.strip()) < 300:
        raise RuntimeError(f'fallback too short ({len(text.strip())})')
    return clean_markdown(text)


def fetch_markdown(url: str) -> str:
    try:
        res = subprocess.run(
            [URL_MD_BIN, url],
            capture_output=True,
            text=True,
            timeout=14,
        )
        if res.returncode == 0 and len(res.stdout.strip()) >= 300:
            return clean_markdown(res.stdout)
    except Exception:
        pass
    return fetch_markdown_fallback(url)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--stage', type=int, default=1, choices=[1, 2, 3])
    args = parser.parse_args()
    stage = STAGES[args.stage]

    fetched = []
    for item in stage['articles']:
        print(f"Fetching [{item['nbCode']}] {item['title']} ...", flush=True)
        try:
            md = fetch_markdown(item['url'])
            word_count = len(re.findall(r'[\u4e00-\u9fff]|[A-Za-z0-9_]+', md))
            read_mins = max(3, round(word_count / 240))
            fetched.append({
                **item,
                'domain': urlparse(item['url']).netloc.replace('www.', ''),
                'charCount': len(md),
                'wordCount': word_count,
                'readingMinutes': read_mins,
                'fetchedAt': datetime.now().astimezone().isoformat(timespec='seconds'),
                'markdown': md,
            })
            print(f"  OK ({len(md)} chars, ~{read_mins}m)", flush=True)
        except Exception as e:
            print(f"  SKIP ({e})", flush=True)

    payload = {
        'activeStage': args.stage,
        'stageName': stage['name'],
        'stageWeeks': stage['weeks'],
        'stageNotebooks': stage['notebooks'],
        'lastSynced': datetime.now().astimezone().isoformat(timespec='seconds'),
        'upcomingStages': [
            {'stage': 2, 'name': STAGES[2]['name'], 'weeks': STAGES[2]['weeks'], 'notebooks': STAGES[2]['notebooks']},
            {'stage': 3, 'name': STAGES[3]['name'], 'weeks': STAGES[3]['weeks'], 'notebooks': STAGES[3]['notebooks']},
            {'stage': 4, 'name': '第四阶段 · 综合作品集冲刺与开源输出', 'weeks': [7, 8], 'notebooks': ['NB-1', 'NB-2', 'NB-4', 'NB-5', 'NB-7', 'NB-8']},
        ],
        'articles': fetched,
    }
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, 'w', encoding='utf-8') as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"\nSaved {len(fetched)}/{len(stage['articles'])} full-text articles to {OUT_PATH}")


if __name__ == '__main__':
    main()
