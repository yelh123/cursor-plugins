# 字段映射与目标表配置

## 默认目标文档（「项目需求记录」智能表格）

- URL: https://doc.weixin.qq.com/smartsheet/s3_AFQAQgbyAOwCN05moAJMZRZKndqqI?scode=AMIAtAd9AA4MRhqH1VAFQAQgbyAOw&tab=leX2L6&viewId=v239pb
- 三张子表（smartsheet_get_sheet 实测，2026-12-01）：

| 子表 | sheet_id | 编号规则 | 记录数(实测日) |
| --- | --- | --- | --- |
| 项目表 | `WTjfi1` | PRJ-xxx **自动编号，不可写** | 18 |
| 模块表 | `MYRXT4` | MOD-xxx **自动编号，不可写** | 7 |
| 需求表 | `leX2L6` | REQ-xxx **普通文本，可写，skill 负责递增** | 1 |

## 层级模型：项目 → 模块 → 需求（双向关联）

```
项目表.所含模块 ↔ 模块表.所属项目
模块表.所含需求 ↔ 需求表.所属模块
```

- 关联列值为**对方表 record_id 的字符串数组**，如 `"所属模块": ["rWNZyN"]`。
- 双向关联**写一侧即可**，反向自动出现（在需求行写「所属模块」，模块行「所含需求」自动包含该需求）。
- 需求表另有「所属项目」列（实测为 null，可能经模块推导或手工填），建需求时以「所属模块」为准，不猜写所属项目。

## 需求表 leX2L6（14 列，get_fields 实测 2026-12-01）

| 底层字段名 | field_id | 类型 | 值格式 / 选项 |
| --- | --- | --- | --- |
| 需求编号 | f0gaGi | TEXT | `[{"type":"text","text":"REQ-002"}]` — **upsert 主键，手工递增** |
| 需求描述 | f2HM8T | TEXT | `[{"type":"text","text":...}]` — 需求标题 |
| 状态 | fNVvrZ | SINGLE_SELECT | `[{"text":"规划中"}]`，选项：规划中(o033Kf)/待开发(oDwASJ)/开发中(oePrSB)/测试中(osC9zd)/已完成(oxmIPC)/已取消(oHTFyQ) |
| 负责人 | fPObkX | USER(多选) | `[{"user_id":...,"id_type":1}]`，**会触发通知，慎填** |
| 开始时间 | fTjAtx | DATE_TIME | 毫秒时间戳字符串 |
| 预计结束时间 | fcb9Rj | DATE_TIME | 毫秒时间戳字符串 |
| 需求说明 | fcpxCp | TEXT | `[{"type":"text","text":...}]` — 详细说明 |
| 优先级 | fhKwqE | SINGLE_SELECT | `[{"text":"P1"}]`，选项：P0(oWbUGy)/P1(oTVgpN)/P2(oNTSmn)/P3(oQzr9s) |
| 提报人 | fmgIFg | TEXT | `[{"type":"text","text":...}]` |
| 提报时间 | fvMhS1 | DATE_TIME | 毫秒时间戳字符串 |
| 备注 | fya8Qz | TEXT | `[{"type":"text","text":...}]` |
| 附件 | ffH4dA | ATTACHMENT | `[{"file_id":...}]`（upload_doc_file 获取） |
| 所属模块 | (get_fields 不返回) | 关联→模块表 | `["<模块record_id>"]` |
| 所属项目 | (get_fields 不返回) | 关联/引用 | 实测 null，勿猜写 |

## 模块表 MYRXT4（8 列）

| 底层字段名 | field_id | 类型 | 说明 |
| --- | --- | --- | --- |
| 模块名 | fHHo7w | TEXT | 定位模块的主匹配键（配合所属项目） |
| 模块功能说明 | fRFTxx | TEXT | |
| 负责人 | fRlS43 | USER(多选) | 会触发通知 |
| 单选 | faAjG1 | SINGLE_SELECT | 状态列名字就叫「单选」：规划中(osWw0D)/开发中(o39sUn)/已完成(oPDmKI) |
| 自动编号 | (不返回) | AUTO_NUMBER | MOD-xxx，`{seq,text}`，只读 |
| 模块全称 | (不返回) | 公式/引用 | 实测 null，只读 |
| 所属项目 | (不返回) | 关联→项目表 | `["<项目record_id>"]` |
| 所含需求 | (不返回) | 关联→需求表 | 反向自动维护，勿直接写 |

## 项目表 WTjfi1（8 列）

