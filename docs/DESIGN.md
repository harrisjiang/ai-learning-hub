# AI Mastery Hub · 系统架构与技术设计文档（DESIGN）

> **文档版本**：v1.28  
> **最后更新**：2026-12-31  
> **关联文档**：[PRD.md](./PRD.md)（产品需求） · [TEST_PLAN.md](./TEST_PLAN.md)（测试验收） · [AGENTS.md](../AGENTS.md)（协作规范）  
> **维护约定**：凡涉及系统架构、数据结构/JSON Schema、同步与冲突合并协议、UI 分层/响应式布局、自动化流水线或抓取脚本设计的改动，**必须**在同一次提交中同步更新本文件（含文末设计变更日志）。

---

## 1. 总体系统架构（零后端静态部署 + 个人云同步）

全站无独立后端服务器，采用 **GitHub Pages 静态托管 + GitHub Private Gist 个人状态存储 + 本地定时任务每日增量构建** 三层解耦架构：

```mermaid
flowchart TB
    subgraph Auto["每日 00:30 自动化构建层（Daily AI Learning Coach）"]
        FB["scripts/sync_resource_feedback.py\n拉取管理员 Gist 👎 负反馈"]
        DISC["scripts/discover_daily_feeds.py\nHN Algolia + GH Search + fxtwitter + 微信验真"]
        MD["scripts/fetch_clean_en_markdown.py\n原站 HTML/MD 提取 + --audit 门禁"]
        KB_SYNC["scripts/sync_kb_notebooks.py\nNotebookLM 分库增量同步"]
        U_SYNC["scripts/sync_user_workspace.py\n按用户合并静态进度镜像"]
    end

    subgraph Repo["GitHub 静态仓库公共数据层（全员共享，单份构建）"]
        CFG["data/config.json\n统一配置中心"]
        RULES["data/feedback-rules.json\n负反馈过滤规则"]
        PLAN["data/plan.json\n路线/笔记本/精选资源+discovery"]
        DAILY["data/daily-updates.json\n每日 3 赛道新闻"]
        CURR["data/curriculum/days.json\nDay 1..N 讲义+Playbook+reviewGuide"]
        KB["data/kb/index.json + nb-1..8*.json\n分库讲义/全文/中文精读包"]
    end

    subgraph Client["浏览器纯静态前端（index.html + app.js + styles.css）"]
        STATE["前端状态机 state + 三层配置合并"]
        LS["localStorage\n按 user_id 命名空间隔离"]
        GIST["GitHub Private Gist\nai-learning-hub-progress-<uid>.json"]
    end

    FB --> RULES
    CFG --> DISC
    RULES --> DISC
    DISC --> PLAN
    KB_SYNC --> KB
    MD --> KB
    CURR --> U_SYNC
    DAILY --> U_SYNC
    Repo --> STATE
    STATE <--> LS
    STATE <--> GIST
    GIST -.->|仅管理员 harris| FB
```

### 核心设计原则
1. **公共内容共享、个人进度隔离**：每日 AI 抓取与课程生成只跑 1 次写入共享 JSON；任意多用户通过各自的 Private Gist 与 `localStorage` 命名空间独立推进 `Day K`，零额外 AI Token 成本。
2. **优雅降级（Zero-Crash Static Boot）**：可选数据文件（`config.json`、`curriculum/days.json`、`course-tracks.json`、`nb-X-zh.json`、`users/<uid>/*`）加载失败时均回退内置默认值，绝不阻塞首页渲染。
3. **零付费 API Key 优先**：所有静态课程 `practicePlaybook` 的 `starterCode` 与 `solutionCode` 强制使用纯 Python 标准库或本地模拟器离线可跑。

---

## 2. 核心数据模型与 Schema 设计

