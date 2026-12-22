# AI Mastery Hub · 功能测试与回归验收文档（TEST PLAN）

> **文档版本**：v1.11  
> **最后更新**：2026-12-22  
> **对应需求**：[PRD.md](./PRD.md)  
> **维护约定**：每次修改功能需求或修复 Bug 时，**必须**同步补充/更新本文件中的测试用例与验证记录，并在推送前执行第 1 节快速回归门禁。

---

## 1. 快速回归门禁（每次 `git push` 前必跑）

在仓库根目录 `/Users/harris/.gemini/antigravity/scratch/ai-learning-hub` 下执行：

```bash
# 1) 前端 JS 语法检查
node --check app.js

# 2) 全量 JSON 合法性 + 关键字段与去重校验
python3 -c '
import json, pathlib
root = pathlib.Path(".")
for p in [
    "data/config.json", "data/plan.json", "data/daily-updates.json",
    "data/course-tracks.json", "data/curriculum/days.json",
    "data/curriculum/index.json", "data/kb/index.json"
]:
    json.loads((root / p).read_text(encoding="utf-8"))
plan = json.loads((root / "data/plan.json").read_text(encoding="utf-8"))
for ch in ("youtube", "bilibili", "blogs", "x", "wechat"):
    urls = [it["url"] for it in plan["resources"][ch]]
    assert len(urls) == len(set(urls)), f"Duplicate URL in {ch}"
print("ALL_JSON_OK")
'

# 3) Python 脚本编译与配置加载检查
python3 -m py_compile scripts/discover_daily_feeds.py scripts/check_yesterday_progress.py scripts/sync_user_workspace.py scripts/sync_kb_notebooks.py

# 4) 本地 HTTP 冒烟预览（浏览器打开 http://127.0.0.1:8765 验证无 Console 报错）
python3 -m http.server 8765
```

---

## 2. 功能测试用例矩阵（对应 FR-01 ~ FR-12）

> 优先级说明：`P0` = 核心阻塞（发版必测），`P1` = 重要体验，`P2` = 边界与增强。

### TC-01 · 导航、深浅主题与命令面板（对应 FR-01）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-01.1` | P1 | 深浅主题切换一致性 | 点击右上角主题切换按钮（Dark ↔ Light），检查首页进度环、精选资源进度条轨道、`.res-new-tag` 微胶囊、弹窗背景 | 所有组件随主题变量平滑切换，无刺眼硬编码白底或低对比度文字，刷新后保持所选主题 | ✅ 已验 |
| `TC-01.2` | P1 | 命令面板检索与关闭 | 按 `⌘K`（或点击搜索按钮），输入 `ESP32` 或 `LangGraph`，回车/点击结果，再按 `Esc` | 实时过滤匹配课程/笔记本/资源，点击直达对应区域，`Esc` 或点击遮罩正常关闭 | ✅ 已验 |

### TC-02 · 今日学习简报与三项任务打卡（对应 FR-02）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-02.1` | P0 | 点击链接 vs 点击复选框分离 | ① 点击任务标题或子链接按钮；② 点击最左侧复选框 | ① 直接打开资料（不改变完成状态）；② 弹出时长选择框，确认后勾选完成并计入当日清单 | ✅ 已验 |
| `TC-02.2` | P0 | 多链接完整呈现 | 查看提及 2 篇以上文档的任务（如含原教程 + 目录 + NB-1 讲义） | 渲染多个独立直达链接芯片，无缺失链接 | ✅ 已验 |
| `TC-02.3` | P0 | 历史简报只读锁定 | 在简报日期下拉框切换到任意 `< today` 的历史日期 | 顶部展示 `🔒 历史只读`，3 个复选框全部禁用不可改状态，但所有学习链接与 Playbook 仍可打开 | ✅ 已验 |
| `TC-02.4` | P0 | 严禁强制跳课 & 去重一致 | ① 仅勾选当日 2/3 项任务，刷新页面；② 取消勾选某任务再重新勾选 | ① 不推进 `completed_days`，不跳下一课；② 当日完成清单中该任务严格只保留 0 或 1 条记录，绝不重复叠加 | ✅ 已验 |
| `TC-02.5` | P0 | 按用户自动分配课程 `Day K` | 切换到已完成 0 天的新用户 vs 已完成 2 天的 `harris` | 新用户自动看到 `Day 1`，`harris` 自动看到 `Day 3`，共用当日 3 赛道前沿新闻 | ✅ 已验 |
| `TC-02.6` | P0 | `review20` 折叠参考答案、出处直达与一键覆盖填入总结 | ① 检查今日简报与总课程计划弹窗中 `review20` 的 `reviewGuide` 初始态；② 展开查看答案并点击原文出处芯片；③ 总结已有旧文本时点击「一键填入今日/当日学习总结」并刷新；④ 校验 Day 1–30 全部具备 `reviewGuide` | ① 默认折叠（避免剧透）；② 展开后展示大白话要点，点击出处直达站内精读对应原文/讲义；③ 直接覆盖写入当日总结（不拼接旧文本）并同步保存；④ 全部 30 课及 `sync_user_workspace.py` 输出完整覆盖 | ✅ 已验 (30/30) |

