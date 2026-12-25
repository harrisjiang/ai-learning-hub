# AI 全栈循序渐进学习与实战计划书（无期限持续进阶）

> **📌 路线校准说明（无硬期限 · 每日单原子概念 · 重框架从 Lesson 01 逐课通关）**：
> - **取消 2 个月（60 天）硬期限**：三大赛道系统掌握的真实体量为 300–400+ 小时，改为**无期限分阶段持续进阶**，以真正吃透与可运行交付为准。
> - **每日单原子概念 + 零基础前置导读**：普通主题每天只啃透 1 个原子概念，先用大白话讲清前置桥接，再进资料与动手。
> - **重框架严格按系统课程从 Lesson 01 线性通关**：遇到 **LangGraph / MCP / ESP32 / 药物发现** 等体系化内容时，严格依据 `data/course-tracks.json` 从第 1 课顺着学（当前主攻 `skakarh.com` 的 **LangGraph: Complete Zero to Hero** Lesson 01 → 12，约 1–2 周打牢地基，绝不半路空降进阶文档）。
>
> **原规划参考**：8 大阶段模块｜**每日投入**：2 小时  
> **核心路线**：以 **AI 编程 & 多智能体工程** 为通用杠杆（40%），深度落地 **AI 医疗/生物研发**（30%）与 **AIoT与AI硬件**（30%）两大高壁垒垂直方向。  
> **知识库底座**：已与你 NotebookLM「**AI学习**」分组中的 **8 个专属笔记本（448 份 2025–2026 权威来源）** 全面绑定。

---

## 一、每日 2 小时标准学习节奏

为避免“只收藏不消化”，每天 2 小时严格按 **40 + 60 + 20** 三段式执行：

| 时间段 | 分配 | 核心动作 |
| :--- | :---: | :--- |
| **0:00 – 0:40** | **40 分钟** | **输入与精读**：看 1 个高质进阶视频，或在对应 NotebookLM 笔记本中做定向提问/听 Audio Overview/看信息图 |
| **0:40 – 1:40** | **60 分钟** | **动手实战（最关键）**：用 Antigravity / Claude Code / Codex 跑通 1 个代码 Demo、配置 1 个 MCP/Skill、复现 1 个开源仓库 |
| **1:40 – 2:00** | **20 分钟** | **复盘与沉淀**：把当天学到的核心结论存为 NotebookLM Note 或写入 `daily-log/YYYY-MM-DD.md`，标记次日阻塞点 |

---

## 二、8 周分阶段实战路线图（60 天）

### 第一阶段（第 1–2 周）：AI 编程底座与多 Agent 工程化（武装生产力）

