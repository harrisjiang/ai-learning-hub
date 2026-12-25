# AI Mastery Hub · 无期限循序渐进 AI 实战学习平台

> **AI 编程 Agent（40%） × AI 医疗与生物研发（30%） × AIoT与AI硬件（30%）**

- **在线体验**：https://harrisjiang.github.io/ai-learning-hub/
- **仓库地址**：https://github.com/harrisjiang/ai-learning-hub
- **部署架构**：GitHub Pages 纯静态托管 × 多用户 GitHub Private Gist 个人进度隔离 × 每日 `00:30 (Asia/Shanghai)` 增量自动化构建（零后端、零额外 AI Token 成本）

---

## 核心特性与当前规模

| 模块 | 当前数据 / 能力说明 |
| :--- | :--- |
| **零后端多用户隔离** | 「公共情报与静态课程共享 × 个人进度隔离」；支持深/浅双主题、手机竖屏适配（底部毛玻璃导航栏 + 刘海/安全区适配）、`⌘K` 全局快速搜索、页面刷新强制回顶、多账号独立 `localStorage` 与 Private Gist 双向同步（含墓碑机制与防清空回弹合并） |
| **体系化课程与实战** | 总课程路线图 **95 课**（8 大阶段），已上线 **33 课**静态讲义（`Day 1–33`，后续每日 +1 课）；每课配备**零付费 API Key、纯 Python 标准库可离线运行**的交互式 `practicePlaybook`，以及默认折叠的 `review20` 参考答案与出处抽屉（`reviewGuide`） |
| **NotebookLM 站内精读** | 8 大知识库（`NB-1` ~ `NB-8`）按需懒加载：共 **494 篇**有效全文（含 **27** 个 YouTube 视频字幕）、**92 篇**中文实战分析与中/英/双语三模译文、**37 篇**原站无损原生 Markdown（内置 `--audit` 结构巡检门禁）；支持按用户 × 按页阅读滚动记忆 |
| **5 大渠道精选资源** | 当前收录 **105 条**高质量条目（YouTube 16 / Bilibili 13 / 官方博客 19 / X 28 / 微信公众号 29）；支持纯前端可配置 `NEW` 窗口、已完成次日锁定与 7 日保留归档、检索溯源（`discovery`）展示及 `👎` 多选负反馈闭环优化 |
| **打卡与专注工具** | 真实自然月圆环打卡日历与历史日只读保护、12 分类/渠道独立打卡时长记忆、全站多 Tab 状态持久化记忆（`uiTabs`）、内置 40/60/20 番茄专注计时器 |

---

## 项目目录结构

```text
ai-learning-hub/
├── index.html                        # 单页应用入口（含导航、Hero、弹窗骨架）
├── app.js                            # 前端状态机、渲染逻辑与 Gist 同步协议
├── styles.css                        # 深/浅主题变量、层级栈与桌面/移动端样式
├── progress.json                     # 默认全局学习进度元数据
├── AGENTS.md                         # 仓库协作规范与三文档同步铁律
├── README.md                         # 项目说明文档
├── data/
│   ├── config.json                   # 统一配置中心（学习/资源/赛道/阅读器/抓源/工具追踪）
│   ├── feedback-rules.json           # 共享负反馈过滤规则库
│   ├── plan.json                     # 赛道、8 大笔记本元数据与 5 渠道精选资源（含溯源）
│   ├── daily-updates.json            # 每日 3 赛道前沿动态简报
│   ├── course-tracks.json            # 8 大阶段、95 课总课程大纲
│   ├── curriculum/                   # 已上线静态课程库（days.json / index.json）
│   ├── kb/                           # NotebookLM 分文件懒加载知识库（index + nb-1..8*.json）
│   └── users/                        # 按用户隔离的进度与个人简报镜像（如 harris/）
├── scripts/
│   ├── discover_daily_feeds.py       # 每日 3 赛道 X / 微信公众号抓源与相关性校验
│   ├── discover_agent_tool_updates.py# Claude / Codex / Antigravity 新功能多渠道追踪
│   ├── fetch_clean_en_markdown.py    # 原站 HTML/GitHub 无损 Markdown 提取 + --audit 门禁
│   ├── sync_kb_notebooks.py          # NotebookLM 知识库分文件增量同步
│   ├── sync_resource_feedback.py     # 管理员 Gist 👎 负反馈聚合与过滤规则更新
│   ├── check_yesterday_progress.py   # 昨日任务完成度校验（防未完成强制跳课）
│   ├── sync_user_workspace.py        # 多用户静态进度与个人简报同步
│   └── fetch_stage_articles.py       # 早期阶段文章抓取脚本（历史保留）
├── docs/
│   ├── PRD.md                        # 产品需求规格说明书
│   ├── DESIGN.md                     # 系统架构与技术设计文档
│   ├── TEST_PLAN.md                  # 功能测试与回归验收文档
│   ├── 2-Month-AI-Study-Plan.md      # 原始学习路线与节奏参考
│   ├── Systematic-AI-Learning-Sites-Guide.md # 系统化 AI 学习网站与 skakarh 课程图谱
│   ├── notebooklm-inventory.md       # NotebookLM 知识库盘点说明文档
│   └── profile.md                    # 个人学习档案与赛道权重说明
├── daily-log/                        # 每日 Markdown 学习日志归档（YYYY-MM-DD.md）
├── assets/infographics/              # 知识库高清信息图（nb-1..nb-6.png）
└── practice/                         # 本地动手实战目录（已在 .gitignore 中隔离）
```

