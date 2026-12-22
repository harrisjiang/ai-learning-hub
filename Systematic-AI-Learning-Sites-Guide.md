# 系统化 AI 工程学习网站与 `skakarh.com` 全站课程图谱

> **整理日期**：2026-12-21  
> **覆盖范围**：深度盘点 [QAPulse by SK (`skakarh.com`)](https://www.skakarh.com/tracks) 全站 **8 大 Learning Tracks 与 39 个 Series**（实测核验真实上线进度，过滤 Coming Soon 占位项），并按你的三大主攻赛道（**AI 编程 Agent** · **AIoT与AI硬件** · **AI 医疗与生物研发**）系统整理 14 个同类高质量教程/手册网站，附与 8 周学习计划的联动路线。

---

## 一、`skakarh.com`（QAPulse by SK）Tracks & Series 实测全景盘点

- **网站主页**：https://www.skakarh.com/  
- **Tracks 总览页**：https://www.skakarh.com/tracks  
- **Series 总目录页**：https://www.skakarh.com/series/  
- **作者与特点**：由拥有 11+ 年经验的 Principal SDET / 应用 ML 工程师 **Shahnawaz Khan（SK）** 维护，全部课程永久免费、无登录墙。最大优势在于以“测试架构师视角”写 AI 教程，重视 **状态建模、可测试性、容错重试与端到端可运行代码**。
- **全站真实状态（2026-12-21 页面实测）**：
  - 全站规划 **8 个 Tracks · 39 个 Series（约 1,002 课时）**；
  - 其中 **15 个 Series 已真实上线（Active）**，其余 **24 个 Series 目前为 `Coming Soon (0 / 30)` 占位状态**；
  - **好消息**：站点上更新最密集、完成度最高的恰恰就是与你最相关的 **AI 开发工具、LangGraph、MCP 与 Agentic QA** 板块！

---

### 1.1 八大 Learning Tracks 总览表（按对你的价值排序）

| 优先级 | Track 名称 | 难度 | 包含系列 / 计划课时 | 实测已上线进度 | 核心内容与对你当前计划的价值 | 直达链接 |
| :---: | :--- | :---: | :---: | :---: | :--- | :--- |
| ⭐⭐⭐ | **Master AI-Powered Development** | Intermediate | 6 系列 / 180 课 | **80 / 180（44%）** | **最核心必看**：覆盖 Claude Code、Cursor AI、OpenAI Codex、MCP、LangGraph、AutoGen，全部 6 个系列均已大量上线，直接对应你第 1–2 周计划。 | [查看 Track](https://www.skakarh.com/tracks/ai-developer/) |
| ⭐⭐⭐ | **AI-Driven SDET** | Advanced | 7 系列 / 150 课 | **86 / 150（57%）** | **全站完成度最高**：聚焦 Agentic QA & LLM 测试（已 18/18 完结）、MCP、LangGraph、企业级框架与 LLM 功能验证，非常适合补齐 **AI Evals / 自动化测试**能力。 | [查看 Track](https://www.skakarh.com/tracks/ai-driven-sdet/) |
| ⭐⭐ | **Playwright: Zero to Job-Ready** | Intermediate | 3 系列 / 74 课 | **27 / 74（36%）** | 聚焦 Playwright 现代 Web 自动化、API 测试与防 Flaky 实战（`Playwright Forge` 已 14/14 完结），做 Agent 浏览器自动化 / 端到端回归测试时极实用。 | [查看 Track](https://www.skakarh.com/tracks/test-automation/) |
| ⭐ | **Become a SDET** | Advanced | 6 系列 / 148 课 | **34 / 148（23%）** | 传统全栈测试开发路线（Python / Playwright / Selenium / API & 性能压测 / CI/CD），其中 `API & Performance Testing` 已 14/14 完结，Python/Selenium 尚未上线。 | [查看 Track](https://www.skakarh.com/tracks/sdet/) |
| ⭐ | **Mobile Test Engineer** | Intermediate | 5 系列 / 150 课 | **24 / 150（16%）** | iOS/Android 移动自动化测试，仅 `XCUITest iOS` 上线 24/30，其余 Appium/Espresso/Maestro/Detox 均为 Coming Soon。 | [查看 Track](https://www.skakarh.com/tracks/mobile-test-engineer/) |
| ⏳ | **Become a Data Scientist** | Advanced | 2 系列 / 60 课 | **1 / 60（2%）** | 规划 Python 数据科学与 SQL，目前几乎未开工（仅 SQL 1 篇），暂不建议在此站学数据科学。 | [查看 Track](https://www.skakarh.com/tracks/data-scientist/) |
| ⏳ | **QA Engineer Foundations** | Advanced | 1 系列 / 30 课 | **1 / 30（3%）** | 零代码测试基础 + ISTQB 模拟题，偏传统手工 QA，与你的 AI 工程方向重叠度低。 | [查看 Track](https://www.skakarh.com/tracks/qa-engineer/) |
| ⏳ | **Become a DevOps Engineer** | Intermediate | 7 系列 / 210 课 | **0 / 210（0%）** | 规划 GitHub Actions AI / Docker AI / K8s AI / Terraform AI 等 7 个系列，目前全部为 Coming Soon。 | [查看 Track](https://www.skakarh.com/tracks/devops-engineer/) |

---

### 1.2 全站 39 个 Series 分类明细（区分「已上线可学」与「待上线占位」）

#### ✅ A. 已上线可直接学习的 15 个 Active Series（精华清单）

| 所属分类 | Series 名称 | 难度 | 实测进度 | 核心看点与学习建议 | 直达链接 |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **🤖 AI-Powered Development** | **LangGraph: Complete Zero to Hero** | Intermediate | **18 / 30** | 状态图、Reducer、条件路由、`Send/Command`、Checkpointing 容错、Human-in-the-Loop 与 Supervisor 多智能体（你 NB-1/NB-2 已收录 2 篇）。 | [进入系列](https://www.skakarh.com/series/langgraph-zero-to-hero) |
| **🤖 AI-Powered Development** | **Claude Code Tutorial: Complete Zero to Hero** | Intermediate | **16 / 30** | 深度拆解 Claude Code 工作流、上下文与规范配置、日常工程提效，完美衔接 Day 3–6。 | [进入系列](https://www.skakarh.com/series/claude-code-tutorial) |
| **🤖 AI-Powered Development** | **Learn MCP - Zero to Hero** | Intermediate | **16 / 30** | Model Context Protocol 从协议原理到自定义 Server 开发与接入，完美衔接 Week 2（NB-2）。 | [进入系列](https://www.skakarh.com/series/mcp-zero-to-hero) |
| **🤖 AI-Powered Development** | **Cursor AI: Complete Zero to Hero** | Intermediate | **13 / 30** | Cursor 规则配置、多文件编排与日常协作工作流。 | [进入系列](https://www.skakarh.com/series/cursor-ai-zero-to-hero) |
| **🤖 AI-Powered Development** | **OpenAI Codex: Complete Zero to Hero** | Intermediate | **9 / 30** | OpenAI Codex CLI 与后台自动化编程任务实战。 | [进入系列](https://www.skakarh.com/series/openai-codex-zero-to-hero) |
| **🤖 AI-Powered Development** | **AutoGen: Complete Zero to Hero Guide** | Intermediate | **8 / 30** | 微软 AutoGen 多 Agent 对话编排框架对照参考。 | [进入系列](https://www.skakarh.com/series/autogen-zero-to-hero) |
| **🧠 Autonomous SDET Academy** | **Agentic QA & LLMs — AI Driven Quality Engineering** | Advanced | **18 / 18 ✅ 完结** | **强烈推荐**：已全套完结！系统讲解如何对 LLM 与 Agentic 系统做质量保证、自动化评测与防回归测试。 | [进入系列](https://www.skakarh.com/series/agentic-qa-llm-testing) |
| **🧠 Autonomous SDET Academy** | **Playwright Forge — Modern Web Automation** | Advanced | **14 / 14 ✅ 完结** | 已完结的现代浏览器自动化架构实战，适合做 AI 浏览器代理 / 前端回归验收。 | [进入系列](https://www.skakarh.com/series/playwright-forge-web-automation) |
| **🧠 Autonomous SDET Academy** | **API & Performance Testing** | Advanced | **14 / 14 ✅ 完结** | 已完结的 API 自动化测试与性能压测（k6 等），适合评测 AI 服务吞吐与延迟。 | [进入系列](https://www.skakarh.com/series/api-performance-testing-zero-to-scale) |
| **🧠 Autonomous SDET Academy** | **Enterprise SDET Architect — Frameworks, CI/CD & Leadership** | Advanced | **6 / 14** | 企业级测试框架架构与 CI/CD 治理。 | [进入系列](https://www.skakarh.com/series/sdet-architecture-cicd-leadership) |
| **☁️ Cloud & Databases** | **TencentDB Agent Memory: Complete Zero to Hero** | Intermediate | **12 / 30** | 聚焦云数据库与 **Agent 持久化记忆架构**，与你今天 Day 2 的记忆持久化主题高度互补。 | [进入系列](https://www.skakarh.com/series/tencentdb-agent-memory-zero-to-hero) |
| **⚙️ API & Backend AI** | **Postman AI: Complete Zero to Hero** | Intermediate | **10 / 30** | AI 辅助 API 调试、契约测试与文档自动化。 | [进入系列](https://www.skakarh.com/series/postman-ai-zero-to-hero) |
| **🎭 Test Automation** | **Learn Playwright - Zero to Hero** | Intermediate | **13 / 30** | Playwright 入门到进阶基础篇。 | [进入系列](https://www.skakarh.com/series/playwright-zero-to-hero) |
| **📱 Mobile Testing** | **XCUITest iOS Testing: Complete Zero to Hero** | Intermediate | **24 / 30** | iOS 原生 UI 自动化测试长篇教程。 | [进入系列](https://www.skakarh.com/series/xcuitest-ios-testing-zero-to-hero) |
| **☁️ Cloud & Databases** | **SQL Mastery: From Basics to Advanced** | Advanced | **1 / 30** | SQL 进阶系列（刚起步 1 篇）。 | [进入系列](https://www.skakarh.com/series/sql-mastery-from-basics-to-advanced) |

#### ⏳ B. 目前为 `Coming Soon (0 / 30)` 的 24 个占位 Series（暂无需点入）
- **Languages (1)**：Learn Python - Zero to Hero
- **AI-Powered Development (1)**：AI Agents for QA: Zero to Hero
- **Data Science (1)**：Python for Data Science
- **Test Automation Frameworks (2)**：Learn Cypress Testing、Learn Selenium WebDriver
- **Mobile Testing (9)**：Appium、Detox、EarlGrey、Espresso、Flutter Integration Testing、Maestro、Robot Framework Appium、UI Automator、WebdriverIO Mobile
- **AI Data Science (3)**：DataRobot、Deepnote AI、Jupyter AI
- **DevOps AI (7)**：AWS Q Developer、Azure AI DevOps、Docker AI、GitHub Actions AI、Google Cloud AI、Kubernetes AI、Terraform AI

> **站内额外免费工具栏**：`skakarh.com` 底部还附带了 *The QA Handbook*、*Prompt Library*、*Interview Questions*、*30-Day Interview Prep* 与 *QA Glossary*，可按需查阅。

---

## 二、同类系统化 AI 学习网站全景整理（按三大主攻赛道）

以下 14 个网站与 `skakarh.com` 一样，均属于**成体系、长篇深度、带架构图或可运行代码**的工程学习标杆站，而非碎片化资讯号。

---

### 赛道 A：AI 编程、Agent 编排、系统架构与 Evals（8 个核心站）

#### 1. Hugging Face Learn（最完整的开源免费课程中心）
- **地址**：https://huggingface.co/learn
- **体系结构**：
  - **AI Agents Course** & **MCP Course**：从 Agent 工具调用、ReAct 循环、多步规划一路讲到 Model Context Protocol 服务端/客户端开发，自带免费代码实验与单元测试。
  - **LLM Course（原 NLP Course，12+ 章）**：Transformer 原理、`datasets`/`tokenizers`、Gradio 交互演示、Chat Templates、PEFT/LoRA 微调与 GRPO 推理模型对齐训练。
  - **专项免费课程**：Audio Course（语音/TTS）、Computer Vision Course、Deep Reinforcement Learning Course、Diffusion Models Course。
- **最适合何时看**：Week 2（MCP & Agent 原理补强）及后续需要理解微调/端侧小模型时。

#### 2. LangChain Academy（LangGraph 官方免费体系课）
- **地址**：https://academy.langchain.com/
- **体系结构**：
  - **Introduction to LangGraph（Python / JS 双版本）**：官方正统课程，覆盖 State/Reducers、SQLite/Postgres Checkpointer 持久化、Time-Travel、Human-in-the-Loop、Subgraphs 与多 Agent Supervisor。
  - **RAG 专项与 LangChain 基础**：切片策略、混合检索（Vector + BM25）、Reranking、结构化输出与 LangSmith 调试追踪。
- **最适合何时看**：Week 1–2（与 `skakarh.com` 的 LangGraph Zero to Hero 互为最佳搭档）。

#### 3. Prompt Engineering Guide（上下文与提示工程案头工具书）
- **地址**：https://www.promptingguide.ai/（支持简体中文切换）
- **体系结构**：由 DAIR.AI 维护，系统整理 18+ 种提示与推理范式（Few-Shot、CoT、ReAct、ToT、Self-Consistency 等），并持续扩展至 **Context Engineering、RAG、AI Agents 与安全对抗**，附论文出处与示例。
- **最适合何时看**：Week 1 查漏补缺，日常当参考词典随用随查。

#### 4. Hamel Husain's Blog（AI Evals 与生产调试圣经）
- **地址**：https://hamel.dev/
- **体系结构**：聚焦 **LLM Evals（评测体系）、错误分析（Error Analysis）、合成数据与微调实战**。招牌长文如 *Your AI Product Needs Evals*、*A Field Guide to Rapidly Improving AI Products*，手把手教工程团队如何从“凭感觉调 Prompt”升级到“数据驱动的评测闭环”。
- **最适合何时看**：Week 2（Day 12–14 结合 NB-3 搭建最小 Evals 脚本）与 Week 7–8 作品集打磨。

#### 5. Eugene Yan（LLM 系统设计模式与架构蓝图）
- **地址**：https://eugeneyan.com/
- **体系结构**：Amazon 应用科学家，文章以**极高信息密度 + 精美架构图**闻名。核心长文覆盖 *Patterns for Building LLM-based Systems & Products*、*LLM-as-a-Judge 评测实践*、RAG 召回重排与幻觉治理，篇篇可读作系统设计教材。
- **最适合何时看**：Week 2–3（建立企业级 AI 系统设计全局观）。

#### 6. Chip Huyen（《AI Engineering》作者的生产基础设施手册）
- **地址**：https://huyenchip.com/
- **体系结构**：定义现代 **AI Engineering** 技术栈的代表人物，博客系统拆解推理延迟与吞吐优化、Token 成本预算、上下文/RAG 工程、数据飞轮与实时监控运维，偏重规模化落地与工程权衡。
- **最适合何时看**：Week 2、Week 7–8（系统架构与职业面试准备必看）。

#### 7. Lilian Weng — Lil'Log（教科书级 AI 论文综述站）
- **地址**：https://lilianweng.github.io/
- **体系结构**：前 OpenAI 安全与研究负责人，经典长文如 *LLM Powered Autonomous Agents*、*Extrinsic Hallucinations in LLMs*、*Reward Hacking*、*Why We Think（测试时计算与推理模型）*，把海量前沿论文浓缩成极其清晰的工程心智模型。
- **最适合何时看**：任何想把某个底层机制（Agent 记忆/推理/幻觉）彻底吃透的周末深度阅读。

#### 8. Simon Willison's Weblog（AI 工程师的一手日常实战笔记）
- **地址**：https://simonwillison.net/
- **体系结构**：Django 联合创始人维护的高频工程博客，配有极强的标签检索系统。擅长拆解 **新模型一手实测、CLI 与本地开源模型工具链（`llm`）、SQLite 数据管道、Prompt 注入安全防御与 Vibe Coding 工程实践**。
- **最适合何时看**：日常追踪一手工程细节与避坑经验。

---

### 赛道 B：AIoT与AI硬件（ESP32 / 端侧视觉 / 网球羽毛球运动传感）（4 个核心站）

#### 9. Random Nerd Tutorials（ESP32 保姆级系统教程第一站）
- **地址**：https://randomnerdtutorials.com/
- **体系结构**：ESP32 / ESP32-S3 / ESP32-CAM 领域最系统化的零基础到进阶站，涵盖引脚定义、供电防掉电、Wi-Fi/BLE/MQTT 通信、传感器驱动（如 IMU 陀螺仪）到 ESP32-CAM 实时视频流服务器，每篇配完整接线图与可复制代码。
- **最适合何时看**：Week 5（打牢 ESP32 硬件基础与传感器通信）。

#### 10. Edge Impulse Docs（TinyML 与端侧传感器 AI 全流程手册）
- **地址**：https://docs.edgeimpulse.com/
- **体系结构**：端侧机器学习黄金标准文档，提供完整的端到端项目教程：
  - **IMU 运动/手势识别**：从 6 轴加速度/陀螺仪数据采集、频域 DSP 特征提取到模型训练与量化；
  - **FOMO 超轻量视觉目标检测 & 语音关键词唤醒**；
  - **一键导出优化后的 C++ 库**直接烧录到 **ESP32-S3 / Arduino / Linux 边缘盒子**。
- **最适合何时看**：Week 5–6（做**网球/羽毛球拍尾盖 IMU 挥拍检测**或端侧轻量视觉原型的最顺手平台）。

#### 11. Seeed Studio Wiki（微型 AIoT 硬件与边缘视觉实战库）
- **地址**：https://wiki.seeedstudio.com/
- **体系结构**：紧密结合 **XIAO ESP32-S3 Sense**、Grove 视觉模块与树莓派/reComputer 边缘盒子，提供手把手的摄像头接入、SenseCraft AI 无代码部署、端侧视觉推理与多传感器融合实战文档。
- **最适合何时看**：Week 5–6（硬件选型 BOM 与快速搭建低成本物理原型）。

#### 12. NVIDIA Jetson AI Lab（高性能边缘视觉与端侧大模型实验库）
- **地址**：https://www.jetson-ai-lab.com/
- **体系结构**：NVIDIA 官方维护的系统化实验站，专门针对 Jetson Orin / Thor 等边缘 GPU 硬件，提供开箱即用的容器化教程，覆盖 **TensorRT 实时视频推理、端侧 VLM 视觉语言模型、实时语音交互与具身 VLA 模型**。
- **最适合何时看**：Week 5–6（对比 MCU vs. 边缘视觉盒子方案，落地高速球场视觉追踪如 TrackNet）。

---

### 赛道 C：AI 医疗与生物研发（2 个核心站）

#### 13. TeachOpenCADD（开源计算机辅助药物设计体系课程）
- **地址**：https://teachopencadd.readthedocs.io/
- **体系结构**：由柏林自由大学 Volkamer Lab 维护的模块化教学站（Talktorials），每一讲均为“生物学原理 + 可直接运行的 Python Jupyter Notebook”，系统覆盖：
  - ChEMBL 生物活性数据获取与清洗；
  - 分子相似性、ADME 性质过滤与子结构搜索；
  - **蛋白-配体分子对接（Molecular Docking）**、结构生物信息学分析与激酶机器学习预测模型。
- **最适合何时看**：Week 3（学习 Boltz-2 / Chai-1 / AlphaFold 3 时用于夯实药物研发工程流水线）。

#### 14. Practical Cheminformatics Tutorials（实战分子机器学习 Notebook 集）
- **地址**：https://github.com/PatWalters/practical_cheminformatics_tutorials
- **体系结构**：由资深计算化学家 Pat Walters 编写的开源实战教程集合，使用 **RDKit + Pandas + Scikit-Learn / PyTorch** 带你从零做 SMILES 解析、分子指纹、构效关系（SAR）聚类与活性预测模型，全部零门槛可在 Colab 跑通。
- **最适合何时看**：Week 3（快速上手 Python 分子数据处理与小分子 ML 实验）。

---

## 三、全 15 站横向速查 & 与你 8 周计划的联动地图

| 计划阶段 | 核心目标 | 推荐主攻网站（按顺序） | 互补用法建议 |
| :--- | :--- | :--- | :--- |
| **Week 1**（当前） | 上下文工程、记忆持久化、Claude Code / Codex / Antigravity | **skakarh.com**（`LangGraph`、`Claude Code`、`Codex`、`TencentDB Agent Memory`） + **PromptingGuide** | `skakarh.com` 跟着敲步骤，PromptingGuide 查范式定义。 |
| **Week 2** | MCP 协议、多 Agent 编排、RAG 与 Evals | **skakarh.com**（`Learn MCP`、`Agentic QA & LLMs` 完结篇） + **Hugging Face Learn（Agents/MCP）** + **LangChain Academy** + **Hamel Husain / Eugene Yan** | 用 LangChain Academy / HF 学标准概念，用 `skakarh.com` 和 Hamel 补齐测试与 Evals 闭环。 |
| **Week 3–4** | 分子结构共折叠、临床 Agent 与 FHIR 合规 | **TeachOpenCADD** + **Practical Cheminformatics** + **NB-7 站内精读** | 用两个开源 Notebook 站跑通真实分子数据，再叠加 NB-7 的 Boltz-2/Chai-1/MedGemma/FHIR 实战。 |
| **Week 5–6** | ESP32 硬件、端侧量化与网球/羽毛球运动 AI 硬件 | **Random Nerd Tutorials** + **Edge Impulse Docs** + **Seeed Studio Wiki** + **Jetson AI Lab** | 拍柄 IMU 挥拍检测走 `Random Nerd + Edge Impulse + Seeed`；球场高速视频追踪走 `Jetson AI Lab + ExecuTorch`。 |
| **Week 7–8** | 端到端王牌作品集、系统优化与面试答辩 | **Chip Huyen** + **Lilian Weng** + **Simon Willison** | 完善架构设计、延迟成本评估与安全防护，输出高水平复盘与作品集。 |

---

### 下一步可执行建议
1. **本周立刻可用**：`skakarh.com` 的 **`LangGraph (18/30)`**、**`Claude Code (16/30)`**、**`Learn MCP (16/30)`** 与已完结的 **`Agentic QA & LLMs (18/18)`** 内容已非常成熟，可直接对照你的 Week 1–2 进度挑着读。
2. **避坑提醒**：`skakarh.com` 上标为 `0 / 30` 的 DevOps / Python / Data Science / 大部分 Mobile 系列目前只是规划占位，不必花时间点进去。
3. **联动知识库**：如果你希望把其中某几个站的核心系列（例如 `skakarh.com` 的 *MCP Zero to Hero* / *Claude Code*，或 *Edge Impulse* / *TeachOpenCADD* 核心页面）收录进对应的 NotebookLM 知识库与网站「精选资源」，随时告诉我即可批量导入。