### TC-03 · 零 API Key 动手实战 Playbook（对应 FR-03）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-03.1` | P0 | 30 天静态课程代码可运行性 | 在本地沙箱用 `python3` 依次执行 `data/curriculum/days.json` 中 Day 1–30 的 `starterCode` 与 `solutionCode` | 全部 30 课 Starter 与 Solution 退出码均为 0，零第三方包依赖、零付费 API Key 报错 | ✅ 已验 (30/30) |
| `TC-03.2` | P1 | 弹窗交互与进度持久化 | 打开 Playbook → 勾选步骤 1、2 → 切换 Starter/Solution/Output 标签 → 点击下载 `.py` → 刷新页面重开 | 标签切换正常、`.py` 下载成功、已勾选步骤刷新后仍保持选中状态 | ✅ 已验 |
| `TC-03.3` | P0 | 全站多 Tab 页面记忆上次查看的 Tab（`uiTabs`） | ① Playbook 切至「完整参考答案 Solution」后关闭/刷新重开同课，再打开另一课；② 站内精读 `NB-1` 切至「全库原文」并选「双语对照」后关闭重开 `NB-1` 卡片；③ 精选资源切至「微信公众号」后刷新页面 | ① 同课再次打开直接停留在 `Solution` 且切换不回顶，未看过的另一课仍默认 `Starter`；② 重开 `NB-1` 直接回到「全库原文 + 上次文章 + 双语对照」（显式深链仍直达目标）；③ 刷新后精选资源/路线/总课表均保持上次选中的 Tab，并随账号隔离与 Gist 同步 | ✅ 已验 |

### TC-04 · 总体课程计划弹窗（对应 FR-04）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-04.1` | P0 | 95 课目录与双态展示 | 点击「查看总课程计划」→ 检查各阶段统计 → 分别筛选 `已导入可学` / `Coming Soon` / 3 个赛道 | 准确展示 8 阶段共 95 课（30 已导入 + 65 `⏳ Coming Soon`），组合筛选准确 | ✅ 已验 |
| `TC-04.2` | P0 | 已导入课内嵌讲义 & 直达 Playbook | 点击任意已导入课程（如 Day 12）→ 在讲义视图点击「打开本课实战 Playbook」→ 点返回目录 | 正确渲染 Day 12 讲义、打开 Day 12 对应 Playbook、返回按钮回到总目录 | ✅ 已验 |

### TC-05 · 真实日历打卡与历史日详情（对应 FR-05）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-05.1` | P0 | 圆环进度 & 未来日禁点 | 检查日历格子视觉与交互，尝试点击明天及之后日期 | 仅显示极简圆环与分钟数（无时钟指针），≥ `dailyGoalMinutes` 显示绿色达标；未来日 `disabled` 不可点击 | ✅ 已验 |
| `TC-05.2` | P0 | 当日清单聚合 & 总结编辑 | 完成 1 项每日任务 + 1 项精选资源 → 点击今天日期格子 → 编辑当日总结并刷新 | 清单同时包含任务项与精选资源项且均可点击链接；当日总结刷新后保留 | ✅ 已验 |
| `TC-05.3` | P0 | 学习总结/笔记清空后云同步不回弹 | 开启 Gist 云同步后，在「今日学习总结」或「日历当日总结」填入文本并等待同步完成 → 全选删除清空（或边同步边编辑）→ 等待 3 秒云同步完成并刷新页面 | 清空动作带有最新 `summaryUpdatedAt`，`mergeProgressPayloads` 严格保留空文本并同步覆盖云端，绝不自动跳回旧内容（知识库笔记 `kb_notes` 同理） | ✅ 已验 |