### 2.1 统一配置中心（`data/config.json`）
前端采用 **三层合并策略**：`DEFAULT_APP_CONFIG`（代码兜底） ← `data/config.json`（全站默认） ← `localStorage['ai_mastery_hub_config_overrides_v1']`（浏览器局部覆盖）。
包含 6 大配置段：`study`（目标时长/步长/12 分类默认时长）、`resources`（`newBadgeDays`、`doneRetentionDays`、`pageSize`、`freshnessMaxDays`）、`tracks`（4:3:3 权重与 NB 映射）、`reader`、`automation`、`feedDiscovery`（含 `trackKeywords`、`noiseKeywords`、`requireAiAnchorTracks`、`aiRelevanceAnchors`、`hnQueries`、`ghQueries`）。

### 2.2 静态课程与每日任务模型（`data/curriculum/days.json`）
每课 `Day K` 核心结构：
```json
{
  "dayNumber": 3,
  "courseId": "langgraph-zero-to-hero",
  "badge": "阶段 1 · LangGraph 零基础第 1 课",
  "headline": "...",
  "focusNotebook": "NB-1",
  "focusTrack": "coding",
  "mission": { "input40": "...", "practice60": "...", "review20": "..." },
  "missionLinks": {
    "input40": { "url": "...", "label": "...", "nbCode": "NB-1", "sourceId": "<uuid>", "links": [] }
  },
  "studyTips": ["..."],
  "practicePlaybook": {
    "title": "...", "modeBadge": "🆓 零 API Key 本地可跑",
    "goalPlain": "...", "architectureFlow": "...",
    "prerequisites": [], "steps": [],
    "starterFilename": "...", "starterCode": "...", "solutionCode": "...",
    "expectedConsoleOutput": "...", "troubleshooting": [], "realModelUpgrade": "...", "bonusChallenge": "..."
  },
  "reviewGuide": {
    "question": "...",
    "referenceAnswer": ["1. ...", "2. ...", "3. ..."],
    "summaryTemplate": "【Day K 复盘】...",
    "sourceRefs": [{ "label": "...", "nbCode": "NB-1", "sourceId": "<uuid>" }]
  }
}
```
前端 `resolvePersonalizedBriefEntry(dateStr)` 将共享 `data/daily-updates.json` 的当日 `news[]` 与该用户按 `completed_days` 计算出的 `Day K` 课程（含 `practicePlaybook` 与 `reviewGuide`）动态拼装渲染。

### 2.3 分文件知识库架构（`data/kb/`）
为避免单文件膨胀导致首屏加载缓慢，按笔记本拆分为 3 类按需懒加载文件 + 1 份轻量索引：
- `data/kb/index.json`（~4KB）：8 个笔记本的来源数、全文数、YouTube 数、中文精读数，首屏直接驱动 Hero 卡片与知识库徽章；
- `data/kb/nb-X.json`：该笔记本的精读讲义、思维架构图、来源元数据列表；
- `data/kb/nb-X-sources.json`：来源全文映射 `{ contents: { "<sourceId>": { text, charCount, format?: "markdown" } } }`；
- `data/kb/nb-X-zh.json`：中文实战分析（`analysis: { tldr, keyPoints, practiceSteps, pitfalls }`）与中文全译文（`zhTitle`, `zhContent`）。

### 2.4 精选资源检索溯源与负反馈规则（`data/plan.json` & `data/feedback-rules.json`）
- **资源溯源字段（`resources.<ch>[].discovery`）**：
  `{ source: "hn_algolia" | "github_code_search" | "web_search" | "curated_seed", query, matchedKeywords[], aiAnchors[], discoveredAt, reason? }`
- **共享负反馈规则库（`data/feedback-rules.json`）**：
  `{ blockedUrls[], blockedAuthors[], blockedDomains[], negativeKeywordsByTrack: { global, coding, bio, hardware }, recentDislikes[] }`
- **权限边界设计**：
  - 普通用户的 `👎` 反馈仅存入各自的 Private Gist（`disliked_resources`）并在个人视图即时隐藏；
  - 管理员（`harris`）的 `👎` 反馈由每日自动化脚本 `scripts/sync_resource_feedback.py --user harris --prune-plan` 聚合写入共享 `data/feedback-rules.json` 并清理 `data/plan.json`，避免普通用户个人口味误删公共池内容。

