# AI Mastery Hub · 产品需求规格说明书（PRD）

> **文档版本**：v1.28  
> **最后更新**：2026-12-31  
> **线上地址**：https://harrisjiang.github.io/ai-learning-hub/  
> **维护约定**：每次新增、修改或删除功能需求/配置项时，**必须**在同一次提交中同步更新本文件（含文末变更日志）、[DESIGN.md](./DESIGN.md) 与 [TEST_PLAN.md](./TEST_PLAN.md)。

---

## 1. 产品定位与整体架构

### 1.1 产品定位
面向零基础到生产级实战的个人/小团队 AI 持续学习与每日情报工作台，取消固定 60 天硬期限，聚焦三大核心赛道（配比约 **40% : 30% : 30%**）：
- **AI 编程与多智能体工程（`coding` · 40%）**：Claude Code、Google Antigravity、OpenAI Codex、Cursor、LangGraph、MCP、Skills、Evals、Agent Harness。
- **AI 医疗与生物研发（`bio` · 30%）**：AlphaFold 3 / Kinome、Boltz-2、Chai-1、Evo 2、MedGemma 2、湿实验 RL、FHIR Agent、FDA SaMD 合规。
- **AIoT与AI硬件（`hardware` · 30%）**：ESP32（S31 / P4 / S3 × MCP / ZeroCode AI）、RPi 5 + Hailo-8、Jetson、PyTorch ExecuTorch、具身智能/触觉硬件、网球/羽毛球运动 AI 硬件。（注：全站统一写作 `AIoT与AI硬件`，`AIoT` 与 `与` 之间无空格。）

### 1.2 核心架构：“公共情报与静态课程共享 + 个人进度隔离”
全站采用 **零后端静态部署（GitHub Pages）+ GitHub Private Gist 云同步** 架构：

```mermaid
flowchart LR
    subgraph Shared["公共层（全员共享 · 每日 00:30 仅跑 1 次）"]
        CFG["data/config.json\n统一配置中心"]
        PLAN["data/plan.json\n路线/笔记本/5渠道精选资源"]
        DAILY["data/daily-updates.json\n每日3赛道前沿新闻"]
        CURR["data/curriculum/days.json\n静态课程库 Day 1 -> Day N"]
        TRACKS["data/course-tracks.json\n95课总课程大纲"]
        KB["data/kb/nb-1..8*.json\nNotebookLM 分文件知识库"]
    end

    subgraph Personal["个人层（按 user_id 隔离）"]
        GIST["GitHub Private Gist\nai-learning-hub-progress-<uid>.json"]
        LS["浏览器 localStorage\n按 uid 命名空间隔离"]
        UDIR["data/users/<uid>/\nprogress.json & daily-updates.json"]
    end

    Shared --> UI["GitHub Pages 前端 (index.html + app.js + styles.css)"]
    Personal --> UI
```

---

## 2. 功能需求清单（FR-01 ~ FR-12）

### FR-01 · 顶部导航、主题切换与全局搜索（`#cmdk-modal`）
- **导航跳转与刷新回顶**：顶部固定导航覆盖「今日简报 / 学习日历 / 分阶段路线 / 知识库 / 精选资源」，提供多用户云同步状态胶囊、一键刷新数据、深/浅主题切换、快速搜索入口；启用 `history.scrollRestoration = 'manual'` 且站内锚点平滑滚动不残留 URL `#hash`，确保每次刷新页面都干净回到页面顶部起点（`y = 0`）。
- **深浅主题适配**：支持 Dark / Light 主题切换并持久化至 `localStorage`；进度条轨道、微标签、弹窗背景等均按主题变量自适应，不得出现突兀的硬编码白底或黑字。
- **命令面板（`⌘K` / `Ctrl+K`）**：全局检索课程阶段、NotebookLM 笔记本、精选资源，支持键盘 `Esc` 关闭并直达目标区域或链接。

### FR-02 · 今日学习简报与三项任务打卡（`#daily-brief`）
- **40 + 60 + 20 每日结构**：
  - `input40`：40 分钟输入精读（零基础前置桥接 + 1 个原子概念）
  - `practice60`：60 分钟动手实战（配备零 API Key Playbook）
  - `review20`：20 分钟复盘沉淀（每课内置**默认折叠的参考答案与出处抽屉 `reviewGuide`**，含大白话要点解析、可点击直达站内精读的原文/讲义出处芯片，以及「一键填入当日学习总结」（直接覆盖写入当日总结）与「复制复盘模板」按钮，鼓励先独立思考再对照自查）
- **交互分离规则**：
  - 点击任务卡片/标题/子链接 → **直接跳转对应资料**（若命中站内 NotebookLM 来源，则优先打开站内精读；若一项任务提及多篇资料，渲染 `missionLinks.<slot>.links` 多链接按钮，确保无缺失阅读材料）。
  - **仅点击最左侧复选框** → 触发学习时长选择弹窗并标记完成/取消完成。
