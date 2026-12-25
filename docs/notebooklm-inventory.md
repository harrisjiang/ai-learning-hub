# NotebookLM 知识库全景说明文档

> **检查时间**：2026-12-19 ｜ **关联账号**：`harris.jiang@sonos.com`

---

## 一、全局总览

当前 NotebookLM 账号中共包含 **8 个笔记本**、**1 个分组（Collection）**、**277 份来源（Sources）**、**9 份 Studio 产物**（6 张信息图 + 3 份 PPT），暂无手动保存的笔记（Notes = 0）。

```mermaid
flowchart LR
    Account["NotebookLM 账号<br/>8 笔记本 · 277 来源 · 9 产物"]
    Group["分组：AI学习 (6本 · 274来源)"]
    Standalone["未分组独立笔记本 (2本 · 3来源)"]

    Account --> Group
    Account --> Standalone

    Group --> N1["1. 上下文工程与AI原生工作流 (66)"]
    Group --> N2["2. AI智能体开发与MCP协议生态 (42)"]
    Group --> N3["3. 企业级RAG、数据治理与AI评测 (39)"]
    Group --> N4["4. AI原生软件工程与全栈开发实践 (46)"]
    Group --> N5["5. 实时多模态交互与世界模型应用 (45)"]
    Group --> N6["6. 端侧智能、具身智能与垂直行业落地 (36)"]

    Standalone --> N7["内容转录 (1)"]
    Standalone --> N8["Archive (2)"]
```

### 笔记本一览表

