---
name: dev-lifecycle-wecom
description: 把开发生命周期事件（需求→开发→测试→上线）自动 upsert 到企业微信智能表格并挂载产物附件。用于在 citybox-dev-skills 各阶段停止点或用户手动触发时落表；不用于生成 PRD 正文（转 create-requirements）、不用于代码审查（转 citybox-code-review）。
version: 0.2.2
---

# dev-lifecycle-wecom：开发生命周期 → 企微智能表格桥接

统一写表层。任何宿主 Agent（QwenWork / Cursor / Grokbot）产生阶段事件后调用本 skill，把事件落到企微智能表格的同一行，并挂载产物附件。读授权（获取成员文档内容）已开通时以 get_records 读校准 upsert 为主模式；未授权/过期时自动降级为本地台账模式。

## 前置

- wecom-mcp 连接器已登录且基础「文档」授权有效（过期时提示机器人创建者重授）。
- 目标表 URL 与 sheet_id 已知（默认见 references/field-mapping.md）。
- 宿主必须有企微 MCP 工具（smartsheet_* / upload_doc_file）。QwenWork 由 wecom-mcp 连接器提供；Cursor/Grokbot 需另行配置企微 MCP server，否则只能跑本地台账。

## 阶段 → 状态映射（以目标表实际选项为准）

| 阶段事件 | 状态值 | 典型附件 |
| --- | --- | --- |
| 需求出现（explore/research/plan） | 规划中 | PRD/规格 |
| 派发开发（delegate/implement） | 开发中（未开工可用 待开发） | 设计稿/分支说明 |
| 测试（code-review/门禁） | 测试中 | 审查/测试报告 |
| 上线（merge 门禁 PASS） | 已完成 | 上线记录/commit |
| 需求取消 | 已取消 | — |

当前表无「已上线」选项，上线映射为「已完成」。选项变化时先 get_fields 核实，缺选项用 smartsheet_update_fields 补（写权限即可），改表结构前征求用户确认。

## 工作流

1. **读字段映射**：先读 references/field-mapping.md 缓存；缓存日期陈旧或报字段错误时调 smartsheet_get_fields 刷新并回写缓存。
2. **解析事件**：确定 stage、requirement_key（**优先用需求编号 REQ-xxx**，无编号时用需求标题）、artifacts（本地文件路径列表）。
3. **upsert（读校准主模式）**：
   - smartsheet_get_records 拉取记录，按「需求编号」文本精确匹配定位 record_id（无编号的旧行按「需求描述」标题匹配）。
   - 命中 → smartsheet_update_records 更新状态/时间/说明；同时把 record_id 回写 ledger（put，key=需求编号）。
   - 未命中 → 分配新编号（现有最大 REQ 序号 +1），smartsheet_add_records 新建（需求编号+需求描述+状态+优先级+提报时间+**所属模块**），返回 record_id 写 ledger。模块定位与关联写入姿势见 field-mapping.md「建需求的完整姿势」；用户未指定模块时询问，不猜。
   - get_records 不可用（读授权过期）→ 降级：ledger get 命中走 update，未命中走 add；回执中披露"ledger 降级模式，未做读校准"。
4. **挂附件与关联**：对每个 artifact 调 upload_doc_file 得 file_id，写入「附件」列（update_records）。文件命名含需求编号或标题。大文件 base64 会截断主会话上下文——压缩后委托子代理读取上传，按字节数校验。**所属模块等关联列 MCP 写不了（静默丢弃），必须用 wecom-cli records update 写 `[{"record_id":...}]`**，姿势见 field-mapping.md；写后必须回读验证。
5. **回执**：输出需求编号、record_id、状态、附件名；降级模式须明确披露。

## 值格式速查

- TEXT：`[{"type":"text","text":...}]`；SINGLE_SELECT：`[{"text":"测试中"}]`
- DATE_TIME：毫秒时间戳字符串；USER：`[{"user_id":...,"id_type":1}]`（负责人列会触发通知，慎填）
- ATTACHMENT：`[{"file_id":...}]`；关联列（所属模块/所属项目）值为关联 record_id 数组，非必填可留空

## 降级与停止点

- 读授权过期：仅 add/update + ledger，不做读校准；向用户说明限制并给出授权指引（help_message 链接）。
- 写表前确认目标表 URL/sheet_id 与用户意图一致；删除记录（delete_records）必须先经用户确认，删除后同步 ledger remove。
- 字段名报 2022004 时按 field-mapping.md 的探测法修正，不盲目重试。
- 测试/演示行验证后征求用户确认再清理（delete_records + ledger remove），不留残留。

## 验证

- 写后优先 get_records 复核该行状态与附件；必要时浏览器截图确认渲染。
- ledger 与表格不一致时以 get_records 为准并回写 ledger。