- **严禁强制跳课 & 按账号自动分课**：
  - 只有当前一天三项任务（`input40` / `practice60` / `review20`）**全部勾选完成**，才记录进 `completed_days` 并推进到下一课 `Day K+1`；否则保持当前课题延续巩固。
  - 前端根据当前登录用户各自的 `completed_days` 与 `dayLessonMap`，从共享 `data/curriculum/days.json` 自动展示属于该用户的 `Day K` 课程，同时叠加共享 `data/daily-updates.json` 的当日 3 赛道前沿新闻。
- **历史简报只读锁与按周分页切换**：
  - 简报日期栏默认仅展示 **1 周（7 天，按从早到晚顺序排列）**，桌面端与标题保持**同一行左右对齐**；每个日期采用紧凑 **`MM-DD`** 格式（不显示年份，悬停显示完整日期），上方标注 **周几**（`周一`–`周日`），**周六/周日**以暖色高亮区分；配备 `‹`（前一周 / 更早）与 `›`（后一周 / 更新）箭头切换，浏览历史周时显示 `最新` 快捷胶囊一键跳回最新一周；
  - 当所选简报日期 `< today` 时，显示 `🔒 历史只读`，**禁止修改历史日任务勾选状态**，但所有阅读链接与动手实战 Playbook 仍可正常点击查看。
- **任务与当日记录严格一致**：同一任务只能对应当日清单中的唯一一条记录，勾选与取消勾选同步增删，禁止重复记录或残留旧记录。
- **三大赛道最新精选动态**：每条带赛道标识，点击时若已同步入 NotebookLM 且存在有效站内原文则走站内精读，否则直接打开外部原文链接。

### FR-03 · 零 API Key 交互式动手实战 Playbook（`#playbook-modal`）
- **零成本门槛**：所有每日实战（含静态课程库 30 课及后续每日新增课）必须 100% 支持**零付费 API Key、纯 Python 标准库本地离线可运行**（内置 Mock / 模拟器或零依赖引擎，如 `MiniStateGraph` 支持裸跑或 `pip install langgraph` 无缝切换）。
- **弹窗模块构成**：
  1. 大白话目标（`goalPlain`）与 ASCII 架构流程图（`architectureFlow`）
  2. 前置环境检查命令（一键复制）
  3. 分步引导卡片（带步骤解释、命令、预期输出、持久化步骤勾选进度条）
  4. 代码工作区三标签切换：**Starter 骨架（带 2–3 处引导 TODO） / Solution 完整答案 / 预期控制台输出**，支持一键复制、一键下载 `.py` 源码文件，且**按用户 × 按课自动记住上次查看的 Tab**（切换标签或勾选步骤时同时保持当前滚动位置不回顶）
  5. 常见报错排错 FAQ（`troubleshooting`）
  6. 免费真模型升级说明（Ollama / 免费 Gemini AI Studio）与进阶挑战（`bonusChallenge`）
- **双入口**：既可从「今日简报 `practice60`」打开，也可从「总课程计划（FR-04）」任意已导入课程的讲义页直接打开对应 `Day N` 的 Playbook。

### FR-04 · 总体课程计划与逐日课表（`#curriculum-modal`）
- **全景总纲**：基于 `data/course-tracks.json` 展示全部 8 大阶段、**95 课**完整路线图，显示各阶段及全局的“已导入 / 总课时”百分比。
- **两态区分**：
  - **已导入可学（当前 Day 1 – Day 30，后续每日 +1 课）**：可点击进入弹窗内 **Lesson Viewer（课程讲义视图）**，查看 40+60+20 任务、学习要点、全部直链、默认折叠的复盘参考答案与出处（`reviewGuide`），并一键启动该课的 **动手实战 Playbook**。
  - **未导入课程（Day 31 – Day 95）**：统一展示 `⏳ Coming Soon` 状态徽章，不可点击空页。
- **双维度筛选**：支持按状态（`全部 / 已导入可学 / Coming Soon`）与按赛道（`全部 / AI 编程 / AI 医疗生物 / AIoT与AI硬件`）组合筛选。

### FR-05 · 真实日历打卡与历史日详情（`#tracker`）
- **取消 60 天硬限制**：采用真实自然月日历（支持上下切换月份），长期持续记录每日学习。
- **简洁圆环进度**：每日格子以极简圆环 SVG 展示当日学习分钟数占每日目标（默认 `120m`，读取 `config.json`）的比例，满目标呈绿色达标态；**不显示时钟指针**、**不可手动直接改进度**。
- **历史日点击限制**：仅**今天及过去历史日**可点击查看详情，未来日期禁用。
- **当日详情面板**：
  - 自动汇总当日完成清单（涵盖**每日三项任务 + 路线任务 + 站内精读 + 精选资源完成项**），清单项可点击直达原链接；
  - 提供**可编辑并自动保存/云同步的「当日学习总结」**文本框；
  - Hero 区域与日历联动展示：今日进度环（放大内径避免环内文字与描边重叠，目标达标状态清晰置底）、累计学习卡片（含日均时长、通关课数、达标天数）、**已完成内容分类明细卡片**（拆分统计每日任务 / 站内精读 / 精选资源 / 路线任务 / 专注计时）、**知识库实时来源统计卡片**（动态读取同步全文数、中文精读数与三赛道分布）、连续打卡天数（Streak）。

