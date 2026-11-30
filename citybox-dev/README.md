# CityBox Dev Skills

CityBox 开发工作流套件，7 个 skill 覆盖从摸仓库到合并治理的完整链路。复刻自 [oil-dev-skills](https://github.com/oil-oil/oil-dev-skills)（MIT），按团队命名改为 citybox。

| Skill | 用途 |
|---|---|
| citybox-explore | 严格只读的代码库结构盘点与并行探索 |
| citybox-research | 技术选型 / 竞品评估的深度调研，核验一手源 |
| citybox-plan | 分级开发方案、内审挑刺、派发契约与合并清单 |
| citybox-delegate | 把边界清楚的任务委托给外部 CLI Agent（cc/codex/cursor/grok 等） |
| citybox-code-review | 按风险分级审查已完成的代码改动 |
| citybox-bug-fix | 先复现再找根因的缺陷修复 |
| citybox-govern | 文档 / 测试分层 / Worktree 治理与规则脚本化 |

## 安装

- 团队成员：Cursor Settings → Plugins → citybox 市场 → 安装 `citybox-dev`；或聊天框 `/add-plugin citybox-dev`
- 本机开发验证：把本目录复制到 `~/.cursor/plugins/local/citybox-dev/`，Cursor 直接识别

## 说明

- 脚本只读取 Git、文件结构或本机偏好，无需 API Key，不限编程语言。
- citybox-delegate 首次使用会检测本机已安装的 CLI Agent 并询问启用哪些；偏好保存在 `~/.citybox-dev`，不写进项目。
- 配套桥接插件 `dev-lifecycle-wecom` 可在各阶段停止点把进度落到企微智能表格。