| 所属分组 | 笔记本名称 | 来源数 | Studio 产物 | 笔记数 | 创建 / 更新日期 | 链接 |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **AI学习** | 📄 AI学习｜1. 上下文工程与AI原生工作流 | 66 | 1 信息图 + 2 PPT | 0 | 2026-12-19 | [打开](https://notebook.google.com/notebook/ae01a10b-bb6d-449b-b379-c989776df9fd) |
| **AI学习** | 🐍 AI学习｜2. AI智能体开发与MCP协议生态 | 42 | 1 信息图 + 1 PPT | 0 | 2026-12-19 | [打开](https://notebook.google.com/notebook/356aa072-83d2-41a6-8747-1381e7be1709) |
| **AI学习** | 📄 AI学习｜3. 企业级RAG、数据治理与AI评测(Evals) | 39 | 1 信息图 | 0 | 2026-12-19 | [打开](https://notebook.google.com/notebook/d3cee6b8-d043-4218-9ede-518e282d2280) |
| **AI学习** | 💻 AI学习｜4. AI原生软件工程与全栈开发实践 | 46 | 1 信息图 | 0 | 2026-12-19 | [打开](https://notebook.google.com/notebook/17fcb19e-a781-4572-aeb9-3e0b9aafebef) |
| **AI学习** | 🎙️ AI进阶｜5. 实时多模态交互与世界模型应用 | 45 | 1 信息图 | 0 | 2026-12-19 | [打开](https://notebook.google.com/notebook/bb2441a3-e556-488d-b78e-8cf10d209638) |
| **AI学习** | 🤖 AI进阶｜6. 端侧智能、具身智能与垂直行业落地 | 36 | 1 信息图 | 0 | 2026-12-19 | [打开](https://notebook.google.com/notebook/0aa7207c-7396-4edf-9913-96fc884e3e3c) |
| *未分组* | 🤖 内容转录 | 1 | 0 | 0 | 2026-12-19 | [打开](https://notebook.google.com/notebook/7576efcb-4a6d-4cfc-96e7-551f5355124d) |
| *未分组* | 📔 Archive | 2 | 0 | 0 | 2026-02-06 | [打开](https://notebook.google.com/notebook/344110e2-9ef0-4b9d-bb82-d149c7cc5c76) |

---

## 二、分组【AI学习】各笔记本详览

> 分组 ID：`e7f9cd98-1b47-4d8f-a740-4ce2d19215d3` ｜ 共 6 个笔记本、274 份来源，全部由 Deep Research 搜集导入，聚焦 2025–2026 权威官方文档、工程实践指南、开源代码与学术基准。

---

### 1. AI学习｜1. 上下文工程与AI原生工作流
- **链接**：https://notebook.google.com/notebook/ae01a10b-bb6d-449b-b379-c989776df9fd
- **来源总数**：66 份
- **核心内容**：系统讲解如何从“单轮 Prompt 技巧”升级到生产级 **上下文工程（Context Engineering）**——包括有限 Token 窗口管理与注意力衰减治理、**Prompt / Context Caching（缓存降本提速）**、Agent 长短期记忆与 Checkpointer 状态持久化、**结构化输出（Structured Outputs / Pydantic / Instructor / Constrained Decoding）** 的 100% 可靠性保障，以及 Evals 校验与多模态文档理解工作流。
- **来源构成与代表性资料**：
  - **大厂官方文档 & Cookbook**：Anthropic《Effective context engineering for AI agents》、OpenAI Developers（Prompt Caching 201、Structured Outputs、Responses API 迁移指南、Evals API 结构化输出评测、GPT-5.4 文档与视觉理解、模型蒸馏与会议音频智能流水线）、Google AI Studio（Gemini Context Caching 官方文档）、AWS（Dottxt Outlines 结构化输出）。
  - **Agent 记忆与状态管理**：LangChain / LangGraph 官方文档与博客（Short-term Memory、Persistence、Checkpointing、Deep Agents 记忆机制）、开源 GitHub 示例（基于 Ollama + SQLite 的本地长短期记忆实战）。
  - **结构化输出工程实践**：Instructor 官方文档与 GitHub 源码（Pydantic 校验与自动重试机制）、AI Engineer 演讲《Pydantic is STILL all you need》、Nylas Email Agent 实战指南、Python 结构化提取库横向对比。
  - **架构与协议补充**：MCP 官方规范（2025-06-18 / 2026-07-28）、2026 长上下文窗口成本与延迟基准研究、YouTube《Build Hour: Prompt Caching》。
- **已生成的 Studio 产物（3 份）**：
  - 🖼️ 信息图：**上下文工程与AI工作流图谱**
  - 📊 PPT：**The 2026 AI Engineering Playbook**
  - 📊 PPT：**Production AI Blueprint**

---

### 2. AI学习｜2. AI智能体开发与MCP协议生态
- **链接**：https://notebook.google.com/notebook/356aa072-83d2-41a6-8747-1381e7be1709
- **来源总数**：42 份
- **核心内容**：聚焦 **AI 智能体（Agent）与多智能体（Multi-Agent）生产级架构** 及 **MCP（Model Context Protocol）协议生态**。涵盖单 Agent 工作流、Supervisor 调度模式、Graph 编排与并行执行，横向对比 Google ADK、OpenAI Agents SDK、LangGraph、CrewAI 等 2026 主流框架，并深入 MCP 协议规范（含 JSON-RPC、Progressive Disclosure、Code Execution 优化 Token 效率）及用 FastMCP 开发部署 Python MCP Server 的实操路径。
- **来源构成与代表性资料**：
  - **MCP 协议与标准规范**：Anthropic《Introducing the Model Context Protocol》与《Code execution with MCP for efficient agents》、modelcontextprotocol.io 官方规范与架构文档（2025-11-25 / 2026-07-28）、企业级 MCP 治理与 JSON-RPC 原理解析。
  - **主流 Agent 框架官方文档**：Google Developers Blog & ADK 官方文档（Agents、Graph-based workflows、Workflow patterns）、OpenAI（《A Practical Guide to Building AI Agents》、OpenAI Agents SDK 官方文档与演进路线）、LangChain / LangGraph（Multi-Agent Supervisor 参考文档、Subagents 个人助手示例）。
  - **2026 框架选型与工程实操**：Towards AI / LangChain 2026 主流 Agent 框架生产对比、PrefectHQ `fastmcp` GitHub 仓库与 `gofastmcp.com` 快速入门/Tools/Resources 教程、CircleCI + FastMCP 部署实践、Splunk《如何持续优化 LangGraph 多智能体系统》、YouTube FastMCP 实战视频。
- **已生成的 Studio 产物（2 份）**：
  - 🖼️ 信息图：**AI 智能体工程指南**
  - 📊 PPT：**2026 AI智能体生产架构蓝图**

---

### 3. AI学习｜3. 企业级RAG、数据治理与AI评测(Evals)
- **链接**：https://notebook.google.com/notebook/d3cee6b8-d043-4218-9ede-518e282d2280
- **来源总数**：39 份
- **核心内容**：围绕企业级 **生产 RAG 架构、数据安全合规与 LLM 持续评测/可观测性**。核心主题包括：超越纯向量检索的混合检索（Hybrid Search）与重排（Reranking）、**RAG vs. 长上下文（Long Context）** 在成本/延迟/准确率上的 2026 实测决策依据、文档级 ACL 权限控制与多租户隔离（防止越权泄露）、Ragas 等持续评测体系，以及基于 **OpenTelemetry GenAI 语义规范** 对 LLM 调用、Agent 推理和 MCP 工具的全链路追踪。
- **来源构成与代表性资料**：
  - **生产级 RAG 架构手册**：Splunk 企业级 RAG 架构指南、Practical Logix / Atolio / Performalytic / Onyx AI 等 2026 企业 RAG 架构与选型手册、Agentic RAG 落地经验总结。
  - **安全权限与数据治理**：Oracle 开发者博客《Secure Enterprise RAG: ACLs, Tenant Filters, Provenance》、企业级文档 ACL 检索时鉴权实践与大规模失效分析、RAG 防护研究综述（arXiv 2610.30193）。
  - **RAG vs. 长上下文实测与论文**：多篇 2025–2026 arXiv 论文（RAG 系统综述、结构化企业数据查询挑战、跨语言技术问答对比、长上下文与 RAG 的 Token 成本与认知准确度研究、多跳问答自适应句子过滤）以及 30 份长 PDF / 171 题实测基准。
  - **AI 评测与 OpenTelemetry 可观测性**：Ragas 官方文档（Answer Relevance 等指标）、Atlan 2026 RAG 评测指南、OpenTelemetry 官方 GenAI 语义规范（v1.45.0）与 2026 官方博客、MLflow / Dynatrace / Dash0 / Greptime 的 OTel 追踪实践及可运行 Python/TS 配方。
- **已生成的 Studio 产物（1 份）**：
  - 🖼️ 信息图：**2026企业级RAG全景指南**

---

### 4. AI学习｜4. AI原生软件工程与全栈开发实践
- **链接**：https://notebook.google.com/notebook/17fcb19e-a781-4572-aeb9-3e0b9aafebef
- **来源总数**：46 份
- **核心内容**：剖析 2025–2026 软件工程从“被动代码补全”转向 **Agentic Coding（智能体编程）** 的范式变革。核心聚焦 **规范驱动开发（Spec-Driven Development, SDD）**——用版本化需求规约替代随意聊天 Prompt 指导 AI 编程代理；对比 Antigravity、Claude Code、OpenAI Codex、Gemini CLI / Jules、Cursor、Windsurf 等平台；并深入 Agent 安全沙箱架构、AI 自动化代码审查与 Playwright AI 自动化测试。
- **来源构成与代表性资料**：
  - **规范驱动开发（SDD）专题**：GitHub 官方博客《Spec-driven development with AI》及开源工具包、多篇 2026 SDD 完整工程手册与开发者实战经验。
  - **大厂与一线工程方法论**：Anthropic / Claude 官方指南（Agentic Coding 入门、Writing effective tools for agents、Building effective AI agents 常见架构模式、Skills over MCP、Claude Managed Agents）、GitHub 官方博客《GitHub Agentic Workflows 安全架构深度解析》、AWS Builder Center（AI IDE 对比分析）、Google Cloud（Delivery Hero 真实案例及 101 个行业落地案例）。
  - **AI 编程工具深度对比与实操**：freeCodeCamp（Claude Code / Codex / Gemini 实战）、Google Antigravity vs. Gemini Code Assist 深度对比、Google Jules 异步编程代理、Cursor 内部原理解析与 Composer 模型评测、AI Agent 沙箱安全架构对比、Playwright AI 自动化测试与 Top 12 AI Code Review Agents。
- **已生成的 Studio 产物（1 份）**：
  - 🖼️ 信息图：**AI原生软件工程全景指南**

---

### 5. AI进阶｜5. 实时多模态交互与世界模型应用
- **链接**：https://notebook.google.com/notebook/bb2441a3-e556-488d-b78e-8cf10d209638
- **来源总数**：45 份
- **核心内容**：覆盖下一代 **实时多模态双向交互（语音/视频流）** 与 **生成式世界模型（World Models）** 两大前沿赛道。工程部分详述 Google **Gemini Live API**（Vertex AI / Firebase / AI Studio）与 OpenAI **Realtime API** 的原生音频流架构、WebRTC 与 WebSocket 传输协议、PCM16 音频编解码、VAD（语音活动检测）打断控制、Function Calling 与 LiveKit 实时语音 Agent 开发；研究部分涵盖 Google DeepMind **Genie / Genie 2 / Project Genie** 及 Decart **Oasis 2.0** 交互式 3D 世界模型。
- **来源构成与代表性资料**：
  - **Gemini Live API 官方与实战**：Google Cloud / Vertex AI / AI Studio / Firebase AI Logic 官方文档与 API 参考、`google-gemini/gemini-live-api-examples` GitHub 示例库、Google Colab WebSocket 实战 Notebook、实时音频翻译器案例、DataCamp & YouTube 语音 Agent 构建教程。
  - **OpenAI Realtime API & WebRTC/WebSocket**：OpenAI 官方指南（Realtime API、WebRTC、WebSockets、Realtime Conversations、Server-side Controls）、Microsoft Azure Foundry WebSocket 指南、webrtcHacks 非官方深度解析、PCM16 音频处理实战、2026 Gemini Live vs. OpenAI Realtime 价格/延迟/电话客服基准对比。
  - **开源语音智能体框架**：`livekit/agents` GitHub 仓库与 LiveKit 官方 Python 语音 Agent 完整教程。
  - **世界模型前沿**：DeepMind 官方博客《Genie 2: A large-scale foundation world model》、Google Blog《Project Genie》、arXiv 原始论文《Genie: Generative Interactive Environments》、DeepLearning.AI 解读与 Decart Oasis 2.0。
- **已生成的 Studio 产物（1 份）**：
  - 🖼️ 信息图：**实时多模态AI全栈架构指南**

---

### 6. AI进阶｜6. 端侧智能、具身智能与垂直行业落地
- **链接**：https://notebook.google.com/notebook/0aa7207c-7396-4edf-9913-96fc884e3e3c
- **来源总数**：36 份
- **核心内容**：连接大模型与物理世界及边缘设备，聚焦 **具身智能 VLA（视觉-语言-动作）模型**、**极限模型量化（FP4 / Sub-4-bit / 1-bit）** 与 **端侧推理部署（ExecuTorch / ROS 2 / 嵌入式微控制器 / Edge MLOps）**。涵盖从前沿机器人策略模型选型到端侧导出、降级、硬件委托与工业化运维的完整技术链条。
- **来源构成与代表性资料**：
  - **具身智能 VLA 前沿论文与对比**：Physical Intelligence 系列论文（$\pi_0$、$\pi_{0.5}$、$\pi^*_{0.6}$）、VLA 综合综述（arXiv 2505.04769）、Voxel51 2026 VLA 横向评测（OpenVLA / $\pi_0$ / GR00T / SmolVLA）、RoboCloud 开源机器人技术栈（LeRobot / ROS 2 / Isaac Lab）与云边协同基准提案。
  - **前沿量化与压缩技术**：BitVLA（1-bit 机器人操控 VLA）、ActQuant（Sub-4-bit 动作引导量化）、EaqVLA（编码对齐量化）、FP4 全量化训练、NVFP4 训练后量化（ScaleSweep / Replay the Curvature）、SpinQuant 以及 LLM 量化综合评估（均来自 2024–2026 arXiv 论文）。
  - **端侧部署与 Edge MLOps 实操**：PyTorch ExecuTorch 官方文档（v1.5 导出与 Lowering）、`pytorch/executorch` GitHub 仓库与 Google Colab 导出教程、ExecuTorch for ROS 2 RFC、Arm Developer 微控制器部署指南、Android XNNPACK 实战、Edge Impulse 与 Red Hat Edge AI MLOps 实践、YouTube 机器人策略跨端部署视频。
- **已生成的 Studio 产物（1 份）**：
  - 🖼️ 信息图：**具身智能 VLA 部署指南**

---

## 三、未分组独立笔记本详览

### 7. 🤖 内容转录
- **链接**：https://notebook.google.com/notebook/7576efcb-4a6d-4cfc-96e7-551f5355124d
- **来源总数**：1 份 ｜ **Studio 产物**：0 ｜ **笔记数**：0
- **核心内容**：存放通过 Get笔记转写的 B 站视频深度整理文稿，系统介绍如何将 NotebookLM（知识大脑）与 Antigravity（执行躯干）通过 MCP 打通，并利用 Skills 和个人档案 Markdown 固化高效 AI 工作流（含突破 PPT 15 页限制、批量 Deep Research 建库、自动学习规划与 UI 重设计等五大玩法）。
- **来源明细**：
  1. **NotebookLM × Antigravity 五大进阶玩法：从突破PPT限制到MCP远程操控超级知识库**（来源：B站 `BV1EDcSzxErw` Get笔记转写文稿，约 9,335 字）

---

### 8. 📔 Archive
- **链接**：https://notebook.google.com/notebook/344110e2-9ef0-4b9d-bb82-d149c7cc5c76
- **来源总数**：2 份 ｜ **Studio 产物**：0 ｜ **笔记数**：0
- **核心内容**：个人技术运维归档笔记本，涵盖 Apple Silicon Mac 容器环境配置（Colima + Rosetta 2 运行 x86 Linux 容器，理清 Lima / Docker Desktop / Docker Engine 区别）以及 Ubuntu 轻量级图形桌面远程访问配置（XFCE + TigerVNC）。
- **来源明细**：
  1. **Colima与Rosetta使用指南**
  2. **Ubuntu VNC 访问配置指南**

---

## 四、检查发现与维护建议

> [!TIP]
> 整体知识库结构清晰、权威度高且 2025–2026 时效性极强，以下几点可按需进一步优化：

1. **少量重复或低相关来源可按需清理**：
   - **笔记本 1（上下文工程）**：`Gemini Context Caching` 官方文档存在 3 条相似路径（`ai.google.dev` 英文/土耳其语、`aistudio.google.com`），可保留 1 条主英文文档。
   - **笔记本 5（实时多模态）**：包含 2 条非官方镜像/杂项新闻（`health.gov.za` / `kra.go.ke` 上的 Genie 2 转载页、Engadget 综合早报），可考虑删除以保持信息纯净度。
   - **笔记本 6（具身智能）**：`π0.5`（abs / html / pdf 共 3 条）和 `BitVLA`（v1 / v2 共 2 条）有版本重复，可只保留最新版 HTML 论文。
2. **笔记沉淀建议**：目前全部 8 个笔记本的 **Notes 均为 0**，后续在任意笔记本里进行深度提问或跨笔记总结时，可将高价值回答一键保存为 Note（`chat_save_to_note`），逐步形成你的个人提炼笔记。
3. **定期增量更新**：`AI学习` 分组下的 6 个笔记本均已登记在 [topics.json](file:///Users/harris/.gemini/config/skills/notebooklm-topic-research/resources/topics.json) 中，后续只需说“更新我的 AI 学习笔记本”，即可按 `notebooklm-topic-research` Skill 自动补充最新资料并去重。