### FR-06 · 自定义打卡时长与分分类/分渠道记忆（`#duration-modal`）
- **步长与交互**：勾选任何学习项时弹出时长选择器，按配置步长（默认 `10 分钟`）支持 `+/-`、滑块、快捷胶囊与数字输入。
- **12 分类/渠道独立记忆**：
  - 今日任务 3 类：`mission:input40`（默认 40m）、`mission:practice60`（60m）、`mission:review20`（20m）
  - 路线与知识库 4 类：`roadmap:task`（40m）、`kb:guide`（30m）、`kb:article`（20m）、`kb:youtube`（30m）
  - 精选资源 5 渠道：`resource:youtube`（30m）、`resource:bilibili`（30m）、`resource:blogs`（20m）、`resource:x`（10m）、`resource:wechat`（20m）
- **缺省规则**：首次记录取 `config.json` 对应分类缺省值；用户修改确认后，该分类独立记住上次时长，并随 `lastChosenMinutesByCategory` + `lastChosenMinutesMeta` 同步到云端 Gist。

### FR-07 · 站内知识库精读阅读器（`#kb-reader-modal` & `#notebooks`）
- **分文件按需加载**：8 大 NotebookLM 知识库（`NB-1` ~ `NB-8`，共 **483 篇**有效全文来源，含 Day 1–30 已上线全部课程资源及 AlphaFold 零基础 4 阶段入门系列全覆盖）拆分为独立文件 `data/kb/nb-X.json`、`data/kb/nb-X-sources.json` 及可选中文分析译文 `data/kb/nb-X-zh.json`，配合轻量索引 `data/kb/index.json` 避免单文件膨胀。
- **已上线课程资源站内精读绑定**：所有已导入课程（Day 1–30 含 `skakarh.com` LangGraph 12 课、Claude Code / Codex / MCP / Agentic QA 系列、LangChain Academy、Hugging Face Learn、Hamel Husain Evals、TeachOpenCADD、Evo 2、Random Nerd Tutorials、Edge Impulse ESP32、Tennis Tracking 等）均已批量入库 NotebookLM 并绑定 `nbCode` + `sourceId`，在「今日简报」「总课程计划」「日历历史详情」中点击即可直接打开站内精读。
- **布局与交互**：左侧紧凑导航栏列出 8 个知识库（带三赛道色点与来源数）及当前库目录/检索，右侧为沉浸阅读区（支持 `A+` 大字号切换与跳转 NotebookLM 原库追问）。
- **三大标签页**：
  1. `精读讲义`：核心心智模型、知识架构图、核心技术拆解、动手实验与自测题。
  2. `全部来源`：支持关键词搜索、按文档/YouTube 过滤；点击任意来源可在站内直接阅读原文全文。
  3. `图谱 & 笔记`：信息图展示 + 按笔记本保存并云同步的个人学习笔记。
- **中文实战分析与三模切换（全站 92 篇已覆盖：NB-1 全量 63/63 + Day 1–30 全部已上线课程 + AlphaFold 零基础 4 站入门系列 100% 覆盖）**：
  - 打开含中文翻译数据的原文（覆盖 `NB-1` 63 篇、`NB-2` 10 篇、`NB-3` 3 篇、`NB-4` 6 篇、`NB-7` 7 篇、`NB-8` 3 篇）时，顶部固定展示可折叠的 **`🧭 中文实战分析`** 卡片（TL;DR、关键技术要点、动手实践步骤、工程避坑与适用边界）；
  - 正文支持 **`中文版` / `英文原文` / `双语对照`** 一键切换，完整保留代码块、表格与标题层级；课程文章（37 篇可直抓原站/官方 `.md`/GitHub 课程）通过 [scripts/fetch_clean_en_markdown.py](../scripts/fetch_clean_en_markdown.py) 直接按真实 `Content-Type`（原生 `.md` 走直通、HTML 走无 Void-Tag 漂移的 DOM 解析器）无损提取原生 Markdown（标记 `format: "markdown"`），自动将文章作者/系列元信息、学习要点清单（`article-learn-box`）与 TL;DR 速答卡片（`qp-tldr-box` / `role="note"`）还原为标准引用块/标题/列表、紧凑化 ASCII 流程图、剥离底部作者广告与相关推荐卡片、转换 GitHub README 嵌入 HTML，并内置 `--audit` 自动化结构门禁（37/37 零异常）防排版退化。
- **YouTube 来源处理**：站内展示视频元数据、直达链接与 NotebookLM 抽取的字幕/全文文本，方便边看边精读。
- **按用户 × 按页面独立阅读进度记忆**：对每个登录用户的每篇精读原文（`article::<NB>::<sourceId>`）与每本讲义（`guide::<NB>`）独立记录滚动比例（本地按账号隔离存储 + 同步至个人 Private Gist `kb_scroll_progress`）；打开新页面默认从顶部（`scrollTop = 0`）开始，重新打开同一篇历史未读完页面时自动恢复到上次阅读百分比并轻提示，切换中/英/双语模式时也按比例保持当前阅读位置。

