# cursor-plugins

本仓库为 **Cursor 多插件集合**：根目录有 `.cursor-plugin/marketplace.json` 清单，每个插件位于独立子目录（内含各自的 `.cursor-plugin/plugin.json`）。主仓通过 **Git submodule** 引用本仓，克隆主仓即可获得全部插件。

---

## 主仓如何使用

### 1. 在主仓中添加本插件仓（若尚未添加）

在主仓根目录执行：

```bash
mkdir -p .cursor/plugins
git submodule add <本仓库 clone URL> .cursor/plugins/cursor-plugins
```

将 `<本仓库 clone URL>` 替换为本仓库的 Git 克隆地址（HTTPS 或 SSH）。若主仓使用的 submodule 目录名为 `citybox-cursor-plugins`，则把上面命令中的 `cursor-plugins` 改为该名称。

然后提交主仓的 `.gitmodules` 与 `.cursor/plugins/cursor-plugins` 并推送。

### 2. 首次克隆主仓时拉取插件

**方式一（推荐）**：克隆主仓时一并拉取 submodule：

```bash
git clone --recurse-submodules <主仓 URL>
```

**方式二**：已经克隆过主仓、当时未带 submodule 时，在主仓根目录执行：

```bash
git submodule update --init --recursive
```

执行后，主仓的 `.cursor/plugins/cursor-plugins/` 下会有完整内容（含 `marketplace.json` 与各插件目录）。Cursor 会从主仓的 `.cursor/plugins/<本仓目录名>/` 加载多插件仓库。若当前 Cursor 版本不识别该路径，可查阅 Cursor 插件加载路径文档或在本仓/主仓文档中说明 fallback 方式。

---

## 主仓如何更新插件

本仓有更新（例如新增或修改插件）后，主仓需要拉取最新插件内容：

1. 在主仓根目录执行：

   ```bash
   git submodule update --remote .cursor/plugins/cursor-plugins
   ```

   若 submodule 目录名为 `citybox-cursor-plugins`，则把路径改为 `.cursor/plugins/citybox-cursor-plugins`。

2. 提交主仓的 submodule 引用变更并推送：

   ```bash
   git add .cursor/plugins/cursor-plugins
   git commit -m "chore: 更新 cursor-plugins 子模块"
   git push
   ```

其他成员拉取主仓后即可获得最新插件（无需改主仓的 submodule 路径）。

---

## 自动安装插件到项目 .cursor/（推荐）

若 Cursor 未自动识别 `.cursor/plugins/` 下的多插件仓库，可将插件内容安装到目标项目的 `.cursor/rules/`、`.cursor/agents/` 等目录，由 Cursor 按项目级规则加载。

本仓提供 **Node 脚本**，跨平台（Mac / Linux / Windows），仅用 Node 内置模块，无需 `npm install`。脚本会按 `marketplace.json` 安装**所有已列出的插件**：

- **写入方式**：每个插件的 rules、agents、skills、commands 按**原文件名**写入目标 `.cursor/`，不加前缀。
- **安装清单**：脚本会在目标项目的 `.cursor/.cursor-plugins-installed.json` 中记录本次安装写入了哪些路径及对应插件；**再次安装时**，若目标路径已存在且清单显示为同一插件上次所装，则会**覆盖更新**（便于拉取插件仓更新后重新执行安装以更新文件）。
- **同名冲突**：若目标路径已存在且**非**本脚本上次安装（例如用户自建文件或另一插件先写入），则该条**跳过**，安装结束后列出冲突项，由你按需从插件仓库手动拷贝或保留现有文件。
- 支持通过 **npx** 直接运行。

### 用法

**方式一：npx（推荐）**

在主仓根目录（已添加本仓为 submodule 并拉取后）执行，将插件安装到当前项目：

```bash
npx .cursor/plugins/cursor-plugins
```

指定目标项目路径：

```bash
npx .cursor/plugins/cursor-plugins /path/to/你的项目根
```

或使用 `--` 传参：

```bash
npx .cursor/plugins/cursor-plugins -- /path/to/你的项目根
```

未 clone 主仓、直接从 Git 安装到当前目录（将 `<仓库 URL>` 替换为实际地址）：

```bash
npx git+https://codeup.aliyun.com/xxx/cursor-plugins.git
```

**方式二：node**

```bash
node .cursor/plugins/cursor-plugins/scripts/install-plugins.js
node .cursor/plugins/cursor-plugins/scripts/install-plugins.js /path/to/你的项目根
```

安装后，目标项目的 `.cursor/rules/`、`.cursor/agents/` 等会包含各插件内容（按插件内原文件名，如 `docs-openspec-manual.mdc`、`opsx-propose.md`）。**每次拉取本仓更新（如 `git submodule update --remote ...`）后，再执行一次安装命令即可覆盖更新已安装文件。**若出现「以下目标已存在且非本脚本上次安装，已跳过」的提示，表示该路径为自建或其它来源，可按提示从本仓拷贝或保留现有文件。

---

## 在本仓中新增插件

1. 在仓库根目录下新建插件子目录，例如 `my-new-plugin/`，内含：
   - `.cursor-plugin/plugin.json`（必选）
   - 其他如 `rules/`、`agents/`、`README.md` 等按需添加（可参考 `cursor-docs-openspec-plugin`）。
2. 在根目录 `.cursor-plugin/marketplace.json` 的 `plugins` 数组中新增一项，例如：

   ```json
   {
     "name": "my-new-plugin",
     "source": "my-new-plugin",
     "description": "插件描述"
   }
   ```

3. 提交并推送本仓。
4. 主仓侧按上文「主仓如何更新插件」执行 `git submodule update --remote ...` 并提交引用即可。

---

## 当前插件列表

| 插件目录 | 说明 |
|----------|------|
| `cursor-docs-openspec-plugin` | OpenSpec 规格与用户手册工作流（spec-writer、manual-updater 等） |

更多字段以 [Cursor 构建插件文档](https://cursor.com/docs/plugins/building) 中 “Multi-plugin repositories” 的 marketplace 说明为准。