---

## 3. 前端状态持久化与 Gist 双向同步协议

### 3.1 本地按用户命名空间隔离（`storageKeyForUser(baseKey, uid)`）
- `default` 用户使用原 Key 保持向下兼容；具名用户使用 `<baseKey>::u::<uid>`。
- 核心持久化键覆盖：`dailyRecords`、`completedTasks`、`completedResources`、`dislikedResources`、`bookmarkedResources`、`customBookmarkCategories`、`missionsDone`、`completedDays`、`dayLessonMap`、`kbNotes` / `kbNotesMeta`、`kbScrollProgress`、`uiTabs`、`deletedItems`、`lastChosenMinutesByCategory` / `Meta`、`playbookSteps`。

### 3.2 Gist 云同步合并算法（`mergeProgressPayloads`）
云端文件名为 `ai-learning-hub-progress-<username>.json`（`schema_version: 3`），核心冲突解决策略：
1. **防删除复活墓碑（`deleted_items`）**：取消勾选任务/资源、撤销屏蔽（`dislike::<id>`）、取消收藏（`bookmark::<id>`）或删除自定义收藏类别（`bookmark_cat::<id>`）均记录 ISO 时间戳墓碑，仅当对方操作时间严格晚于墓碑时间才允许重新生效；`bookmarked_resources` 按 `updatedAt`/`bookmarkedAt` 取最新修改，`custom_bookmark_categories` 按 `id` 并集融合。
2. **时间戳优先尊重清空（Summary & KB Notes）**：`daily_records[d].summary` 与 `kb_notes[code]` 比较 `summaryUpdatedAt` / `kb_notes_meta[code]`，**仅当本地无时间戳（全新设备）且内容为空时才回填旧云端文本**，彻底杜绝清空总结后被旧云端文本覆盖回弹。
3. **消除网络请求期竞态（`syncWithCloud`）**：拉取 `GET /gists/:id` 返回后再实时调用 `buildProgressPayload()` 构造最新本地快照合并；若同步在途期间又有新编辑，通过 `dirtyWhileInFlight = true` 在 `finally` 中自动补发一次同步；后台重绘时检测 `document.activeElement` 保护当前聚焦输入框不被打断。
4. **阅读滚动与多 Tab 状态合并**：
   - `kb_scroll_progress`：按 `article::<NB>::<sid>` / `guide::<NB>` 键比较 `updatedAt` 取最新滚动比例，上限保留 200 条；新页面强制回顶 `0px`，同页面重开按比例恢复。
   - `ui_tabs`：覆盖 Playbook 代码 Tab（按 `day-K`）、站内精读主 Tab & 上次阅读文章（按 `NB-X`）、原文语言视图 Tab（按篇 + 全局）、精选资源渠道 Tab、路线与总课表筛选 Tab，按 `updatedAt` 合并。

---

## 4. UI 视觉分层、层级栈与响应式设计

### 4.1 主题系统与 Z-Index 层级约定
- 使用 CSS 自定义属性统一驱动 Dark / Light 双主题（`[data-theme="dark"|"light"]`），禁止在弹窗、进度条轨道、微标签中使用硬编码高对比色块。
- **弹窗 Z-Index 严格阶梯**（防遮罩互相覆盖）：
  - Sticky Navbar：`100`
  - Mobile Bottom Dock：`120`
  - 通用 Modal Backdrop / Playbook / Curriculum / Bookmark / Dislike：`300` ~ `340`（`#bookmark-modal` 与 `#dislike-modal` 为 `340`）
  - 站内精读阅读器（`#kb-reader-modal`）：`320`
  - 时长选择确认弹窗（`#duration-modal`）：**`380`**（确保从精读阅读器内点击打卡时浮于顶层）
  - Toast 提示：`400`；Confetti Canvas：`999`

