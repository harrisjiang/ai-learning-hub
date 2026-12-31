# AI Mastery Hub · 功能测试与回归验收文档（TEST PLAN）

> **文档版本**：v1.28  
> **最后更新**：2026-12-31  
> **对应文档**：[PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md)  
> **维护约定**：每次修改功能需求、架构设计或修复 Bug 时，**必须**同步补充/更新 `PRD.md`、`DESIGN.md` 与本文件中的测试用例及验证记录，并在推送前执行第 1 节快速回归门禁。

---

## 1. 快速回归门禁（每次 `git push` 前必跑）

在仓库根目录 `/Users/harris/Antigravity/ai-learning-hub` 下执行：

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

# 3) Python 脚本编译、配置加载与英文原文结构巡检门禁
python3 -m py_compile scripts/discover_daily_feeds.py scripts/discover_agent_tool_updates.py scripts/check_yesterday_progress.py scripts/sync_user_workspace.py scripts/sync_kb_notebooks.py scripts/fetch_clean_en_markdown.py scripts/sync_resource_feedback.py
python3 scripts/fetch_clean_en_markdown.py --audit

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
| `TC-01.3` | P0 | 桌面端 Hero 左右高度均衡 & 手机竖屏全站适配 | ① 在桌面宽屏（1280px–1440px）检查 Hero 左右卡片比例与高度差；② 切换至手机竖屏（375×812 / 390×844）依次浏览首页、今日简报、学习日历、精选资源、站内精读、Playbook 与总课表弹窗 | ① 桌面端右侧卡片加宽后 3 枚明细芯片单行排布，与左侧文案高度自然协调；② 手机竖屏零横向溢出、顶栏不挤压、底部显示 5 项毛玻璃导航栏、7 列日历清晰可点、筛选栏支持横滑、三大弹窗自适应 `100dvh` 满屏阅读 | ✅ 已验 |
| `TC-01.4` | P1 | 页面刷新稳定回到顶部起点 | ① 将首页滚动至中下部（或先点击导航栏「精选资源」）再按浏览器刷新（`⌘R`/`F5`） | 刷新后自动回到页面最顶部（`y = 0`），不恢复上次主页面滚动位置，也不因地址栏残留 `#resources` 锚点而下跳（站内精读阅读器内的文章进度记忆不受影响） | ✅ 已验 |