> **绑定笔记本**：[NB-1 上下文工程](https://notebook.google.com/notebook/ae01a10b-bb6d-449b-b379-c989776df9fd) · [NB-2 智能体与MCP](https://notebook.google.com/notebook/356aa072-83d2-41a6-8747-1381e7be1709) · [NB-4 AI原生软件工程（98篇）](https://notebook.google.com/notebook/17fcb19e-a781-4572-aeb9-3e0b9aafebef)

#### 第 1 周：吃透 Claude Code / Antigravity / Codex 进阶工作流
- **Day 1–2**：精读 Anthropic《Effective Context Engineering》与 NB-1 资料；掌握上下文窗口管理、Prompt Caching、结构化输出（Pydantic + Instructor）。
- **Day 3–4**：观看下方核验通过的 **Google Antigravity SDLC** 与 **Claude Code 2026 Full Course**；配置 `CLAUDE.md` / `AGENTS.md` / 全局 Rules，演练 **Plan Mode + Spec-Driven Development（规范驱动开发）**。
- **Day 5–6**：实操多工具协同——用 Antigravity 做全局调研与多子智能体编排，用 Claude Code / Codex CLI 做 Git Worktree 并行改码与自动化 Hooks 质检。
- **Day 7（周里程碑交付）**：用规范驱动开发（先写 `SPEC.md` 再让 Agent 执行）从 0 到 1 交付一个带自动测试的个人小工具，并将常用工程规范封装成 1 个自定义 `SKILL.md`。

#### 第 2 周：MCP 协议开发、多 Agent 编排与评测（RAG & Evals）
- **Day 8–9**：结合 NB-2 深入 MCP 协议架构（Tools / Resources / Prompts / JSON-RPC），跟着 `FastMCP` 文档亲手写出并挂载 1 个你自己的 Python MCP Server。
- **Day 10–11**：横向实操 LangGraph Supervisor / Google ADK / OpenAI Agents SDK 至少 1 套多 Agent 编排 Demo。
- **Day 12–13**：结合 [NB-3 企业级RAG与Evals](https://notebook.google.com/notebook/d3cee6b8-d043-4218-9ede-518e282d2280)，理解混合检索 vs. 长上下文决策边界、文档 ACL 权限以及用 Ragas / OpenTelemetry 给 Agent 建最小评测集与追踪。
- **Day 14（周里程碑交付）**：产出一个“带自定义 MCP + 最小自动化 Evals 评测脚本”的本地 Agent 模板仓库（后续第 3–8 周医疗与硬件项目直接复用！）。

---

### 第二阶段（第 3–4 周）：AI 医疗与生物研发专攻（垂直赛道 A）

> **绑定笔记本**：[NB-7 AI医疗与生物研发前沿（55篇）](https://notebook.google.com/notebook/e95b4325-594b-4b0d-88a9-f39597bac0c1) · [NB-3 RAG与合规](https://notebook.google.com/notebook/d3cee6b8-d043-4218-9ede-518e282d2280)

#### 第 3 周：分子结构与生物基础模型（AI for Biology & Drug Discovery）
- **Day 15–16**：在 NB-7 中系统研读 **AlphaFold 3 vs. Boltz-2 vs. Chai-1** 对比资料，理解从传统序列比对到扩散共折叠（Diffusion Co-folding）及结合亲和力预测的演进。
- **Day 17–18**：研读 Arc Institute **Evo 2（DNA 基因组基础模型）** 论文与架构图，理解长上下文 DNA 序列建模与基因设计的应用边界。
- **Day 19–20**：动手实战！借助 Claude Code / Antigravity 复现 **Chai-1** 或 **Boltz** 的开源推理 Demo（本地或云端 GPU / Colab），跑通 1 组蛋白-配体复合物结构预测并可视化 3D 结构。
- **Day 21（周里程碑交付）**：输出一份《主流开源生物基础模型（Boltz-2 / Chai-1 / Evo 2）工程选型与实测笔记》，保存至 NB-7。

#### 第 4 周：临床 AI 智能体、MedGemma 与医疗合规
- **Day 22–23**：研读 Google Health **MedGemma / MedGemma 2（端侧健康 AI）** 技术报告与模型卡，测试医学影像/病历多模态理解能力。
- **Day 24–25**：研读 **FDA AI/ML SaMD 与 PCCP（预定变更控制计划）2026 合规指南**——理解临床 AI 落地最大的门槛不在模型精度，而在数据脱敏、可追溯性与监管审批路径。
- **Day 26–27**：动手实战！参考 NB-7 中的开源项目 **`HealthChain`**、**`HumOS FHIR MCP`** 与 **`FHIR-AI-Hackathon-Kit`**，用 AI 编程构建一个基于模拟 FHIR R4 病历数据的“临床摘要与风险提示 MCP Agent”。
- **Day 28（周里程碑交付）**：交付一个可运行的 **FHIR 临床摘要 Agent 原型**（使用合成/脱敏模拟数据）+ 医疗合规检查清单。

---

### 第三阶段（第 5–6 周）：AI 硬件专攻——AIoT 物联网与网球/羽毛球运动智能硬件（垂直赛道 B）

> **绑定笔记本**：[NB-8 AI硬件：AIoT与网球羽毛球运动智能硬件（44篇）](https://notebook.google.com/notebook/eb181c5a-438c-4010-a376-858a554f311b) · [NB-6 端侧智能与具身智能](https://notebook.google.com/notebook/0aa7207c-7396-4edf-9913-96fc884e3e3c) · [NB-5 实时多模态](https://notebook.google.com/notebook/bb2441a3-e556-488d-b78e-8cf10d209638)

#### 第 5 周：AIoT 端侧硬件架构、模型量化与部署流水线
- **Day 29–30**：对比 2026 主流端侧算力方案：**ESP32-S3（超低功耗 MCU + IMU 传感器采集）** vs. **Raspberry Pi 5 + Hailo-8（26 TOPS 高性价比视觉盒子）** vs. **NVIDIA Jetson Orin（高性能端侧视频/机器人计算）**。
- **Day 31–32**：结合 NB-6 掌握端侧部署关键技术：INT8 / FP4 量化、**PyTorch ExecuTorch** 导出与硬件委托、TensorRT 加速及 Edge MLOps 固件/模型 OTA 思路。
- **Day 33–34**：动手实战！跑通 PyTorch ExecuTorch 官方 Colab 导出教程 + 在本地或树莓派/Mac 上部署一个轻量级 YOLOv8n / 姿态估计实时推理流水线，测出 FPS 与延迟瓶颈。
- **Day 35（周里程碑交付）**：输出一份《AIoT 端侧视觉/传感器硬件选型 BOM 表与延迟基准报告》。

#### 第 6 周：网球 & 羽毛球运动 AI 硬件深度拆解与视觉/传感原型
- **Day 36–37**：商业产品深度拆解（结合 NB-8）：剖析 **SwingVision（单目手机/Swing Court 球场视觉）**、**PongBot Aura（AI 智能发球训练机器人）**、国内低成本 **AI 鹰眼系统** 的硬件形态、相机帧率/快门要求与商业闭环。
- **Day 38–39**：核心算法精读与代码复现：重点攻克高速小球追踪模型 **TrackNet / TrackNetV3（TensorRT INT8）/ TrackNetV5**（解决网球/羽毛球高速运动模糊与小目标难题），以及 **BST（Badminton Stroke-type Transformer）** 羽毛球动作分类与 **SmartRef** 嵌入式边缘裁判系统。
- **Day 40–41**：动手实战！使用开源仓库（如 `ArtLabss/tennis-tracking` + `TrackNet` + 姿态估计），对一段真实的网球或羽毛球比赛/练球视频，用 AI 编程写出端到端分析脚本：自动追踪球路轨迹、识别击球动作并输出落点热力图 + AI 教练语音/文字复盘报告；同时设计一套“球拍尾盖 6 轴 IMU（ESP32-C3 + MPU6050/BMI270）挥拍速度与击球点检测”硬件原型方案。
- **Day 42（周里程碑交付）**：交付一个可演示的 **网球/羽毛球视频 AI 追踪与挥拍分析原型 Demo**（含 AI 教练复盘报告生成）+ 球拍 AIoT 硬件方案文档。

---

### 第四阶段（第 7–8 周）：综合作品集冲刺与职业/创业就绪

> **绑定笔记本**：全 8 本联动 + [NB-5 实时多模态 Live API](https://notebook.google.com/notebook/bb2441a3-e556-488d-b78e-8cf10d209638)

#### 第 7 周：选定 1 个王牌项目做端到端精打细磨（Capstone Project）
从下面 2 个方向二选一（或做一个跨界小而美产品）：
- **方案 A（AI 医疗/生物）**：基于 **MedGemma / FHIR MCP + Boltz-2/Chai-1 Skill** 的专业研究助手（含 Web UI、自动化评测报告与清晰文档）。
- **方案 B（网球/羽毛球 AI 硬件软件栈）**：**实时语音多模态球场 AI 教练**——用 `TrackNet` + 姿态估计分析练球片段，结合 **Gemini Live API** 实现实时语音纠错指导，并预留树莓派+Hailo-8 / ESP32 IMU 数据接入接口。

#### 第 8 周：工程化封装、技术输出与职业跃迁准备
- **Day 50–53**：完善项目 README、架构图、端到端演示视频、Evals 评测数据并开源至 GitHub。
- **Day 54–56**：用 NotebookLM Studio 为你的核心项目生成演示 PPT 与深度复盘文章，发布技术博客/公众号/B站复盘（倒逼输出是最好的内化）。
- **Day 57–60**：整理 AI 工程师 / AI 产品与解决方案 / AI 硬件研发方向的简历作品集，模拟面试与技术架构答辩，规划下阶段深耕方向。

---

## 三、精选必看资源清单（AI Agent 进阶专题）

> **质量筛选标准**：按你的要求，视频资源严格以 **2026-06-19 至今（近 6 个月）** 且 **播放量 ≥ 10,000** 为准。所有链接均经过真实检索与直达地址解析。

### 1. YouTube 必看进阶视频（已逐条实测核验：近 6 个月 & 1万+ 播放 ✅）

以下 5 个视频均已通过 YouTube 页面元数据实测核验发布时间（`>= 2026-06-19`）与实时播放量（`>= 10,000`），**零虚构、全部达标**：

| 工具覆盖 | 视频标题与直达链接 | 频道 | 发布日期 | 实测播放量 | 核心看点 |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Claude Code** | [FULL Claude Code Course for Beginners in 2026! (Become a PRO!)](https://www.youtube.com/watch?v=FaF__CALVzE) | AI Master | 2026-11-23 | **80,070** | 2026 年底最新全流程实战，涵盖 `CLAUDE.md`、Skills、Subagents 与完整项目交付 |
| **Claude Code + Codex + Antigravity** | [VS Code AI Agent Setup 2026: Claude Code, Codex & Antigravity](https://www.youtube.com/watch?v=-zeUl3-Onl4) | Travis Automates | 2026-09-25 | **20,557** | 三大顶级 Agent 同台配置，讲透项目边界、Git Worktree 与多 Agent 协同工作区 |
| **OpenAI Codex** | [Codex - Full Course for Beginners](https://www.youtube.com/watch?v=ZXkeWiWB4xg) | Tech With Tim | 2026-07-14 | **158,782** | 15 万+ 高播放完整课程，覆盖 Codex CLI、IDE 集成、`AGENTS.md`、MCP 与后台任务 |
| **Google Antigravity** | [Automate your entire SDLC with Google Antigravity](https://www.youtube.com/watch?v=K3YYr6yauAw) | Google Cloud Tech（官方） | 2026-07-10 | **31,048** | Google 官方工程演示：用 Antigravity 打通规划、开发、测试、部署全 SDLC 闭环 |
| **Claude Code 进阶** | [Tokenmaxxing: My Claude Code Workflow](https://www.youtube.com/watch?v=P3-llNM2ig0) | Milan Jovanović | 2026-06-24 | **17,930** | 高阶工程向：如何控 Token、防上下文腐化（Context Rot）并保持生产代码质量 |

> *注：另有 2 个略早于 6 个月窗口但播放量极高、口碑极佳的参考视频供按需选看（未计入上面 5 条严格达标清单）：Google 官方 [Inside Google Antigravity 2.0 (2026-06-08, 62,928 views)](https://www.youtube.com/watch?v=Dk4MD6TNiWE)、Tech With Tim [The Ultimate Claude Code Guide | MCP, Skills & More (2026-04-13, 272,955 views)](https://www.youtube.com/watch?v=uogzSxOw4LU)。*

---

### 2. Bilibili（B站）AI Agent 进阶实战视频

> ⚠️ **核验透明说明**：B 站对外部脚本接口启用了 412 安全风控，自动化脚本无法直接抓取 B 站的精确实时播放量与投稿日期。下方列出的是通过搜索引擎真实召回的 2026 年 Claude Code / Antigravity / Codex / Vibe Coding 相关高相关直达视频链接（以及你已通过 Get笔记转存的 1 个核心视频），建议点开后结合 B 站页面确认发布时间与播放量；同时附上了 **B 站“按最多播放 + 近半年”一键筛选入口** 方便随时发现新爆款。

- **已转存入库（推荐必看）**：
  - [NotebookLM × Antigravity 五大进阶玩法：从突破PPT限制到MCP远程操控超级知识库](https://www.bilibili.com/video/BV1EDcSzxErw/)（已保存在你的 NotebookLM「内容转录」笔记本中）
- **搜索引擎召回的 2026 AI Agent / Claude Code / Antigravity / Codex 实战视频直达链接**：
  - https://www.bilibili.com/video/BV1jaun65Ekg/
  - https://www.bilibili.com/video/BV1RPET6tEp2/
  - https://www.bilibili.com/video/BV1rBRQBSEwB/
  - https://www.bilibili.com/video/BV1zSd8BdEwA/
  - https://www.bilibili.com/video/BV1V9kEB7Erw/
  - https://www.bilibili.com/video/BV1dqffBMEcg/
  - https://www.bilibili.com/video/BV1fsyrzGEtC/
  - https://www.bilibili.com/video/BV1FQkwByEAY/
  - https://www.bilibili.com/video/BV1Eugj6qE7h/
- **B站高质量筛选直达入口（按最多播放排序）**：
  - Claude Code 进阶：[B站搜索「Claude Code 进阶 2026」按最多播放](https://search.bilibili.com/video?keyword=Claude+Code+%E8%BF%9B%E9%98%B6+2026&order=click)
  - Antigravity 教程：[B站搜索「Antigravity 教程 2026」按最多播放](https://search.bilibili.com/video?keyword=Antigravity+%E6%95%99%E7%A8%8B+2026&order=click)
  - Codex CLI 实战：[B站搜索「OpenAI Codex Agent 2026」按最多播放](https://search.bilibili.com/video?keyword=OpenAI+Codex+Agent+2026&order=click)

> 💡 遇到任何你觉得干货满满的 B 站视频，直接把链接发给我，我可以通过你刚配好的 **Get笔记 API + NotebookLM MCP** 35 秒内转写并存入对应学习笔记本！

---

### 3. Agent 工具官方 Blog 与 Changelog 更新（2026 必追）

| 平台 | 官方页面直达链接 | 2026 下半年重点更新看点 |
| :--- | :--- | :--- |
| **Anthropic Engineering** | [https://www.anthropic.com/engineering](https://www.anthropic.com/engineering) | Agent Skills 工程化、Managed Agents（大脑与执行解耦）、内部 8–10x 代码产出下的源码控制重构（[Redesigning Source Control](https://www.anthropic.com/research/redesigning-source-control)）与 Context Engineering |
| **Google Antigravity** | [https://antigravity.google/docs/changelog/](https://antigravity.google/docs/changelog/) | Gemini 4 Neon / Hydrogen Orchestrator-Worker 架构、Custom Subagents、MCP、Inline Diff Reviews、Remote-SSH 与 Workspace 集成 |
| **OpenAI Codex & Agents** | [https://openai.com/index/how-agents-are-transforming-work/](https://openai.com/index/how-agents-are-transforming-work/) · [Release Notes](https://help.openai.com/en/articles/6825453-chatgpt-release-notes) | Codex 桌面端指挥中心、Subagents GA、`AGENTS.md`、Goal Mode 长周期自主任务、Computer Use 与 Agents API |
| **Cursor Blog** | [https://cursor.com/blog/topic/research](https://cursor.com/blog/topic/research) | Composer 模型演进、Cloud Agents、Rules 自动生成、Subagents & Skills 与长会话 Token 效率优化 |

---

### 4. X（Twitter）最新信息汇总与必追清单（2026 下半年核心趋势）

**2026 下半年 X 开发者社区最热的 4 大 AI Agent 进阶共识**：
1. **便携式 `SKILL.md` 成为跨工具通用资产**：开发者不再每次重写超长 Prompt，而是把 SOP、代码规范、反 AI 味规则和脚本封装成 `SKILL.md`，同时复用于 Claude Code、Antigravity、Codex 和 Cursor。
2. **Claude Code Hooks + Git Worktree 并行流**：利用 30+ 生命周期 Hooks 在 Agent 提交前自动跑 Linter/单测，并用多个 `git worktree` 并行开 3–5 个 Agent 窗口避免分支冲突。
3. **Antigravity“研究 + 并行子代理”混合编排**：用 Antigravity 负责顶层规划、Web 调研、多子代理并发与浏览器验证，再视任务粒度协同终端 CLI Agent 执行精确重构。
4. **Codex `@Codex` GitHub 原生异步闭环**：在 GitHub Issue / PR 直接 `@Codex` 派发长周期任务，在云端沙箱自动修 Bug、跑测试并提 PR，跨桌面/Web/移动端接力。

**建议在 X 上直接关注的一手官方与核心开发者账号**：
- 官方更新：`https://x.com/AnthropicAI` · `https://x.com/claudeai` · `https://x.com/OpenAIDevs` · `https://x.com/googledevs` · `https://x.com/cursor_ai`
- 核心工程实践者与生态追踪：`https://x.com/bcherny`（Claude Code 核心作者 Boris Cherny）· `https://x.com/karpathy`（Andrej Karpathy，Context Engineering & LLM 工程风向标）· `https://x.com/swyx`（Latent Space / AI Engineer）
- X 高赞近半年直达检索（需登录 X）：[搜索 2026-06 以来高赞 Claude Code / Antigravity / Codex 工作流](https://x.com/search?q=(%22Claude%20Code%22%20OR%20%22Antigravity%22%20OR%20%22OpenAI%20Codex%22)%20(workflow%20OR%20skills%20OR%20MCP)%20since%3A2026-06-19%20min_faves%3A200&f=top)

---

### 5. 微信公众号精选实测原文（已通过 `weixin-reader` MCP 逐篇核验 ✅）

以下 7 篇真实微信公众号深度长文均已验证可正常打开与抓取，覆盖 AI 编程 Agent、MCP 开发、AI 生物医药与具身 AI 硬件：

| 方向 | 公众号文章标题（直达链接） | 公众号 | 篇幅 / 核心看点 |
| :--- | :--- | :--- | :--- |
| **Claude Code** | [开源 Claude Code 工程级开发插件 Superpowers 完整上手攻略](https://mp.weixin.qq.com/s/n52dg8R2fzgHNIo9XX-HMA) | 兔兔AGI | 1.2万字：规范驱动、子智能体驱动开发与技能体系 |
| **Antigravity** | [Gemini 杀疯了，反重力给我用爽了！](https://mp.weixin.qq.com/s/LGWW-gB3iAJIbeiqFYYCAg) | 小G | 9,700字：JavaGuide 推荐 4万+阅读，反重力真实开发流 |
| **MCP 实战** | [15 分钟内构建你的第一个 MCP 服务器](https://mp.weixin.qq.com/s/GHWDnIgJv0IoMiPLFrbFrA) | TouchAI | 15 行 FastMCP 代码 + Client 测试 + HTTP 部署 |
| **多 Agent × MCP** | [一文全览：8种主流Agent框架与MCP的集成](https://mp.weixin.qq.com/s/WGOnLFLAZhdvxu1qUs8Aww) | 天落红蓝 | 9,800字：8 大 Agent 框架接入 MCP 对比 |
| **MCP 原理** | [万字长文，带你0到1理解Anthropic MCP](https://mp.weixin.qq.com/s/UyMH7gh-BC9ZJp9Z5kq8Uw) | 梦朝思夕 | 2.1万字：MCP 协议通信原理与企业级落地 |
| **AI 生物医药** | [AlphaFold3开源了！所有人均可下载代码，有望颠覆当前药物研发模式](https://mp.weixin.qq.com/s/ZgG7ZIdhDQ-7SOl23_wj4g) | 环球科学科研圈 | AlphaFold 3 开源背景、分子互作与 Chai/OpenFold 生态 |
| **AI 硬件 · 具身** | [突围GPT6！星动纪元VPP2登顶RoboDojo，开源最强WAM](https://mp.weixin.qq.com/s/O7lLsBYDxrHsVhrLk0n67g) | 星动纪元 | 1.0万字：2026-10 开源世界动作模型 VPP2 评测 |

---

## 四、每日 00:30 自动化学习教练机制

本目录已配套每日自动化运行机制（每日北京时间 **00:30** 触发）：
1. 读取 `docs/2-Month-AI-Study-Plan.md` 与 `progress.json`，确定你今天处于第几天（Day N）及对应的 2 小时学习任务（40 分钟输入 + 60 分钟实战 + 20 分钟复盘）。
2. 自动检索你关注的三大领域（AI 编程 Agent / AI 医疗生物 / AIoT & 球类运动硬件）过去 24 小时的核心新动态，必要时推荐补充进 NotebookLM。
3. 在 `daily-log/YYYY-MM-DD.md` 自动生成当天学习简报与打卡清单，并提醒你开始今天的 2 小时学习！
