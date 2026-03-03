# docs-openspec-manual

Cursor 插件：与 [OpenSpec](https://openspec.dev) 配合，维护行为规格（spec-writer）与用户操作手册（manual-updater）；归档后默认更新用户手册。

本插件**不包含** OpenSpec CLI，提供规则、agents、commands 与 skills。项目需自行安装并初始化 OpenSpec（`openspec init`）。

## 前置条件

- 项目已使用 OpenSpec（仓库根存在 `openspec/`）。
- 若为 monorepo，应用位于 `apps/<app>/`，用户手册路径为 `apps/<app>/docs/manual/用户操作手册.md`。

## 包含内容

- **规则**：规格以 openspec/specs/ 为准；归档后默认更新对应应用的 docs/manual/ 用户操作手册，可委托 manual-updater。
- **Agents**：spec-writer（产出 OpenSpec 格式 spec + design）、manual-updater（根据归档变更更新用户操作手册）。
- **Commands**：`/opsx-propose`（新建 change 并生成 proposal/design/tasks）、`/opsx-apply`（按 change 实施）、`/opsx-archive`（归档已完成 change）、`/opsx-explore`（探索或列出 changes）。
- **Skills**：openspec-propose、openspec-apply-change、openspec-explore、openspec-archive-change，供 agent 在对话中按需调用。

## 团队内安装方式

### 方式 A：拷贝插件目录到项目根

将 `cursor-docs-openspec-plugin` 整目录拷贝到目标项目根目录。若 Cursor 支持从项目内加载带 `.cursor-plugin/plugin.json` 的目录，则无需提交到 Cursor 团队即可在该项目中使用。拷贝后重启 Cursor 验证规则与 agents 是否可见。

### 方式 B：从 Git 安装

将本插件目录推到私有或公开 Git 仓库，在 Cursor 中通过「从 Git 安装」或插件市场（若已上架）安装。安装后规则与 agents 会按 Cursor 约定加载。

### 方式 C：手动拷贝规则、agents、commands 与 skills

把插件内的以下内容拷贝到目标项目的 `.cursor/` 下，实现等价效果：

- `rules/docs-openspec-manual.mdc` → 目标项目 `.cursor/rules/`
- `agents/spec-writer.md`、`agents/manual-updater.md` → 目标项目 `.cursor/agents/`
- `commands/*.md` → 目标项目 `.cursor/commands/`（如 opsx-propose、opsx-apply、opsx-archive、opsx-explore）
- `skills/*/` → 目标项目 `.cursor/skills/`（如 openspec-propose、openspec-apply-change、openspec-explore、openspec-archive-change）

## 使用说明

- **OpsX 工作流**：使用 `/opsx-propose` 新建 change 并生成 proposal/design/tasks，`/opsx-apply` 按任务实施，`/opsx-archive` 归档已完成 change，`/opsx-explore` 探索或列出 changes；对应 skills 可由 agent 在对话中调用。
- **新功能**：在 openspec/changes/ 下创建 change，实现后执行 `openspec archive <change-id>`；归档后 agent 会默认根据该变更更新对应应用的 `docs/manual/用户操作手册.md`（若存在），可委托 manual-updater 执行。用户说「这次不用更新手册」可跳过。
- **整理规格**：使用 spec-writer 生成或更新 OpenSpec 格式的 spec.md / design.md。