### TC-06 · 自定义时长弹窗与 12 分类独立记忆（对应 FR-06）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-06.1` | P0 | 分渠道独立记忆与步长 | ① 勾选一条 B 站视频改时长为 `50m`；② 勾选一条 X 帖子；③ 再勾选第二条 B 站视频 | ① 步长按 `config.study.durationStepMinutes`（10m）递增；② X 帖子仍按默认 `10m` 预填；③ 第二条 B 站自动沿用上次 `50m` | ✅ 已验 |

### TC-07 · 站内知识库精读（对应 FR-07）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-07.1` | P0 | 分文件懒加载 & NB-1 中文精读 | 点击打开 `NB-1` → 切到「全部来源」→ 打开任意英文原文 → 切换 `中文版 / 英文原文 / 双语对照` → 折叠/展开顶部中文实战分析 | 仅请求 `nb-1.json` / `nb-1-sources.json` / `nb-1-zh.json`，顶部中文实战分析清晰展示，三模正文切换流畅 | ✅ 已验 (58/58) |
| `TC-07.2` | P1 | 左侧紧凑导航 & 笔记持久化 | 左侧切换 `NB-1` → `NB-8`，在「图谱 & 笔记」写入笔记并刷新 | 左侧无大面积留白，笔记按笔记本独立保存并支持云同步 | ✅ 已验 |
| `TC-07.3` | P0 | 已上线课程资源全量入库、站内直达与中文三模精读 | 在今日简报或总课程计划（Day 1–30）点击任意 `skakarh.com` / LangChain Academy / Hamel Evals / TeachOpenCADD / Evo 2 / MedGemma 2 / Random Nerd / Edge Impulse 课程芯片，切换 `中文版 / 英文原文 / 双语对照` | 命中绑定 `nbCode` + `sourceId`，直接弹出 `#kb-reader-modal` 展示顶部 `🧭 中文实战分析` 与完整三模译文（Day 1–30 课程中文覆盖率 100%，全库 478/478 有效来源、88 篇中文精读） | ✅ 已验 |
| `TC-07.4` | P0 | 英文原文无损原生 Markdown 与双语 1:1 排版 | 打开 `skakarh.com` LangGraph Lesson 01 / Series 目录 / GitHub 课程仓库 / LangChain 官方文档，切换 `英文原文` 与 `双语对照` 模式 | `format: "markdown"` 课程原文直接以原站 HTML/GitHub 无损 Markdown 渲染：无 `linkedin/twitter` 分享链、无 `What You Will Learn` 误判标题，真实还原 `h1–h3`、`**bold**`、`<ul><li>`、`<pre><code>` 与流程图代码块，左右双语结构 1:1 对应 | ✅ 已验 |
| `TC-07.5` | P0 | 站内精读弹窗内打卡层级与状态反馈 | 在 `#kb-reader-modal` 讲义页或原文页底部点击「✓ 记入今日原文精读 / 精读打卡」→ 选择时长确认 | `#duration-modal`（`z-index: 380`）正确浮现在 `#kb-reader-modal`（`320`）之上，确认后按钮立即变为 `✅ 今日已记入 (+XXm) · 修改时长`，同步更新今日进度环、日历详情清单并触发彩带 + Toast | ✅ 已验 |
| `TC-07.6` | P0 | 按用户 × 按页面独立阅读进度记忆与新页置顶 | ① 打开文章 A 滚动至 60% 或底部后关闭；② 打开从未读过的文章 B；③ 重新打开文章 A；④ 切换另一用户再打开文章 A | ② 文章 B 从顶部 `0px` 开始（不残留文章 A 的底部位置）；③ 重新打开文章 A 自动滚回约 60% 并提示上次进度；④ 另一用户进度完全隔离、从顶部开始；刷新或跨端同步后进度保留 | ✅ 已验 |

