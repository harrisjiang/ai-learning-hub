# AI Mastery Hub · 仓库工程协作规范（AGENTS.md）

## 1. 三文档同步铁律（MANDATORY）
每次在本仓库中**新增、修改或删除功能需求、架构/数据模型/UI 交互设计、配置项或自动化脚本行为**时，**必须在同一次 Git 提交（commit）中同步更新以下三份核心文档**：
1. **需求文档** [docs/PRD.md](./docs/PRD.md)：更新对应 `FR-xx` 需求条目、数据字典（若有新增/改动文件），并在文末「需求变更日志（Changelog）」追加一行记录。
2. **设计文档** [docs/DESIGN.md](./docs/DESIGN.md)：同步更新受影响的架构图、数据 Schema、状态与 Gist 合并协议、UI 层级/响应式规范或自动化流水线设计，并在文末「设计变更日志（Changelog）」追加一行记录。
3. **测试文档** [docs/TEST_PLAN.md](./docs/TEST_PLAN.md)：更新或新增对应 `TC-xx` 测试用例，并在推送前执行第 1 节「快速回归门禁」，在文末「测试变更记录」写入本次实测结果。

## 2. 统一配置与命名约束
- 所有可调业务参数与抓源关键词统一维护在 [data/config.json](./data/config.json)，负反馈过滤规则维护在 [data/feedback-rules.json](./data/feedback-rules.json)，新增规则优先走配置而非硬编码。
- 三大赛道名称中的硬件赛道**严格写作 `AIoT与AI硬件`**（`AIoT` 与 `与` 之间**无空格**）。
- 每日动手实战（`practicePlaybook`）必须坚持**零付费 API Key、纯 Python 标准库离线可运行**优先原则；每日复盘（`review20`）必须配齐默认折叠参考答案与出处（`reviewGuide`）。
- 严禁向仓库提交任何 GitHub PAT、API Key 或 Cookie 凭据。

## 3. 发版前必跑回归门禁
```bash
node --check app.js
python3 -m py_compile scripts/discover_daily_feeds.py scripts/discover_agent_tool_updates.py scripts/check_yesterday_progress.py scripts/sync_user_workspace.py scripts/sync_kb_notebooks.py scripts/fetch_clean_en_markdown.py scripts/sync_resource_feedback.py
python3 scripts/fetch_clean_en_markdown.py --audit
```
同时校验 `data/*.json`、`data/curriculum/*.json` 与 `data/kb/index.json` 合法且精选资源无重复 URL。
