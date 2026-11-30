---
name: dev-lifecycle-wecom
description: 把开发生命周期事件（需求→开发→测试→上线）自动 upsert 到企业微信智能表格并挂载产物附件。用于在 citybox-dev-skills 各阶段停止点或用户手动触发时落表；不用于生成 PRD 正文（转 create-requirements）、不用于代码审查（转 citybox-code-review）。
version: 0.1.0
---

# dev-lifecycle-wecom：开发生命周期 → 企微智能表格桥接

统一写表层。任何宿主 Agent（QwenWork / Cursor / Grokbot）产生阶段事件后调用本 skill，把事件落到企微智能表格的同一行，并挂载产物附件。复用已验证的 wecom-mcp 写表 / 附件能力；读授权（获取成员文档内容）为可选增强，未授权时自动降级。

## 前置

- wecom-mcp 连接器已登录且基础「文档」授权有效（过期时提示机器人创建者重授）。
- 目标表 URL 与 sheet_id 已知（默认见 references/field-mapping.md）。
- 读授权可选：有则用 get_fields/get_records 校准；无则走 ledger 降级。

## 阶段 → 状态映射

| 阶段事件 | 状态值 | 典型附件 |
| --- | --- | --- |
| 需求出现（explore/research/plan） | 规划中 | PRD/规格 |
| 开发（delegate/implement） | 开发中 | 设计稿/分支说明 |
| 测试（code-review/门禁） | 测试中 | 审查/测试报告 |
| 上线（merge 门禁 PASS） | 已上线 | 上线记录/commit |

状态选项以目标表实际为准；缺「测试中」时先用 smartsheet_update_fields 补选项（写权限即可）。

## 工作流

1. **读字段映射**：先读 references/field-mapping.md 缓存。已授权读则调 smartsheet_get_fields 刷新缓存；未授权用缓存的底层字段名（注意视图显示名≠底层名，如「需求PRD」底层是「附件」）。
2. **解析事件**：确定 stage、requirement_key（需求标题/编号）、artifacts（本地文件路径列表）。
3. **upsert**：
   - 查 ledger（scripts/ledger.py get <key>）得 record_id → 调 smartsheet_update_records 更新状态/时间。
   - 无 record_id → 调 smartsheet_add_records 新建，把返回 record_id 写 ledger（put）。
   - 已授权读时优先 smartsheet_get_records 按标题校准 record_id，纠正 ledger 漂移。
4. **挂附件**：对每个 artifact 调 upload_doc_file 得 file_id，写入「附件」列（update_records）。文件命名含需求标题。
5. **回执**：输出 record_id、状态、附件名；未授权读时明确披露"create-only/ledger 模式，未做读校准"。

## 降级与停止点

- 无读授权：仅 add/update + ledger，不做 get_records 校准；首次使用前向用户说明该限制。
- 写表前确认目标表 URL/sheet_id 与用户意图一致；删除记录（delete_records）必须先经用户确认。
- 字段名报 2022004 时按 field-mapping.md 的探测法修正，不盲目重试。

## 验证

- 写后用浏览器打开表格截图确认行与附件；已授权读则 get_records 复核。
- ledger 与表格不一致时以 get_records 为准并回写 ledger。