### FR-08 · 精选资源库与多渠道管理（`#resources`）
- **5 大渠道标签**：`YouTube 严选`（标题无尾随 `✅` 勾号）、`Bilibili 实战`（严禁显示“召回”字样）、`官方深度博客`、`X 趋势与热帖`、`微信公众号精选`。
- **三赛道标识与内容均衡**：每条资源清晰标注所属赛道（`AI 编程` / `AI 医疗生物` / `AIoT与AI硬件`），整体维持约 4:3:3 比例，并重点覆盖 ESP32 等硬件创新。
- **内容质量红线**：
  - 所有条目标注精确 `publishDate`（6 个月内，经典基座课除外）；
  - **YouTube**：6 个月内且播放量 ≥ 10,000；
  - **官方博客**：仅收单篇高质量文章直链 + 中文摘要 + 原文摘录，严禁放官网首页/列表页；
  - **X 帖子**：仅收真实高关注单条帖子（`https://x.com/<user>/status/<id>`）+ 摘要与摘录，严禁仅放账号主页；
  - **微信公众号**：仅收实测可访问的真实原文直链（`https://mp.weixin.qq.com/s/...`），**点击卡片直接跳转微信原文链接**，严禁放“搜一搜”链接，去掉多余“全文实测可访问”提示条。
- **分页与状态筛选**：紧凑单行工具栏（去掉“重置已学”按钮），支持按状态（`全部 / 未完成 / 已完成`）、赛道、关键词搜索及多页分页（每页默认 9 条，可配置）。
- **纯前端 `NEW` 微标签**：
  - 数据仅记录客观入库日期 `addedDate`；
  - 前端按 `config.json` 的 `resources.newBadgeDays`（默认 `1` 天，可配 `3`/`7`/`0`）动态计算天数差；
  - 在窗口内的条目**自动置顶排序**，并在**标题末尾内联显示小巧柔和的 `.res-new-tag` 微胶囊**（无刺眼渐变与卡片红框）。
- **检索溯源展示（`discovery`）与「👎 不喜欢」负反馈闭环**：
  - 每条精选资源记录并展示 `discovery` 检索溯源信息（发现渠道、搜索词 Query、命中关键词与 AI 锚点词），卡片内联显示紧凑溯源标签、悬浮可看完整搜索词；
  - 每张卡片右上角提供 `👎` 按钮，点击弹出反馈窗口展示该来源的完整检索溯源，支持**多选 6 类不喜欢原因**（`与 AI/本赛道无关`、`赛道分类不准`、`软文/广告/缺干货`、`内容过时`、`内容重复`、`屏蔽此公众号/作者`）、填写**自定义排除词**与补充备注；
  - 确认后立即从当前列表隐藏、移入 `已屏蔽` 筛选页（支持随时 `↩ 恢复`）并按账号隔离同步至个人 Private Gist（`disliked_resources`）；
  - 每日 `00:30` 自动任务在抓源前先执行 [scripts/sync_resource_feedback.py](../scripts/sync_resource_feedback.py) 将用户负反馈聚合入 [data/feedback-rules.json](../data/feedback-rules.json)（屏蔽 URL/作者/域名、分赛道负向关键词、近期负反馈案例），并配合 `data/config.json` 的 `aiRelevanceAnchors` 强锚点校验（例如 `bio` 赛道必须同时命中 AI/算法/模型锚点词，彻底杜绝纯 FDA 常规药政公告等非 AI 内容混入）。
- **已完成资源 7 日保留与次日锁定**：
  - 完成当天（Day 0）：保留在列表，可取消勾选或修改；
  - 次日起至第 6 天（Day 1–6）：复选框显示 `🔒` 只读锁定，不可再改状态，并提示剩余隐藏天数；
  - 满 `doneRetentionDays`（默认第 7 天起）：自动从精选资源列表隐藏归档，**但历史日历当日完成清单中永久保留**。
- **⭐ 精选资源收藏与分类反复学习**：
  - 每张未屏蔽资源卡片右上角与 `👎` 并列提供 `☆`/`★` 收藏按钮（`.res-card-actions`），点击弹出 `#bookmark-modal` 选择收藏类别并可填写复盘备注；
  - `data/config.json -> resources.bookmarkCategories` 内置 6 个预设学习类别（`🧠 核心必学`、`🛠️ 动手实战`、`🏗️ 架构参考`、`⚡ 工具与效率`、`🔁 高频复盘`、`📌 稍后精读`），支持用户新建/删除**自定义类别**并按账号云同步；
  - 状态筛选栏新增 **`⭐ 已收藏`** 标签，切换后展示类别筛选条（含计数与空态弱化）并在当前处于单渠道时提供「🌐 查看全渠道收藏」快捷跳转，同时支持搜索收藏类别名与复盘备注；
  - **7 日归档豁免**：已收藏资源即使标记完成超过 `doneRetentionDays`（默认 7 天），仍永久保留在 `⭐ 已收藏` 视图中并标注「收藏永久保留」，方便随时反复学习。