| 底层字段名 | field_id | 类型 | 说明 |
| --- | --- | --- | --- |
| 项目名 | fId4j2 | TEXT | 定位项目的主匹配键 |
| 项目说明 | fIks5t | TEXT | |
| app类型 | fUEz4e | **SELECT(多选)** | 后台(oqMYhY)/" H5"(oTFmeU，注意前导空格)/小程序(oVWgcq) |
| 人员 | fdHvY0 | USER(多选) | 不触发通知 |
| 项目状态 | fel9QA | SINGLE_SELECT | 立项中(ol0PAW)/开发中(orLDaS)/已上线(oJLitr)/已暂停(oEXrjO)/已下线(oqrssb) |
| 立项时间 | flHAYd | DATE_TIME | |
| 项目编号 | (不返回) | AUTO_NUMBER | PRJ-xxx，只读 |
| 所含模块 | (不返回) | 关联→模块表 | 反向自动维护 |

## 建需求的完整姿势（自动挂模块层级）

1. get_records(需求表) 取最大 REQ 序号 +1 分配新编号。
2. 定位模块：get_records(模块表) 按「模块名」匹配（多项目同名时再按「所属项目」→ 项目表「项目名」消歧）拿模块 record_id。用户未指定模块时询问，不猜。
3. add_records(需求表) 写入：需求编号 + 需求描述 + 状态 + 优先级 + 提报时间 + 附件（**不含所属模块**，见下条）。
4. **关联列必须用 wecom-cli 写**（2026-12-01 实测）：MCP 的 add/update_records 参数模型不支持关联值，裸字符串/`[{"id":...}]`/`[{"type":"text",...}]` 均返回 ok 但**静默丢弃**（回读为空）。正确姿势：
   ```bash
   wecom-cli smartsheet records update --json '{"docid": "<docid>", "sheet_title": "需求表", "records": [{"record_id": "<需求record_id>", "values": {"所属模块": [{"record_id": "<模块record_id>"}]}}]}'
   ```
   关联值格式 `[{"record_id": "..."}]`（CellReferenceValue）。CLI 由千问办公企微连接器托管，需已扫码授权。
5. 复核：get_records(需求表) 确认所属模块非空 + get_records(模块表) 确认「所含需求」已自动包含新需求（双向关联写一侧生效）。**写关联后必须回读，ok 回显不可信。**
6. 模块不存在时：先与用户确认，再 add_records(模块表)（模块名+模块功能说明；所属项目同样走 CLI 关联写入；编号自动生成），然后回到步骤 3。

## upsert 约定

- **主键 = 需求编号**（REQ-xxx），get_records 精确匹配定位 record_id；无编号旧行按「需求描述」标题匹配。
- ledger（scripts/ledger.py）以需求编号为 key 缓存 record_id，作加速与无读授权降级；冲突时以 get_records 为准并回写 ledger。
- 阶段→状态：需求出现=规划中；派发开发=开发中（未开工可用 待开发）；测试/审查=测试中；合并上线=**已完成**（表无「已上线」选项）；取消=已取消。

## API 行为要点

- **get_fields 不返回自动编号 / 关联 / 公式列**（需求表 total=14 只列 12）；完整结构以 get_records 的 values 键为准。
- **MCP 写不了关联列**：参数模型无关联值类型，错误格式返回 ok 但静默丢弃；关联写入一律走 wecom-cli（见「建需求的完整姿势」第 4 条）。
- 自动编号列（PRJ/MOD）只读，写入会报错；REQ 编号是普通文本需自己维护。
- 视图显示名可能≠底层名，写表一律用本文件的底层名。

## 刷新映射

1. smartsheet_get_sheet 拿子表清单 → 逐表 get_fields + get_records（values 补全关联/自动编号列）。
2. 用返回的底层名覆盖本表；单选可用选项 id 精确匹配。
3. 回写本文件缓存并更新实测日期。

## 无读授权时的降级探测法

- 读接口报权限错误（help_message 含授权链接）→ 切 ledger 降级模式并向用户披露；降级时无法定位模块 record_id，所属模块留空并披露。
- add_records 报 `2022004 field not exists, key: X` → X 非底层名，换候选名重试；该报错不产生记录，可安全探测。

## 读授权说明

「获取成员文档内容」授权已于 2026-12-01 开通并实测 get_sheet/get_fields/get_records 通过。过期时授权链接由 wecom-mcp 报错 help_message 提供（机器人创建者操作）。