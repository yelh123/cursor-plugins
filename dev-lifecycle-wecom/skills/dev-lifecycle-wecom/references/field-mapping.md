# 字段映射与目标表配置

## 默认目标表（「项目需求记录」）

- URL: https://doc.weixin.qq.com/smartsheet/s3_AFQAQgbyAOwCN05moAJMZRZKndqqI?scode=AMIAtAd9AA4MRhqH1VAFQAQgbyAOw&tab=leX2L6&viewId=v239pb
- sheet_id: `leX2L6`

## 已核实字段结构（get_fields 实测，2026-12-01，读授权已开通）

表已重建，以下为当前权威结构（旧缓存的「需求/产品经理/开发/需求PRD」等列已不存在）：

| 底层字段名 | field_id | 类型 | 值格式 / 选项 |
| --- | --- | --- | --- |
| 需求编号 | f0gaGi | TEXT | `[{"type":"text","text":"REQ-001"}]` — **upsert 主键** |
| 需求描述 | f2HM8T | TEXT | `[{"type":"text","text":...}]` — 需求标题/一句话描述 |
| 状态 | fNVvrZ | SINGLE_SELECT | `[{"text":"规划中"}]`，选项：规划中(o033Kf)/待开发(oDwASJ)/开发中(oePrSB)/测试中(osC9zd)/已完成(oxmIPC)/已取消(oHTFyQ) |
| 负责人 | fPObkX | USER(多选) | `[{"user_id":...,"id_type":1}]`，会触发通知(is_notified) |
| 开始时间 | fTjAtx | DATE_TIME | 毫秒时间戳字符串，如 `"1795449600000"` |
| 预计结束时间 | fcb9Rj | DATE_TIME | 毫秒时间戳字符串 |
| 需求说明 | fcpxCp | TEXT | `[{"type":"text","text":...}]` — 详细说明 |
| 优先级 | fhKwqE | SINGLE_SELECT | `[{"text":"P1"}]`，选项：P0(oWbUGy)/P1(oTVgpN)/P2(oNTSmn)/P3(oQzr9s) |
| 提报人 | fmgIFg | TEXT | `[{"type":"text","text":...}]` |
| 提报时间 | fvMhS1 | DATE_TIME | 毫秒时间戳字符串 |
| 备注 | fya8Qz | TEXT | `[{"type":"text","text":...}]` |
| 附件 | ffH4dA | ATTACHMENT | `[{"file_id":...}]`（upload_doc_file 获取） |

另有关联列「所属模块」「所属项目」（get_records 可见、get_fields 未列出，值为关联 record_id 数组如 `["rWNZyN"]`）。写入需先在关联表定位目标行；非必填，可留空。

## upsert 约定

- **主键 = 需求编号**（REQ-xxx）。get_records 后按「需求编号」文本精确匹配定位 record_id。
- 新需求编号：读现有记录取最大 REQ 序号 +1（如已有 REQ-001 → 新建 REQ-002）。
- ledger（scripts/ledger.py）以需求编号为 key 缓存 record_id，作加速与无读授权降级；与 get_records 冲突时以 get_records 为准并回写 ledger。
- 阶段→状态：需求出现=规划中；派发开发=开发中（或待开发）；测试/审查=测试中；合并上线=**已完成**（表无「已上线」选项）；取消=已取消。

## 刷新映射

1. `smartsheet_get_fields`(sheet_id) 拿 field_title/field_type/选项 id。
2. 用返回的底层名覆盖本表；单选可用选项 id 精确匹配。
3. 回写本文件缓存，并更新「实测日期」。

## 无读授权时的降级探测法

- 读接口报权限错误（help_message 含授权链接）→ 切 ledger 降级模式并向用户披露。
- add_records 报 `2022004 field not exists, key: X` → X 非底层名，换候选名重试；该报错不产生记录，可安全探测。
- 成功即确认底层名；把确认结果回写本文件。

## 读授权说明

「获取成员文档内容」授权已于 2026-12-01 开通并实测 get_fields/get_records 通过。若日后过期，授权链接由 wecom-mcp 报错 help_message 提供（机器人创建者操作）。