### FR-09 · 多用户账号体系与 GitHub Private Gist 云同步（`#sync-modal`）
- **多用户隔离**：支持添加/切换多个账号（`user_id`），每个账号绑定独立的本地命名空间与独立的 GitHub Private Gist 文件 `ai-learning-hub-progress-<user_id>.json`。
- **多浏览器无缝同步**：配置 GitHub Fine-grained / Classic PAT（仅需 `gist` 权限）后自动防抖上传、打开页面自动拉取合并；支持生成「一键免配置登录链接（URL Hash）」在手机/其他浏览器秒登。
- **冲突合并与墓碑机制**：合并本地与云端记录时保留所有历史完成项，同时用 `deletedItems` 时间戳墓碑（含 `bookmark::` 与 `bookmark_cat::` 墓碑）确保主动删除的完成项、收藏（`bookmarked_resources`）与自定义收藏类别（`custom_bookmark_categories`）不会被旧端同步复活；支持手动 JSON 导出/导入备份（含收藏与自定义类别）。
- **多标签状态记忆（`uiTabs`）**：所有多 Tab 页面与弹窗（Playbook 代码区 `Starter / Solution / Output` 按课记忆、站内精读主 Tab `精读讲义 / 全库原文 / 全部来源 / 图谱笔记` 按笔记本记忆、原文语言视图 `中文版 / 英文原文 / 双语对照` 按篇+全局记忆、精选资源渠道 Tab、分阶段路线赛道 Tab、总体课程计划筛选 Tab）均按用户隔离持久化至 `localStorage` 并同步至个人 Private Gist（`ui_tabs`），再次进入页面时自动停留在上次查看的 Tab，不重置回第一个 Tab。

### FR-10 · 统一配置中心（`data/config.json`）
- 将原本散落在前端 JS 与后端脚本中的配置统一收口至 [data/config.json](../data/config.json)，包含 6 大模块：`study`、`resources`、`tracks`、`reader`、`automation`、`feedDiscovery`（及三大工具追踪段 `agentToolWatch`）。
- 前端实现三层配置合并：`DEFAULT_APP_CONFIG`（内置兜底） ← `data/config.json`（全站默认） ← `localStorage['ai_mastery_hub_config_overrides_v1']`（个人覆盖），为后续上线 **⚙️ 网页统一配置界面** 预留完整读写底座。

### FR-11 · 每日 00:30 自动化更新与知识库增量同步
- **定时任务**：`Daily AI Learning Coach` 每日 `00:30 (Asia/Shanghai)` 自动运行（以新会话直接锚定 `/Users/harris/Antigravity/ai-learning-hub`，禁用旧目录锁定的 `--reuse-conversation`，并对近 3 日前沿动态去重），配合宿主机 `Commands outside sandbox` 最小权限白名单实现端到端全自动。
- **共享层（每日仅跑 1 次）**：
  1. 联网检索近 24–48 小时 3 赛道 4–6 条权威动态写入 `data/daily-updates.json` 与 `daily-log/<YYYY-MM-DD>.md`；
  2. 执行 `scripts/discover_daily_feeds.py`（3 赛道 + Personal Agents + 多 Agent 编排的 X 与微信检索词）与 **`scripts/discover_agent_tool_updates.py`**（读取 `config.json -> agentToolWatch`，专项追踪 **Claude/Claude Code、OpenAI Codex、Google Antigravity**、**Personal Agents（Claude Duet、OpenAI Dots、Grok Bot）** 及 **多 Agent 编排器（Orca / Paseo / Conductor / Vibe Kanban / Claude Squad / Paradev / Gas Town / Paperclip）** 的官方 Release/公告及全网实测 ≥1万播放 YouTube / B站教程，**并内置 `trackBilibiliQueries` 三赛道 B 站双排序检索与前置负反馈/噪声过滤**），不足 3 条时强制用 `search_web` + `weixin-reader` MCP 兜底，写入 `data/plan.json`（含 `addedDate` 与完整 `discovery` 溯源）；
  3. 将新增 YouTube / 官方博客 / 微信公众号全文同步到对应赛道 NotebookLM（`NB-4` / `NB-7` / `NB-8`，立即清理任何 `http` 原始链接无效源），并执行 `python3 scripts/sync_kb_notebooks.py --incremental` 增量更新 `data/kb/`；
  4. 向 `data/curriculum/days.json` 增量追加 **+1 课静态讲义**（纯 Python 零 API Key 可运行 `practicePlaybook` 验证通过，且必须配齐 `review20` 折叠参考答案 `reviewGuide`）；
  5. 周日额外执行 1 次高优笔记本 Deep Research 快速增量刷新（`topics.json`）。
- **个人层（零 AI Token 成本）**：运行 `scripts/check_yesterday_progress.py --user <uid>` 与 `scripts/sync_user_workspace.py --all` 同步各用户进度目录。
- **自动部署**：分步执行 `git status` → `git add` → `git commit` → `git push origin main` 自动刷新 GitHub Pages。

### FR-12 · 番茄专注计时器（`#tracker`）
- 内置 40 分钟（精读）/ 60 分钟（实战）/ 20 分钟（复盘）一键预设，支持开始、暂停、重置，并将专注学习时长计入当日学习统计。

---

## 3. 核心数据文件字典