### TC-02 · 今日学习简报与三项任务打卡（对应 FR-02）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-02.1` | P0 | 点击链接 vs 点击复选框分离 | ① 点击任务标题或子链接按钮；② 点击最左侧复选框 | ① 直接打开资料（不改变完成状态）；② 弹出时长选择框，确认后勾选完成并计入当日清单 | ✅ 已验 |
| `TC-02.2` | P0 | 多链接完整呈现 | 查看提及 2 篇以上文档的任务（如含原教程 + 目录 + NB-1 讲义） | 渲染多个独立直达链接芯片，无缺失链接 | ✅ 已验 |
| `TC-02.3` | P0 | 历史简报只读锁定 | 在简报日期下拉框切换到任意 `< today` 的历史日期 | 顶部展示 `🔒 历史只读`，3 个复选框全部禁用不可改状态，但所有学习链接与 Playbook 仍可打开 | ✅ 已验 |
| `TC-02.4` | P0 | 严禁强制跳课 & 去重一致 | ① 仅勾选当日 2/3 项任务，刷新页面；② 取消勾选某任务再重新勾选 | ① 不推进 `completed_days`，不跳下一课；② 当日完成清单中该任务严格只保留 0 或 1 条记录，绝不重复叠加 | ✅ 已验 |
| `TC-02.5` | P0 | 按用户自动分配课程 `Day K` | 切换到已完成 0 天的新用户 vs 已完成 2 天的 `harris` | 新用户自动看到 `Day 1`，`harris` 自动看到 `Day 3`，共用当日 3 赛道前沿新闻 | ✅ 已验 |
| `TC-02.6` | P0 | `review20` 折叠参考答案、出处直达与一键覆盖填入总结 | ① 检查今日简报与总课程计划弹窗中 `review20` 的 `reviewGuide` 初始态；② 展开查看答案并点击原文出处芯片；③ 总结已有旧文本时点击「一键填入今日/当日学习总结」并刷新；④ 校验 Day 1–30 全部具备 `reviewGuide` | ① 默认折叠（避免剧透）；② 展开后展示大白话要点，点击出处直达站内精读对应原文/讲义；③ 直接覆盖写入当日总结（不拼接旧文本）并同步保存；④ 全部 30 课及 `sync_user_workspace.py` 输出完整覆盖 | ✅ 已验 (30/30) |
| `TC-02.7` | P1 | 今日简报日期栏同行布局、`MM-DD` + 周几与周末高亮、按周分页 | ① 桌面端（`>=1061px`）打开最新一周检查是否与标题同行及格式/配色；② 点击 `‹` 切换前一周；③ 点击 `最新` 快捷返回；④ 在手机竖屏（`<=680px`）左右滑动日期轨道 | ① 与标题同行右对齐，仅显示 7 天紧凑 `MM-DD`（`12-21`..`12-27`），上方显示 `周一`..`周日`，`周六`/`周日` 呈暖色高亮且选中态仍可辨识，`›` 禁用、`‹` 可点；② 切换至前一周（`12-19`..`12-20`），显示 `最新` 按钮，`‹` 禁用、`›` 可点；③ 点击 `最新` 回到最新一周；④ 移动端箭头固定、日期轨道横滑 | ✅ 逻辑/门禁已验 |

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
| `TC-05.4` | P1 | Hero 总览卡片环内无遮挡 & 完成项分类明细 | 在 Dark / Light 双主题下检查顶部「每日持续学习总览」卡片，分别处于未达标与 100% 达标状态 | ① 圆环内仅显示「今日学习 / 时长 / 百分比胶囊」，与彩色描边留有充足安全边距无遮挡，目标状态清晰显示在圆环下方；② 右侧 3 张 KPI 卡片含左强调条与丰富层次；③「已完成内容明细」准确拆分展示每日任务/站内精读/精选资源等分项计数；④ 知识库来源动态显示最新有效全文数与三赛道分布 | ✅ 已验 |

### TC-06 · 自定义时长弹窗与 12 分类独立记忆（对应 FR-06）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-06.1` | P0 | 分渠道独立记忆与步长 | ① 勾选一条 B 站视频改时长为 `50m`；② 勾选一条 X 帖子；③ 再勾选第二条 B 站视频 | ① 步长按 `config.study.durationStepMinutes`（10m）递增；② X 帖子仍按默认 `10m` 预填；③ 第二条 B 站自动沿用上次 `50m` | ✅ 已验 |