### 4.2 布局与手机竖屏适配设计
- **桌面端 Hero 比例**：`.hero-grid` 采用对称 `50% / 50%`（`minmax(0, 1fr) minmax(0, 1fr)`，1220px 容器），左侧进度环 `144px` 留足安全内边距、目标说明置底；右侧 3 张 KPI 卡片保持约 `366px` 净宽使明细芯片单行展示、左右高度协调。
- **手机竖屏断点（`<= 680px` & `<= 390px`）**：
  - 启用 `viewport-fit=cover` 适配刘海屏与底部手势安全区；
  - 顶部栏收紧防溢出，主导航转为**底部固定 5 项毛玻璃导航栏**（单手可触），Toast 自动抬高至底栏上方；
  - 日历压缩至 7 列 `32px` 圆环适配 375px 屏宽；渠道/赛道/状态筛选栏与精读侧栏支持横向滑动；三大重内容弹窗（精读/Playbook/总课表）切换为 `100dvh` 满屏视图。
- **页面刷新回顶设计**：全局设置 `history.scrollRestoration = 'manual'`，站内锚点改为平滑滚动不写入残留 `#hash`，刷新启动强制回到 `y = 0`（不影响站内精读阅读器内单篇文章进度记忆）。

---

## 5. 英文原文无损提取与防退化设计（`scripts/fetch_clean_en_markdown.py`）

1. **真实 `Content-Type` 识别**：优先判断 `text/markdown` / `text/plain` 响应（如 Google Gemini Docs、OpenAI Docs `.md`），原生 Markdown 直接直通不经 `HTMLParser`，彻底避免整篇换行被压扁成单行。
2. **Void-Tag 安全的语义 DOM 解析器**：
   - 正确处理 HTML5 自闭合标签（`img/br/hr/input/meta` 等）不偏移 `target_depth` 与 `skip_depth`；
   - 将原站自定义语义组件无损映射为标准 Markdown：`meta-row` + `series-banner` → 单引用块；`article-learn-box` → `### What You Will Learn` + 无序列表；`qp-tldr-box` / `role="note"` → `> **⚡ Quick Answer**` 引用块；紧凑化 ASCII 箭头流程图；过滤 `article-cat-badge`、`author-box`、`clap-section`、`related-section` 等噪音区。
3. **GitHub README 嵌入 HTML 清洗**：在保护代码块围栏的前提下，将 `<h1..h4>`、`<a href>`、`<details>/<summary>`、徽章 `<img>` 与空锚点 `<a id="..."></a>` 转为纯 Markdown。
4. **自动化结构门禁（`--audit`）**：每次发版必跑 6 项硬校验（围栏成对、无 >2500 字压扁单行、非空标题、代码块外零残留 HTML、零未格式化语义块/广告污染、无双空行流程图），当前 **37/37 全通过**；且 `scripts/sync_kb_notebooks.py` 增量同步时强制保留已有来源的 `format: "markdown"` 标记，避免后续同步冲刷原生 Markdown 格式。

---

## 6. 自动化流水线设计（Daily AI Learning Coach）

