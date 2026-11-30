# Dev Lifecycle WeCom

把开发生命周期事件（需求→开发→测试→上线）upsert 到企业微信智能表格「项目需求记录」，并挂载 PRD / 审查报告等产物附件。与 `citybox-dev` 套件配套：在各阶段停止点读取脚本 JSON 事实后落表。

## 核心机制

- **阶段→状态映射**：规划中 / 开发中 / 测试中 / 已上线，同一需求同一行随阶段流转。
- **ledger 降级模式**：无「获取成员文档内容」读授权时，用本地台账 `scripts/ledger.py`（key→record_id，存 `~/.citybox-dev/lifecycle-ledger.json`）定位旧行走 update，查不到才 add。已实测「新建→同行状态流转」闭环。
- **字段映射缓存**：`references/field-mapping.md` 记录已验证的底层 API 字段名（视图显示名≠底层名，如「需求PRD」底层是「附件」）。
- 获读授权后升级：get_fields 刷新映射 + get_records 校准台账。

## 前置依赖（重要）

写表 / 传附件依赖企微 MCP 工具（`smartsheet_add_records` / `smartsheet_update_records` / `upload_doc_file` 等）。**Cursor 默认没有这些工具**，需在 Cursor 的 MCP 设置中配置提供企微能力的 MCP server；千问办公（QwenWork）侧由 wecom-mcp 连接器原生提供。未配置 MCP 时，本插件只能跑本地台账，无法落表。

## 安装

- 团队成员：Cursor Settings → Plugins → citybox 市场 → 安装 `dev-lifecycle-wecom`
- 本机开发验证：复制到 `~/.cursor/plugins/local/dev-lifecycle-wecom/`