### TC-08 · 精选资源库、`NEW` 微胶囊与 7 日保留锁（对应 FR-08）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-08.1` | P0 | 渠道直链与规范检查 | 依次切换 5 大渠道标签检查标题、徽章与点击行为 | YouTube 标签无 `✅`、Bilibili 无“召回”、微信公众号点击直接新窗口打开微信原文（非站内精读、非搜一搜）、无“重置已学”与“全文实测可访问”条 | ✅ 已验 |
| `TC-08.2` | P0 | 纯前端 `NEW` 天数窗口与内联样式 | ① 默认 `newBadgeDays: 1` 检查今日入库条目；② 边界单测 `newBadgeDays = 0 / 1 / 3` | ① 今日新增条目置顶且在标题末尾显示极简 `.res-new-tag` 微胶囊（无卡片红框）；② `diff === 0` 在 `1` 天命中、`diff < 3` 在 `3` 天命中、`0` 天全隐藏 | ✅ 已验 |
| `TC-08.3` | P0 | 已完成 7 日保留 + 次日只读锁 | 模拟将某已完成资源的 `date` 设为：① 今天；② 昨天；③ 7 天前 | ① 今天可取消勾选；② 昨天显示 `🔒` 禁改且提示剩余 6 天隐藏；③ 7 天前自动从精选列表隐藏，但日历历史详情仍保留 | ✅ 已验 |
| `TC-08.4` | P1 | 多页分页与组合筛选 | 切换赛道、状态、搜索关键词及翻页按钮 | 页码总数准确，筛选后页码自动复位不越界 | ✅ 已验 |

### TC-09 · 多用户隔离与 GitHub Gist 云同步（对应 FR-09）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-09.1` | P0 | 跨浏览器同步 & 账号隔离 | 配置 `harris` 的 Gist PAT 同步后，在隐身窗口打开一键登录链接；另建用户 `alice` 检查数据 | 隐身窗口自动拉回 `harris` 全部进度（`ai-learning-hub-progress-harris.json`）；切换 `alice` 时完全隔离不串台 | ✅ 已验 |
| `TC-09.2` | P1 | 墓碑删除不复活 | 在端 A 取消某任务完成并同步，再在旧端 B 刷新拉取 | `deletedItems` 墓碑生效，取消项不会重新被旧端写回 | ✅ 已验 |

### TC-10 · 统一配置中心（对应 FR-10）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-10.1` | P0 | 前后端共享 `data/config.json` | ① 检查 `app.js` 正常加载 `data/config.json` 并在缺失时降级至 `DEFAULT_APP_CONFIG`；② 校验 `discover_daily_feeds.py` 从 `config.json` 加载 21 条 HN 词、6 条 GH 词、12 条噪声黑名单及 `183` 天新鲜度窗口 | ① 前端读取配置项（`dailyGoalMinutes` / `newBadgeDays` / `doneRetentionDays` / `pageSize` / `defaultDurations`）生效且缺文件不崩；② 脚本单元测试全部断言通过 | ✅ 已验 |

### TC-11 · 每日 00:30 自动化与抓源链路（对应 FR-11）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-11.1` | P0 | Gist 云进度检查 | 运行 `python3 scripts/check_yesterday_progress.py --user harris` | 返回 `"source": "github_gist"` 及精确的 `completed_slots` / `advance_next_topic` 判定 | ✅ 已验 |
| `TC-11.2` | P0 | 抓源脚本默认落盘 + `fxtwitter` 校验 | 运行 `python3 scripts/discover_daily_feeds.py --month <YYYY-MM>` | 自动落盘 `/tmp/daily_feed_candidates.json`，成功返回三赛道 X 与微信公众号候选，自动过滤噪声词 | ✅ 已验 |
| `TC-11.3` | P0 | NotebookLM 增量同步 | 新增公众号文本源后运行 `python3 scripts/sync_kb_notebooks.py --incremental --notebooks NB-4,NB-7,NB-8` | 仅拉取新增源，更新对应 `data/kb/nb-X*.json`、`data/kb/index.json` 与 `data/plan.json` 计数，0 个 `http` 无效源 | ✅ 已验 (454/454) |
| `TC-11.4` | P0 | Git 自动提交与推送 | 在 `Commands outside sandbox` 白名单下由自动化执行 `git add / commit / push` | 成功推送至 `origin/main` 并触发 GitHub Pages 更新 | ✅ 已验 |

### TC-12 · 番茄专注计时器（对应 FR-12）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-12.1` | P2 | 40/60/20 预设与倒计时 | 切换 40m/60m/20m 预设，点击开始、暂停、重置 | 倒计时精准递减，暂停与重置正常 | ✅ 已验 |

---

## 3. 测试变更记录