每日 `00:30 (Asia/Shanghai)` 执行顺序：
1. **拉取负反馈**：`scripts/sync_resource_feedback.py --user harris --prune-plan` → 更新 `data/feedback-rules.json` 并清理 `data/plan.json`；
2. **检索与验真**：并行运行 `scripts/discover_daily_feeds.py`（3 赛道 + Personal Agents + 多 Agent 编排 X/微信检索词，含 `aiRelevanceAnchors` 过滤）与 `scripts/discover_agent_tool_updates.py`（读取 `config.json -> agentToolWatch`，覆盖 Coding Agents + Personal Agents `Claude Duet`/`OpenAI Dots`/`Grok Bot` + 多 Agent 编排器 `orca-paseo`/`multi-agent-orchestrators` + `trackBilibiliQueries` 三赛道 B 站双排序检索，并在截断前执行 `feedback-rules.json` 与 `bilibiliNoiseKeywords` 过滤）+ 不足时 `search_web` / `weixin-reader` 兜底；
3. **知识库增量同步**：新入库 YouTube / Blog / 微信全文同步入 `NB-4/7/8` 并跑 `scripts/sync_kb_notebooks.py --incremental`；
4. **课程 +1 增量**：向 `data/curriculum/days.json` 追加 `Day N+1`（含本地实跑通过的零 API Key `practicePlaybook` 与完整 `reviewGuide`）；
5. **个人层零 Token 同步**：运行 `scripts/check_yesterday_progress.py --user harris` 与 `scripts/sync_user_workspace.py --all`；
6. **分步提交部署**：依次执行 `git status` → `git add` → `git commit` → `git push origin main` 刷新 GitHub Pages。

---

## 7. 设计变更日志（Changelog）