| 路径 | 职责 | 更新频率 |
|---|---|---|
| `data/config.json` | 统一配置中心（学习/资源/赛道/阅读器/自动化/抓源关键字） | 按需维护 |
| `data/plan.json` | 赛道定义、8 大笔记本元数据、阶段路线、5 大渠道精选资源 | 每日增量 |
| `data/daily-updates.json` | 公共 3 赛道每日新闻简报与最新日期（保留近 365 条） | 每日增量 |
| `data/course-tracks.json` | 8 大阶段、95 课完整总课程目录（含 Coming Soon） | 按阶段维护 |
| `data/curriculum/days.json` & `index.json` | 已导入的静态课程库（初始 30 天，每日 +1 课，含 Playbook） | 每日增量 |
| `data/kb/index.json` & `nb-1..8*.json` | NotebookLM 8 大知识库分文件讲义、来源全文、NB-1 中文分析译文 | 增量同步 |
| `data/users/<uid>/progress.json` & `daily-updates.json` | 按用户隔离的服务端进度镜像与个人简报 | 每日同步 |
| `daily-log/<YYYY-MM-DD>.md` | 每日 Markdown 学习日志归档 | 每日新增 |
| `docs/*.md` | 核心工程三文档（`PRD` / `DESIGN` / `TEST_PLAN`）及归档参考资料（`2-Month-AI-Study-Plan.md`、`Systematic-AI-Learning-Sites-Guide.md`、`notebooklm-inventory.md`、`profile.md`） | 随版本/按需维护 |

---

## 4. 非功能性需求
- **性能**：知识库按笔记本懒加载，首页首屏不加载数 MB 原文；精选资源分页渲染防 DOM 过长。
- **可靠性**：任意可选 JSON（`config.json`、`curriculum/days.json`、`course-tracks.json`、`nb-X-zh.json`）缺失时前端必须优雅降级，不得导致首页白屏或“数据加载失败”。
- **安全性**：GitHub PAT 仅存用户本地 `localStorage` 与 Private Gist，绝不提交进 Git 仓库；`Commands outside sandbox` 严格限制到具体脚本前缀与 `git` 子命令。
- **移动端竖屏全面适配（`<= 680px` / `<= 390px`）**：支持 `viewport-fit=cover` 刘海与底部安全区；顶部导航自动精简防溢出，主导航自动切换为**底部单手可触毛玻璃导航栏**；Hero、今日简报、7 列学习日历、精选资源横向滑动标签栏、站内精读阅读器（含横滑 `NB-1..NB-8` 导航）、动手实战 Playbook 与总课程计划弹窗全部适配手机竖屏全屏浏览与触控操作。

---

## 5. 需求变更日志（Changelog）