### TC-07 · 站内知识库精读（对应 FR-07）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-07.1` | P0 | 分文件懒加载 & NB-1 中文精读 | 点击打开 `NB-1` → 切到「全部来源」→ 打开任意英文原文 → 切换 `中文版 / 英文原文 / 双语对照` → 折叠/展开顶部中文实战分析 | 仅请求 `nb-1.json` / `nb-1-sources.json` / `nb-1-zh.json`，顶部中文实战分析清晰展示，三模正文切换流畅 | ✅ 已验 (58/58) |
| `TC-07.2` | P1 | 左侧紧凑导航 & 笔记持久化 | 左侧切换 `NB-1` → `NB-8`，在「图谱 & 笔记」写入笔记并刷新 | 左侧无大面积留白，笔记按笔记本独立保存并支持云同步 | ✅ 已验 |
| `TC-07.3` | P0 | 已上线课程资源全量入库、站内直达与中文三模精读 | 在今日简报或总课程计划（Day 1–30）点击任意 `skakarh.com` / LangChain Academy / Hamel Evals / TeachOpenCADD / Evo 2 / MedGemma 2 / AlphaFold 零基础 4 站 / Random Nerd / Edge Impulse 课程芯片，切换 `中文版 / 英文原文 / 双语对照` | 命中绑定 `nbCode` + `sourceId`，直接弹出 `#kb-reader-modal` 展示顶部 `🧭 中文实战分析` 与完整三模译文（Day 1–30 课程中文覆盖率 100%，全库 483/483 有效来源、92 篇中文精读） | ✅ 已验 |
| `TC-07.4` | P0 | 英文原文与原站结构 1:1 还原及自动化巡检门禁 | ① 打开 `skakarh.com` Lesson 01、Gemini Caching、OpenAI Prompt Caching、《The Illustrated AlphaFold》、EMBL-EBI、ColabFold 切换 `英文原文` / `双语对照`；② 运行 `python3 scripts/fetch_clean_en_markdown.py --audit` | ① 与原网页和中文版 1:1 对齐：元信息合并为单引用块、`What You Will Learn` 还原为标题+列表、`⚡ Quick Answer` 还原为引用块、ASCII 流程图紧凑无多余空行、Gemini/OpenAI 官方 `.md` 完整保留标题与代码、零残余 HTML 标签与底部广告卡片；② `--audit` 37/37 全部通过 | ✅ 已验 (37/37) |
| `TC-07.5` | P0 | 站内精读弹窗内打卡层级与状态反馈 | 在 `#kb-reader-modal` 讲义页或原文页底部点击「✓ 记入今日原文精读 / 精读打卡」→ 选择时长确认 | `#duration-modal`（`z-index: 380`）正确浮现在 `#kb-reader-modal`（`320`）之上，确认后按钮立即变为 `✅ 今日已记入 (+XXm) · 修改时长`，同步更新今日进度环、日历详情清单并触发彩带 + Toast | ✅ 已验 |
| `TC-07.6` | P0 | 按用户 × 按页面独立阅读进度记忆与新页置顶 | ① 打开文章 A 滚动至 60% 或底部后关闭；② 打开从未读过的文章 B；③ 重新打开文章 A；④ 切换另一用户再打开文章 A | ② 文章 B 从顶部 `0px` 开始（不残留文章 A 的底部位置）；③ 重新打开文章 A 自动滚回约 60% 并提示上次进度；④ 另一用户进度完全隔离、从顶部开始；刷新或跨端同步后进度保留 | ✅ 已验 |