| 日期 | 测试范围 | 执行结果 | 备注 |
|---|---|---|---|
| 2026-12-22 | 全量基线建立（TC-01 ~ TC-12） | **全部通过** | `node --check`、30 课 Python 代码实跑、`config.json` 前后端单测、10 条 `NEW` 精选入库 + NotebookLM 454/454 同步 + GitHub Pages 推送均已实测通过 |
| 2026-12-22 | 课程资源批量入库与站内直达回归（TC-07.3 + 门禁） | **全部通过** | 批量导入 24 篇课程资源入 NB-1/2/3/4/7/8，增量同步 `data/kb/` 达 478/478 全文，绑定 `days.json` 117 条链接 + `daily-updates.json` 28 条链接，回归门禁全绿 |
| 2026-12-22 | 全站已上线课程中文实战分析与三模译文批量补齐（TC-07.3 + 门禁） | **全部通过** | 6 路并行生成 30 篇课程中文分析与完整译文，写入 `nb-1/2/3/4/7/8-zh.json`（总计 88 篇中文精读），断言验证 Day 1–30 课程中文覆盖率 100%（0 缺失）且回归门禁全绿 |
| 2026-12-22 | 英文原文清洗重排与双语布局修复（TC-07.4 + 门禁） | **全部通过** | 实测 `skakarh`、`Anthropic`、`GitHub` 4 篇原文导航/页脚/裸链清洗断言通过，`node --check app.js` 与全量 JSON 回归门禁全绿 |
| 2026-12-22 | 英文代码块/ASCII 流程图/列表重构 + 复制按钮样式修复（TC-07.4 + 门禁） | **全部通过** | 实测 LangGraph Lesson 01 精准还原 27 个代码块/流程图（保留 4 空格缩进）与全部无序列表边界，`复制代码` 按钮样式修复，全量回归门禁全绿 |
| 2026-12-22 | 课程英文原文升级为原站 HTML/GitHub 无损原生 Markdown（TC-07.4 + 门禁） | **全部通过** | 30 篇课程原文通过 `scripts/fetch_clean_en_markdown.py` 升级为 `format: "markdown"`，实测 `skakarh` Lesson 01 与 Series 目录零分享链/零误判标题/真实 `h1-h3`+列表+代码块，全量回归门禁全绿 |
| 2026-12-22 | 修复站内精读「记入今日精读」弹窗层级被遮挡（TC-07.5 + 门禁） | **全部通过** | 修复 `#duration-modal` (`z-index: 380`) > `#playbook-modal` (`340`) > `#kb-reader-modal` (`320`) 层级关系并补充已记入即时按钮态，`node --check app.js` 通过 |
| 2026-12-22 | 站内精读按用户 × 按页面独立滚动进度记忆（TC-07.6 + 门禁） | **全部通过** | 实现 `kbScrollProgress` 本地按账号隔离 + Gist 合并同步、新页强制置顶、同页按比例自动恢复，`node --check app.js` 与回归门禁通过 |
| 2026-12-22 | `review20` 折叠参考答案、出处直达与每日增量规则（TC-02.6 + 门禁） | **全部通过** | 补齐 Day 1–30 全部 30 课与 `daily-updates.json`/`users/harris` 的 `reviewGuide`，前端今日简报与总课程计划弹窗双端渲染，自动化规则校验与回归门禁全绿 |
| 2026-12-22 | 全站多 Tab 页面状态持久化记忆（TC-03.3 + 门禁） | **全部通过** | 实现 `uiTabs` 按用户隔离本地存储 + Gist 合并同步，覆盖 Playbook 代码 Tab、站内精读主 Tab & 语言 Tab、资源渠道 Tab、路线与总课表 Tab，切换 Tab 保留滚动位置，`node --check app.js` 与回归门禁全绿 |
| 2026-12-22 | 修复学习总结/笔记清空后被云同步回滚复原（TC-05.3 + 门禁） | **全部通过** | 修复 `mergeProgressPayloads` 时间戳优先判定空值、`syncWithCloud` 拉取后取最新本地快照及 `dirtyWhileInFlight` 续传，Node 单测验证删除不回弹且无旧数据复活 |
| 2026-12-22 | `review20`「一键填入学习总结」改为覆盖写入（TC-02.6 + 门禁） | **全部通过** | 修改 `bindReviewGuideActions` 直接覆盖 `rec.summary = tpl` 并同步更新文本框与云端，`node --check app.js` 通过 |