| 日期 | 版本 | 变更摘要 | 关联 Commit |
|---|---|---|---|
| 2026-12-22 | v1.0 | 建立基线 PRD：涵盖零后端多用户隔离、30 天静态课程库、95 课总课表、零 API Key Playbook、NB-1 全量中文精读、统一配置中心 `data/config.json`、前端可配置 `NEW` 内联微胶囊、`fxtwitter`+HN 抓源引擎 | `65199cc` |
| 2026-12-22 | v1.1 | 批量导入全部 24 篇缺失的已上线课程资源（含 `skakarh.com` LangGraph 全套 12 课与各赛道核心教程）入 NotebookLM（478/478 全文同步），并全量绑定 `nbCode` + `sourceId` 支持站内精读直达 | `82707b6` |
| 2026-12-22 | v1.2 | 为全部 30 篇新增及已有课程来源批量生成 `🧭 中文实战分析 + 中文/英文/双语三模译文`（新增 `nb-2/3/4/7/8-zh.json` 并补全 `nb-1-zh.json` 至 63/63，全站 88 篇中文精读，Day 1–30 课程 100% 覆盖） | `1d24eb9` |
| 2026-12-22 | v1.3 | 修复英文原文与双语对照模式下的排版混乱：新增前端 `cleanRawEnglishForReader` 自动剔除 NotebookLM 抓回的网页导航栏/面包屑/页脚/裸链，重排为带标题层级与内联超链接的整洁 Markdown，并加固双栏 `overflow-wrap` 防溢出 | `14652f9` |
| 2026-12-22 | v1.4 | 升级英文原文结构还原器：保留原始缩进并自动识别重构 Python/Bash/JSON/Env 代码块、ASCII 箭头流程图代码块（`User Prompt ↓ LLM ↓ Response` 等）及冒号引导的无序列表；同步修复代码块顶部 `复制代码` 按钮因 `flex: 1` 异常拉宽的样式问题 | `7a00bfb` |
| 2026-12-22 | v1.5 | 从根源解决英文原文排版差异：新增 `scripts/fetch_clean_en_markdown.py` 直接从原站 HTML DOM / 官方 `.md` / GitHub 原始 `README.md` 无损提取原生 Markdown，升级 30 篇课程原文为 `format: "markdown"`（1:1 还原标题层级/加粗/列表/表格/代码块并彻底去除分享链与误判标题） | `fc89c07` |
| 2026-12-22 | v1.6 | 修复站内精读阅读器内点击「记入今日原文/讲义精读」时时长选择弹窗被阅读器遮罩（`z-index: 300 < 320`）挡住导致看似无响应的 Bug（提升 `#duration-modal` 至 `z-index: 380`、`#playbook-modal` 至 `340`），并为按钮增加 `✅ 今日已记入 (+XXm) · 修改时长` 即时状态反馈 | `6439b65` |
| 2026-12-22 | v1.7 | 新增按用户 × 按页面独立的精读阅读进度记忆（`kbScrollProgress`，支持本地按账号隔离 + Gist 云同步）：打开新页面始终回到顶部，重新打开同一篇页面自动按滚动比例恢复上次阅读位置，并修复切换文章/关闭重开残留上次底部滚动位置的 Bug | `ff72a19` |
| 2026-12-22 | v1.8 | 为全部 30 课静态课程与每日简报的 `review20` 复盘任务补齐默认折叠的参考答案与出处抽屉（`reviewGuide`：大白话分点解析 + 站内精读出处直达 + 一键填入今日/当日学习总结），并更新每日增量自动化规则强制未来每一课同步生成 `reviewGuide` | `657f2ad` |
| 2026-12-22 | v1.9 | 全站多 Tab 页面统一支持按用户持久化记忆上次查看的 Tab（`uiTabs` 本地隔离 + Gist 云同步）：覆盖 Playbook 代码工作区（按课记忆 `Starter/Solution/Output` 且切换不跳顶）、站内精读主 Tab 与上次阅读原文（按笔记本记忆）、中/英/双语语言 Tab、精选资源渠道 Tab、路线与总课表筛选 Tab | `d3aeccb` |
| 2026-12-22 | v1.10 | 修复学习总结与知识库笔记清空后被云同步回滚复原的 Bug：修正 `mergeProgressPayloads` 中空字符串无视较新 `summaryUpdatedAt`/`kbNotesMeta` 时间戳被旧云端非空内容覆盖的逻辑，并在 `syncWithCloud` 拉取后实时重建本地快照 + 队列续传 + 聚焦输入框保护 | `547feb6` |
| 2026-12-22 | v1.11 | 调整 `review20`「一键填入今日/当日学习总结」为直接覆盖写入（替换原总结内容而非追加拼接） | `00587e0` |
| 2026-12-22 | v1.12 | 全面重构首页 Hero 学习总览卡片视觉与信息密度：放大进度环安全内径并将目标说明移至环下彻底消除文字被环遮挡；升级右侧三张 KPI 卡片层次与渐变排版；将「已完成内容」细化为每日任务/站内精读/精选资源/路线任务/专注计时分类明细；将知识库来源由静态 425 升级为动态实时汇总（含中文精读数与三赛道分布） | `14257ab` |
| 2026-12-22 | v1.13 | 优化桌面端 Hero 左右对称 50%/50% 列宽与高度均衡（`minmax(0, 1fr) minmax(0, 1fr)`，收紧环区与内边距确保右侧 3 枚 KPI 芯片单行不换行）；新增全站手机竖屏响应式适配（底部毛玻璃导航栏、紧凑顶栏、7 列移动端日历、横滑筛选栏、全屏移动端精读/Playbook/课表弹窗及安全区适配） | `9715d84` |
| 2026-12-23 | v1.14 | 对照原站实时 HTML 彻底修复英文原文提取器 5 类结构失真（Void 标签深度漂移、`Content-Type: text/markdown` 被误当 HTML 压扁成单行、`article-learn-box`/`qp-tldr-box`/`meta-row` 语义块退化为纯文本、底部作者广告与相关卡片混入、GitHub README 嵌入 HTML 标签直出），重抓升级 34 篇课程原文并新增 `--audit` 自动化结构巡检门禁（34/34 全通过） | `b2fd53b` |
| 2026-12-23 | v1.15 | 上线「精选资源检索溯源 + 👎 不喜欢多选原因反馈 + 自动化抓源闭环优化」：全量回填 `discovery` 溯源并卡片展示；新增 `#dislike-modal`（6 项多选原因 + 排除词 + 备注 + `已屏蔽` 恢复 + Gist 云同步）；新增 `data/feedback-rules.json`、`scripts/sync_resource_feedback.py` 与 `config.json` 的 `aiRelevanceAnchors` 强相关性校验，彻底拦截非 AI 传统药政公告等跑偏内容 | `d0f10a2` |
| 2026-12-23 | v1.16 | 禁用浏览器默认滚动恢复（`history.scrollRestoration = 'manual'`）并清除刷新时残留的站内锚点 `#hash`，同时站内锚点改为平滑滚动不污染地址栏，确保每次刷新页面都稳定回到页面顶部 | `d45ddb7` |
| 2026-12-23 | v1.17 | 面向零基础用户批量导入 AlphaFold 从浅入深 4 阶段核心资源（Veritasium 科普、EMBL-EBI 官方免费实用指南、《The Illustrated AlphaFold》图解神作、ColabFold 免费实操）入 `NB-7`（全库达 483/483 全文、92 篇中文精读、37/37 原生 Markdown 巡检通过），同步加入精选资源中心并直连 Day 27 课程讲义 | `161fe95` |
| 2026-12-25 | v1.18 | 新增三大主流 Agent 工具（Claude/Claude Code 含 Explore & Meetings、OpenAI Codex、Google Antigravity）每日多渠道新功能教程自动追踪系统：`data/config.json` 新增 `agentToolWatch`、新增 `scripts/discover_agent_tool_updates.py` 并发验真官方 Release + YouTube ≥1万播放 + B站 ≥1万播放 + 微信深度长文并接入 Daily AI Learning Coach，首批入库 15 条全渠道精选教程并同步 6 篇入 `NB-4` | `d05acfc` |
| 2026-12-25 | v1.19 | 将完整项目正式迁移归档至 `/Users/harris/Antigravity/ai-learning-hub` 统一管理（含 Git 历史、本地动手实战目录 `practice/`、NotebookLM 盘点文档 `docs/notebooklm-inventory.md`），并同步更新每日 00:30 自动化工作区路径 | `15151be` |
| 2026-12-25 | v1.20 | 整理仓库根目录结构：将 3 份散落参考文档（`2-Month-AI-Study-Plan.md`、`Systematic-AI-Learning-Sites-Guide.md`、`profile.md`）统一归档至 `docs/`，清理本地 `.DS_Store`，并重写包含实时规模、目录树与回归校验说明的 GitHub `README.md` | `3a7f5f5` |
| 2026-12-25 | v1.21 | 修复精选资源（尤其是 YouTube 与微信公众号）卡片过宽导致第 3 列右侧被裁剪的问题：将 `.resources-grid` 列宽收敛为 `minmax(0, 1fr)`、补齐 `.res-card` `min-width: 0` 与长文本断行，并将 `.res-provenance` 从 `inline-flex` 改为 `block` 以正确单行省略号截断 | `cc57c48` |
| 2026-12-27 | v1.22 | 根治每日 `00:30` 自动化断更与 Gist/抓源静默失败问题：移除 `Daily AI Learning Coach` 的 `--reuse-conversation` 旧目录锁定、修正 `docs/2-Month-AI-Study-Plan.md` 路径与补充 3 日动态去重和绝对路径脚本授权；5 个依赖 `gh` 的脚本新增 `resolve_gh_bin()` 优先调用 `/opt/homebrew/bin/gh` 规避插件 shim 失效 `GH_TOKEN` 劫持；同步补齐 `2026-12-27` 精选资源（+15 条）、去重 3 赛道新闻与 NotebookLM 增量同步（514/514） | `90a37d4` |
| 2026-12-27 | v1.23 | 今日动态简报日期切换栏升级为按周分页（每次仅显示 7 天，左→右按从早到晚排列），新增 `‹`（前一周）/ `›`（后一周）切换箭头及历史周 `最新` 快捷返回按钮，移动端固定左右箭头并让日期轨道横向滚动 | `75f5325` |
| 2026-12-27 | v1.24 | 优化今日简报周切换栏排版：桌面端与标题保持同行右对齐，日期去年代简写为 `MM-DD` 并在上方显示 `周一`–`周日`，周六/周日用暖色高亮（含选中态与深浅双主题适配） | `44598a5` |
| 2026-12-29 | v1.25 | 修复每日 `00:30` 自动化 Git 提交被拒问题（移除误导性的 `/Library/Developer/CommandLineTools/usr/bin/git` 提示，统一使用标准 `git` + `BypassSandbox=true` 匹配宿主机白名单），在 `sidecar.json` 增加 5 渠道 JSON Schema 强校验规则防止 `undefined`，并补齐发布 `2026-12-29` 每日更新（Day 37 Evo 2 + 精选资源 + `NB-4` 增量同步至 523/523） | `7d66668` |
| 2026-12-29 | v1.26 | 扩展 B 站三赛道抓源（`trackBilibiliQueries` + `pubdate`/`click` 双排序 + 截断前负反馈与营销噪声过滤）、将微信公众号 GitHub 检索词扩至 12 条（覆盖三赛道与个人智能体），全频道新增 **Claude Duet / OpenAI Dots / Grok Bot** Personal Agent 追踪与首批 +17 条精选入库（`NB-4` 同步至 532/532）并修复 `chai` 误匹配 `chain` | `8635a3c` |
| 2026-12-30 | v1.27 | 精选资源新增「⭐ 收藏与分类反复学习」功能：`config.json` 配置 6 大预设学习类别并支持新建/删除自定义类别与复盘备注，卡片右上角 `.res-card-actions` 并列 `☆/★` 与 `👎`，新增 `⭐ 已收藏` 筛选页、类别筛选条与跨全渠道快捷跳转，已收藏项豁免 7 日完成归档，本地按用户隔离 + Gist 云同步（`bookmarked_resources`/`custom_bookmark_categories` + 墓碑）及 JSON 导入导出全打通 | `92402d0` |
| 2026-12-31 | v1.28 | 全渠道新增 **多 AI Agent 编排（Orca / Paseo / Paperclip / Gas Town / Paradev / cmux / Vibe Kanban / Claude Squad）** 精选资源包（+29 条全实时验真：`blogs+8`、`youtube+8`、`bilibili+6`、`x+4`、`wechat+3`），同步扩展 `data/config.json` 长期自动追踪词条（新增 `orca-paseo` 与 `multi-agent-orchestrators` 工具追踪段），并将 5 份旗舰 README + 2 个高播放 YouTube 教程同步入 NotebookLM `NB-4`（168/168，全库 **542/542** 全文） | 本次提交 |