---

## 快速本地运行与回归校验

### 1. 本地预览
在仓库根目录启动静态 HTTP 服务，浏览器访问 `http://127.0.0.1:8765`：

```bash
python3 -m http.server 8765
```

### 2. 发版前回归门禁
```bash
node --check app.js
python3 -m py_compile scripts/discover_daily_feeds.py scripts/discover_agent_tool_updates.py scripts/check_yesterday_progress.py scripts/sync_user_workspace.py scripts/sync_kb_notebooks.py scripts/fetch_clean_en_markdown.py scripts/sync_resource_feedback.py
python3 scripts/fetch_clean_en_markdown.py --audit
```
同时需确保 `data/*.json`、`data/curriculum/*.json` 与 `data/kb/index.json` 合法，且精选资源各渠道无重复 URL。

---

## 每日自动同步流水线

由 `Daily AI Learning Coach` 每日 `00:30 (Asia/Shanghai)` 自动执行：

1. **拉取负反馈**：运行 `scripts/sync_resource_feedback.py` 将管理员 `👎` 反馈聚合进 [data/feedback-rules.json](./data/feedback-rules.json) 并清理规则命中条目；
2. **检索与验真**：并行运行 `scripts/discover_daily_feeds.py`（3 赛道 X / 微信）与 `scripts/discover_agent_tool_updates.py`（Claude / Codex / Antigravity 官方 Release + ≥1万播放教程），写入 `data/plan.json` 与 `data/daily-updates.json`；
3. **知识库增量同步**：新入库资源同步至 NotebookLM 并执行 `scripts/sync_kb_notebooks.py --incremental` 更新 `data/kb/`；
4. **课程 +1 增量**：向 `data/curriculum/days.json` 追加新一课（含零 API Key `practicePlaybook` 与完整 `reviewGuide`）；
5. **个人层同步与部署**：执行 `scripts/check_yesterday_progress.py` 与 `scripts/sync_user_workspace.py --all`，随后提交并推送至 `main` 自动刷新 GitHub Pages。

---

## 文档与配置索引

- **核心工程三文档**：[需求文档 PRD](./docs/PRD.md) · [技术设计 DESIGN](./docs/DESIGN.md) · [测试计划 TEST_PLAN](./docs/TEST_PLAN.md)
- **协作规范**：[AGENTS.md](./AGENTS.md)（含三文档同步铁律与回归门禁）
- **统一配置与过滤规则**：[data/config.json](./data/config.json) · [data/feedback-rules.json](./data/feedback-rules.json)
- **学习路线与参考档案**：[学习计划参考](./docs/2-Month-AI-Study-Plan.md) · [系统化学习网站指南](./docs/Systematic-AI-Learning-Sites-Guide.md) · [NotebookLM 盘点文档](./docs/notebooklm-inventory.md) · [个人学习档案](./docs/profile.md)