| 日期 | 版本 | 架构 / 设计变更摘要 | 关联 Commit |
|---|---|---|---|
| 2026-12-23 | v1.16 | 建立完整技术与架构设计基线文档 `docs/DESIGN.md`，系统沉淀零后端三层架构、全量数据 Schema（含 `reviewGuide` / `discovery` / `feedback-rules`）、Gist 同步与防清空回弹合并协议、`uiTabs` 与阅读进度状态机、UI 层级栈与手机竖屏响应式规范、英文原文提取器与 `--audit` 门禁及每日 00:30 自动化流水线 | `98f68fe` |
| 2026-12-23 | v1.17 | 加固 `scripts/sync_kb_notebooks.py` 增量同步保留既有来源的 `format: "markdown"` 元数据；将 4 篇 AlphaFold 零基础从浅入深核心资源纳入 `NB-7` 知识库、`fetch_clean_en_markdown.py` 巡检白名单（37/37）与 Day 27 课程直链 | `161fe95` |
| 2026-12-25 | v1.18 | 在 `data/config.json` 扩展 `agentToolWatch` 配置段并新增 `scripts/discover_agent_tool_updates.py`（GitHub Releases + YouTube 观看页实测播放量/日期 + B站搜索 API + GitHub 微信检索），前端 `DISCOVERY_SOURCE_LABELS` 扩展支持 `youtube_search`/`bilibili_search`/`agent_tool_watch`，全链路接入每日 00:30 自动化 | `d05acfc` |
| 2026-12-25 | v1.19 | 项目主目录迁移至 `/Users/harris/Antigravity/ai-learning-hub`，统一纳入 `practice/`（`.gitignore` 本地隔离）与 `docs/notebooklm-inventory.md`，同步切换自动化任务工作区路径 | `15151be` |
| 2026-12-25 | v1.20 | 仓库目录规范化整理：根目录仅保留入口/配置/协作文档，学习计划、学习网站指南与个人档案统一归档至 `docs/`，升级 `README.md` 目录结构与自动化流水线说明 | `3a7f5f5` |
| 2026-12-25 | v1.21 | 修复精选资源网格横向溢出：全断点（桌面 3 列 / 平板 2 列 / 手机 1 列）统一使用 `minmax(0, 1fr)`，`.res-card` 增设 `min-width: 0; max-width: 100%` 及文案 `overflow-wrap: anywhere`，`.res-provenance` 改为 `display: block` 配合 `text-overflow: ellipsis` 截断，修正移动端 `.resource-card` 选择器笔误为 `.res-card`，并升级 `styles.css?v=20261225a` | `cc57c48` |
| 2026-12-27 | v1.22 | 修复每日自动化工作区与 `gh` CLI 劫持故障：`sidecar.json` 切换为独立新会话模式并补齐绝对路径脚本白名单及 3 日动态去重约束；在 `check_yesterday_progress.py`、`sync_resource_feedback.py`、`discover_daily_feeds.py`、`discover_agent_tool_updates.py`、`sync_user_workspace.py` 中统一引入 `resolve_gh_bin()`（支持 `GH_BIN` 覆写并优先使用 `/opt/homebrew/bin/gh` 或 `/usr/local/bin/gh`），彻底规避 Antigravity 插件 shim 失效 `GH_TOKEN` 劫持 | `90a37d4` |
| 2026-12-27 | v1.23 | 今日简报日期切换栏改为 7 天按周分页（`state.briefWeekPage`）：从倒序 `data.entries` 切片并反转为正序显示，配 `‹`/`›` 箭头（`.date-nav-btn`）与历史周 `最新` 返回胶囊（`.date-nav-latest`）；移动端固定两侧箭头、日期轨道 `.date-pills-track` 独立横滑；同步升级 `styles.css?v=20261227a` 与 `app.js?v=20261227a` | `75f5325` |
| 2026-12-27 | v1.24 | 收敛 `#daily-brief .section-head` 桌面端为单行 `flex-wrap: nowrap`、右侧 `.daily-meta-bar` 纵向右对齐叠加同步时间与 7 日周切换；`.date-pill` 升级为双行 `MM-DD` + `周一..周日` 胶囊并新增 `.weekend` 深浅主题暖色令牌；升级 `styles.css?v=20261227b` 与 `app.js?v=20261227b` | `44598a5` |
| 2026-12-29 | v1.25 | 修复 `Daily AI Learning Coach` Step 7 Git 提权指令（移除 `/Library/Developer/CommandLineTools/usr/bin/git` 路径偏差，统一 `BypassSandbox=true` 直调 `git` 命中 `Commands outside sandbox` 白名单），并在提交前增加 5 渠道必填字段 Schema 校验防止漏写 `title`/`tag`/`viewsLabel`/`tool`/`org` 导致前端 `undefined` | `7d66668` |
| 2026-12-29 | v1.26 | 升级 `data/config.json` 与 `scripts/discover_agent_tool_updates.py`：引入截断前负反馈/营销噪声/AI 锚点过滤、`order=pubdate+click` 双排序去重 B 站检索、`trackBilibiliQueries` 三赛道覆盖、12 条微信检索词、3 大 Personal Agent（`Claude Duet`/`OpenAI Dots`/`Grok Bot`）追踪，并将 `bio` 词 `chai` 精确化为 `chai-1/2/3/discovery` 消除 `chain` 误匹配 | `8635a3c` |
| 2026-12-30 | v1.27 | 精选资源收藏架构设计：在 `data/config.json` 新增 `resources.bookmarkCategories` 并在前端 `DEFAULT_APP_CONFIG` 兜底；本地新增 `BOOKMARKED_RESOURCES_KEY`/`BOOKMARK_CATEGORIES_KEY`，Gist 合并新增 `bookmarked_resources`/`custom_bookmark_categories` 与 `bookmark::`/`bookmark_cat::` 墓碑协议；卡片右上角重构为 `.res-card-actions`（`☆/★` + `👎`，`.res-badges` `padding-right: 68px`），新增非嵌套 `.res-bookmark-banner`、`#resource-bookmark-bar` 与 `#bookmark-modal`（`z-index: 340`），深浅主题与移动端竖屏横滑适配，升级 `?v=20261230a` | `92402d0` |
| 2026-12-31 | v1.28 | 扩展 `data/config.json` 多 Agent 编排自动追踪配置（`trackKeywords.coding` +15 词、`hnQueries` +6、`ghQueries` +8、`trackBilibiliQueries.coding` +2、`agentToolWatch.tools` 新增 `orca-paseo` 与 `multi-agent-orchestrators`）；全渠道入库 +29 条实时验真资源（GitHub API / YouTube 观看页 / Bilibili API / fxtwitter / 微信 HTML），并向 `NB-4` 增量同步 5 份旗舰 README（`file` 上传）与 2 个 YouTube 视频（168/168，全库 542/542） | 本次提交 |
