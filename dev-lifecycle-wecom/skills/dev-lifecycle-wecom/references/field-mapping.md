# 字段映射与目标表配置

## 默认目标表（「项目需求记录」）

- URL: https://doc.weixin.qq.com/smartsheet/s3_AFQAQgbyAOwCN05moAJMZRZKndqqI?scode=AMIAtAd9AA4MRhqH1VAFQAQgbyAOw&tab=leX2L6&viewId=v239pb
- sheet_id: `leX2L6`

## 已验证可写字段（底层 API 名，2026-11-30 实测）

| 底层字段名 | 类型 | 值格式 | 视图显示名 |
| --- | --- | --- | --- |
| 需求说明 | TEXT | `[{"type":"text","text":...}]` | 需求说明 |
| 优先级 | SINGLE_SELECT | `[{"text":"P1"}]`（P0/P1/P2） | 优先级 |
| 状态 | SINGLE_SELECT | `[{"text":"规划中"}]`（规划中/开发中/已上线） | 状态 |
| 附件 | ATTACHMENT | `[{"file_id":...}]`（upload_doc_file 获取） | 需求PRD |

注意：**视图显示名≠底层名**。写表一律用底层名。首列「需求」为主字段且被视图重命名，API 以 `需求` 为 key 报 2022004；标题信息暂写入「需求说明」，待读授权后用 get_fields 拿主字段真实名再补。

## 候选底层字段（dop-api 解码所得，供扩展）

备注、提报人、负责人、需求描述、提报时间、所属模块、开始时间、所属项目、需求编号、预计结束时间。

## 刷新映射（已授权读时）

1. `smartsheet_get_fields`(sheet_id) 拿 field_title/field_type/选项 id。
2. 用返回的底层名覆盖本表；单选/多选可用选项 id 精确匹配。
3. 回写本文件缓存。

## 无读授权时的探测法

- add_records 报 `2022004 field not exists, key: X` → X 非底层名，换候选名重试；该报错不产生记录，可安全探测。
- 成功即确认底层名；把确认结果回写本文件。
- 附件列已确认为「附件」，无需再探。

## 读授权升级

「获取成员文档内容」授权后：get_records 按标题校准 record_id（纠正 ledger 漂移）、get_fields 刷新映射、补「测试中」状态选项。授权链接由 wecom-mcp 报错 help_message 提供（机器人创建者操作）。