### TC-08 · 精选资源库、`NEW` 微胶囊与 7 日保留锁（对应 FR-08）
| 用例 ID | 优先级 | 测试场景 | 操作步骤 | 预期结果 | 最近状态 |
|---|---|---|---|---|---|
| `TC-08.1` | P0 | 渠道直链与规范检查 | 依次切换 5 大渠道标签检查标题、徽章与点击行为 | YouTube 标签无 `✅`、Bilibili 无“召回”、微信公众号点击直接新窗口打开微信原文（非站内精读、非搜一搜）、无“重置已学”与“全文实测可访问”条 | ✅ 已验 |
| `TC-08.2` | P0 | 纯前端 `NEW` 天数窗口与内联样式 | ① 默认 `newBadgeDays: 1` 检查今日入库条目；② 边界单测 `newBadgeDays = 0 / 1 / 3` | ① 今日新增条目置顶且在标题末尾显示极简 `.res-new-tag` 微胶囊（无卡片红框）；② `diff === 0` 在 `1` 天命中、`diff < 3` 在 `3` 天命中、`0` 天全隐藏 | ✅ 已验 |
| `TC-08.3` | P0 | 已完成 7 日保留 + 次日只读锁 | 模拟将某已完成资源的 `date` 设为：① 今天；② 昨天；③ 7 天前 | ① 今天可取消勾选；② 昨天显示 `🔒` 禁改且提示剩余 6 天隐藏；③ 7 天前自动从精选列表隐藏，但日历历史详情仍保留 | ✅ 已验 |
| `TC-08.4` | P1 | 多页分页与组合筛选 | 切换赛道、状态、搜索关键词及翻页按钮 | 页码总数准确，筛选后页码自动复位不越界 | ✅ 已验 |
| `TC-08.5` | P0 | 资源检索溯源展示、`👎` 多选负反馈与自动抓源闭环拦截 | ① 检查资源卡片 `🔍` 检索溯源标签；② 点击某条无关文章右上角 `👎` → 多选原因并填写排除词 → 确认屏蔽；③ 切换至「已屏蔽」查看并测试「↩ 恢复」；④ 用 `discover_daily_feeds.py` 测试非 AI FDA 药政文章 vs 真实 AI 医疗文章 | ① 每张卡片展示来源渠道与命中词，弹窗展示完整 Query；② 确认后立即隐藏、计入 `已屏蔽` 并写入 Gist `disliked_resources`；③ 恢复后走 `dislike::` 墓碑不复活；④ 非 AI 传统 FDA 文章被负向词与 `missing_ai_anchor_for_bio` 双重拦截，真实 AI 医疗文章正常通过并携带完整 `discovery` 字段 | ✅ 已验 |
| `TC-08.6` | P0 | 精选资源卡片全断点防横向溢出（含 YouTube / 微信公众号） | 分别在桌面 3 列、平板 2 列（`<=1060px`）、手机 1 列（`<=680px`）切换全部 5 个渠道（重点检查含较长 `discovery` 溯源标签的 YouTube 与微信公众号卡片） | 所有卡片严格收敛在容器宽度内、第 3 列右侧与 `👎` 按钮零裁剪；`.res-provenance` 在单行超宽时以 `...` 省略号优雅截断并保留悬停 `title` 全文；长英文/URL 自动换行 | ✅ 待浏览器目检（CSS/门禁已验） |
| `TC-08.7` | P0 | 精选资源收藏、预设/自定义类别、复盘备注、7 日归档豁免与 Gist 合并 | ① 点击卡片右上角 `☆` 选择预设类别并填写复盘备注保存；② 新建/删除自定义类别；③ 切换 `⭐ 已收藏` 标签按类别筛选，在单渠道下点击「🌐 查看全渠道收藏」，并搜索备注/类别词；④ 模拟已完成 ≥ 7 天的已收藏资源；⑤ 执行 `mergeProgressPayloads` 校验云同步更新与 `bookmark::`/`bookmark_cat::` 墓碑防复活 | ① 卡片亮起 `★` 与类别/备注横幅（`.res-badges` 右侧预留 `68px` 不与 `☆`/`👎` 重叠）；② 自定义类别可增删并同步；③ 类别计数准确、跨全渠道跳转生效、搜索命中备注/类别；④ 满 7 天已完成项在普通列表隐藏但在 `⭐ 已收藏` 永久保留；⑤ 新时间戳覆盖旧记录，墓碑阻止旧端复活 | ✅ 单测/门禁已验（待浏览器目检） |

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
| `TC-11.2` | P0 | 双引擎抓源落盘 + Personal Agents / 多 Agent 编排器 / 三赛道 B 站双排序与前置过滤 | 分别运行 `scripts/discover_daily_feeds.py` 与 `scripts/discover_agent_tool_updates.py --month <YYYY-MM>` | 自动落盘候选文件；覆盖 Coding Agents + Personal Agents（`Claude Duet`/`OpenAI Dots`/`Grok Bot`）+ 多 Agent 编排器（`Orca`/`Paseo`/`Gas Town`/`Paperclip`/`Claude Squad`/`Vibe Kanban`/`Paradev`）与 3 赛道 B 站/微信；命中 `feedback-rules.json`（含 `早报`/`日报`）及 `bilibiliNoiseKeywords` 的候选在截断前被剔除；`chai` 不再误匹配 `chain` | ✅ 已验 |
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
| 2026-12-22 | Hero 学习总览卡片视觉优化与已完成内容分类细化（TC-05.4 + 门禁） | **全部通过** | 放大圆环安全内径消除文字遮挡、重构右侧 KPI 卡片样式、细化完成项分类明细与动态知识库三赛道统计，`node --check app.js` 通过 |
| 2026-12-22 | 桌面端 Hero 比例均衡与全站手机竖屏适配（TC-01.3 + 门禁） | **全部通过** | 调整 `.hero-grid` 拓宽右侧总览卡片压低纵向高度；补全 `<= 680px` / `<= 390px` 手机竖屏布局（底部导航栏、日历、横滑筛选栏、全屏弹窗与 `viewport-fit=cover`），回归门禁全绿 |
| 2026-12-23 | 英文原文 DOM 提取器深度修复 + 34 篇全量重抓与 `--audit` 自动化巡检（TC-07.4 + 门禁） | **全部通过** | 实测对照原站 HTML 修复 5 类结构失真，34 篇课程原文重抓升级后 `python3 scripts/fetch_clean_en_markdown.py --audit` 34/34 全通过，全量回归门禁全绿 |
| 2026-12-23 | 精选资源检索溯源、`👎` 负反馈闭环与 AI 锚点强校验（TC-08.5 + 门禁） | **全部通过** | 回填 79 条资源 `discovery` 溯源，上线 `#dislike-modal` + `已屏蔽` + Gist 同步 + `sync_resource_feedback.py` + `feedback-rules.json`；单测验证非 AI FDA 药政文章被精准拦截且真实 AI 医疗文章通过，全量门禁全绿 |
| 2026-12-23 | 刷新页面强制回顶与锚点防跳（TC-01.4 + 门禁） | **全部通过** | 设置 `history.scrollRestoration = 'manual'`、清理刷新时残留的站内 `#hash` 并平滑滚动站内锚点，`node --check app.js` 通过 |
| 2026-12-23 | AlphaFold 零基础 4 站核心资源入库 NB-7、双语精读与 Day 27 直连（TC-07.3/07.4 + 门禁） | **全部通过** | 导入 Veritasium / EMBL-EBI / The Illustrated AlphaFold / ColabFold 至 NB-7 并生成 5.8 万字完整中文分析与译文（全库 483/483、92 篇中文、37/37 `--audit` 全通过），修复 `sync_kb_notebooks.py` 保留 `format: markdown`，全量门禁全绿 |
| 2026-12-25 | 三大 Agent 工具新功能多渠道教程自动发现与首批入库（TC-11.2 + 门禁） | **全部通过** | 实跑 `discover_agent_tool_updates.py` 验真获取 12 YouTube + 12 B站 + 4 微信 + 官方 Releases，精选 15 条全渠道教程写入 `plan.json` 并同步 6 篇入 `NB-4`，全量回归门禁与 `--audit` 全绿 |
| 2026-12-25 | 项目迁移至 `/Users/harris/Antigravity/ai-learning-hub`（全量门禁） | **全部通过** | 在新目录校验 Git 历史/远端、JS/Python 编译、37/37 原文结构巡检与全量 JSON 合法性全部通过 |
| 2026-12-25 | 根目录参考文档归档至 `docs/` 与重写 `README.md`（全量门禁 + 链接校验） | **全部通过** | `node --check app.js`、`py_compile`、37/37 `--audit`、全量 JSON 与去重 URL 校验（`ALL_JSON_OK`）、5 份核心文档 27 条相对链接校验（`ALL_LINKS_OK`）全部通过 |
| 2026-12-25 | 修复精选资源（YouTube / 微信公众号）卡片横向溢出（TC-08.6 + 门禁） | **全部通过** | `styles.css` 花括号平衡与规则断言（`minmax(0, 1fr)` / `min-width: 0` / `.res-provenance` `display: block` + `ellipsis` / 修正 `.res-card` 选择器 / `?v=20261225a`）通过，`node --check app.js`、`py_compile`、37/37 `--audit`、`ALL_JSON_OK` 全绿 |
| 2026-12-27 | 修复每日 `00:30` 自动化、`resolve_gh_bin()` 规避插件 `gh` shim 与补齐 `2026-12-27` 更新（TC-11.1~11.3 + 门禁） | **全部通过** | `sidecar.json` 已热重载（`SIDECAR_STATUS_RUNNING`、`has_reuse: False`、`grants: 38`）；无 `PATH` 覆写实跑 `sync_resource_feedback.py`（`gist_found: true`）、`check_yesterday_progress.py`（`source: github_gist`）、`discover_agent_tool_updates.py` 全通；补齐 15 条 `2026-12-27` 精选资源与去重 3 赛道新闻；`NB-4/7/8` 增量同步至 **514/514** 全文；`node --check`、`py_compile`、37/37 `--audit`、`ALL_JSON_OK` 全绿 |
| 2026-12-27 | 今日简报日期栏按周分页（7 天）与 `‹`/`›`/`最新` 切换（TC-02.7 + 门禁） | **全部通过** | `node --check app.js`、`py_compile`、37/37 `--audit`、`ALL_JSON_OK`、`CSS_OK`、`CACHE_BUST_OK` 与 9 条实际数据 2 周分页断言（第 0 周 `2026-12-21..2026-12-27`、第 1 周 `2026-12-19..2026-12-20`）全绿 |
| 2026-12-27 | 今日简报日期栏同行布局、`MM-DD` + 周几与周末高亮（TC-02.7 + 门禁） | **全部通过** | `node --check app.js`、`py_compile`、37/37 `--audit`、`ALL_JSON_OK`、`CSS_OK`、`CACHE_BUST_OK`（`?v=20261227b`）及 `WEEKDAY_MATH_OK`（`12-21`=周一、`12-26`=周六、`12-27`=周日）全绿 |
| 2026-12-29 | 修复自动化 Git 提权与 5 渠道 Schema 规则 + 发布 `2026-12-29` 更新（门禁 + Schema 校验） | **全部通过** | `sidecar.json` 已热重载（`SIDECAR_STATUS_RUNNING`、`has_schema_rule: True`、`lastError: None`）；补全 9 条 `2026-12-29` 新资源字段（`x` 2、`youtube` 3、`blogs` 1、`wechat` 3）并通过严格 Schema 校验；`node --check app.js`、`py_compile`、37/37 `--audit`、全量 JSON 与零重复 URL 全绿 |
| 2026-12-29 | 扩展 B 站三赛道/前置过滤、12 条微信检索词与 Personal Agents 全频道入库（TC-11.2 + 门禁） | **全部通过** | 实跑 `discover_agent_tool_updates.py` 自动过滤 35 条噪声/早报并返回 16 YT + 16 B站；修复 `chai` 误匹配 `chain`；首批补入 19 条 Personal Agent（`Claude Duet`/`OpenAI Dots`/`Grok Bot`）及三赛道 B 站精品（`blogs+3`、`youtube+6`、`bilibili+6`、`x+4` 累计 `2026-12-29` 共 28 条）；`NB-4` 增量同步至 **532/532** 全文；`node --check`、`py_compile`、37/37 `--audit`、严格 5 渠道 Schema 与零噪声泄漏断言全绿 |
| 2026-12-30 | 精选资源收藏与分类反复学习功能（TC-08.7 + 全量门禁） | **全部通过** | `node --check app.js`、`py_compile`（7 脚本）、`fetch_clean_en_markdown.py --audit`（37/37）、`ALL_JSON_CSS_HTML_OK (cats=6, braces=954)`、`BOOKMARK_MERGE_TESTS_OK (4/4)`（验证更新覆盖、`bookmark::` 墓碑防复活、重新收藏覆盖旧墓碑、`custom_bookmark_categories` 并集与 `bookmark_cat::` 墓碑删除）全绿 |
| 2026-12-31 | 多 AI Agent 编排（Orca / Paseo / Paperclip / Gas Town / Paradev / cmux / Vibe Kanban / Claude Squad）精选包与 `NB-4` 同步（TC-11.2/11.3 + 全量门禁） | **全部通过** | 实时验真入库 +29 条（`blogs+8`、`youtube+8`、`bilibili+6`、`x+4`、`wechat+3`）；`data/config.json` 新增 `orca-paseo` 与 `multi-agent-orchestrators`（共 8 个工具追踪项）；`NB-4` 同步 5 份旗舰 README + 2 个 YouTube 视频达 **168/168**（全库 **542/542** 全文）；`node --check app.js`、`py_compile`（7 脚本）、37/37 `--audit` 与 `ALL_JSON_SCHEMA_KB_OK` 全绿 |
