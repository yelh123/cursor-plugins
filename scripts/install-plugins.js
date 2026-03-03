#!/usr/bin/env node
/**
 * 将 cursor-plugins 仓库中的插件安装到目标项目的 .cursor/ 目录。
 * 支持多插件：按 marketplace.json 遍历，每个插件的 rules/agents/skills/commands
 * 直接按原文件名写入，不加前缀。通过 .cursor/.cursor-plugins-installed.json 记录本脚本安装过的路径；
 * 再次安装时：已由本脚本安装过的同插件文件会覆盖更新，其他同名路径视为冲突并跳过。
 *
 * 用法（在目标项目根目录执行）：
 *   npx .cursor/plugins/cursor-plugins
 *   npx .cursor/plugins/cursor-plugins /path/to/项目根
 *   npx git+<本仓库 URL>
 *   node .cursor/plugins/cursor-plugins/scripts/install-plugins.js [目标项目根路径]
 *
 * 依赖：仅 Node 内置模块，无需 npm install。
 */

const fs = require('fs');
const path = require('path');

const PLUGIN_REPO_ROOT = path.resolve(__dirname, '..');
const MARKETPLACE_PATH = path.join(PLUGIN_REPO_ROOT, '.cursor-plugin', 'marketplace.json');

const COMPONENT_DIRS = ['rules', 'agents', 'skills', 'commands'];

function getTargetRoot() {
  const a2 = process.argv[2];
  const a3 = process.argv[3];
  const pathArg = a2 === '--' ? a3 : a2;
  if (pathArg) return path.resolve(process.cwd(), pathArg);
  return process.cwd();
}

const MANIFEST_FILENAME = '.cursor-plugins-installed.json';

function readMarketplace() {
  if (!fs.existsSync(MARKETPLACE_PATH)) {
    console.error('错误：未找到 .cursor-plugin/marketplace.json，请确认在插件仓库内运行或路径正确。');
    process.exit(1);
  }
  const raw = fs.readFileSync(MARKETPLACE_PATH, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error('错误：marketplace.json 解析失败', e.message);
    process.exit(1);
  }
}

function loadManifest(targetRoot) {
  const p = path.join(targetRoot, '.cursor', MANIFEST_FILENAME);
  if (!fs.existsSync(p)) return { written: {} };
  try {
    const raw = fs.readFileSync(p, 'utf8');
    const data = JSON.parse(raw);
    return data.written ? data : { written: {} };
  } catch (e) {
    return { written: {} };
  }
}

function saveManifest(targetRoot, manifest) {
  const cursorDir = path.join(targetRoot, '.cursor');
  ensureDir(cursorDir);
  const p = path.join(cursorDir, MANIFEST_FILENAME);
  fs.writeFileSync(p, JSON.stringify({ written: manifest.written }, null, 2), 'utf8');
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

function copyFile(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function copyFlatDir(sourceDir, targetDir, component, pluginName, targetRoot, manifest, conflicts) {
  if (!fs.existsSync(sourceDir) || !fs.statSync(sourceDir).isDirectory()) return 0;
  let count = 0;
  for (const name of fs.readdirSync(sourceDir)) {
    const src = path.join(sourceDir, name);
    if (!fs.statSync(src).isFile()) continue;
    const dest = path.join(targetDir, name);
    const relPath = path.relative(targetRoot, dest);
    if (fs.existsSync(dest)) {
      const prev = manifest.written[relPath];
      if (prev === pluginName) {
        copyFile(src, dest);
        count++;
      } else {
        conflicts.push({ pluginName, component, sourceRelative: `${component}/${name}`, destPath: dest });
      }
      continue;
    }
    copyFile(src, dest);
    manifest.written[relPath] = pluginName;
    count++;
  }
  return count;
}

function copySkillsDir(sourceDir, targetDir, pluginName, targetRoot, manifest, conflicts) {
  if (!fs.existsSync(sourceDir) || !fs.statSync(sourceDir).isDirectory()) return 0;
  let count = 0;
  for (const subdir of fs.readdirSync(sourceDir)) {
    const srcSub = path.join(sourceDir, subdir);
    if (!fs.statSync(srcSub).isDirectory()) continue;
    const destSub = path.join(targetDir, subdir);
    const relPath = path.relative(targetRoot, destSub);
    if (fs.existsSync(destSub)) {
      const prev = manifest.written[relPath];
      if (prev === pluginName) {
        copyDirRecursive(srcSub, destSub);
        count++;
      } else {
        conflicts.push({ pluginName, component: 'skills', sourceRelative: `skills/${subdir}/`, destPath: destSub });
      }
      continue;
    }
    ensureDir(destSub);
    copyDirRecursive(srcSub, destSub);
    manifest.written[relPath] = pluginName;
    count++;
  }
  return count;
}

function copyDirRecursive(srcDir, destDir) {
  ensureDir(destDir);
  for (const name of fs.readdirSync(srcDir)) {
    const src = path.join(srcDir, name);
    const dest = path.join(destDir, name);
    if (fs.statSync(src).isDirectory()) {
      copyDirRecursive(src, dest);
    } else {
      copyFile(src, dest);
    }
  }
}

function installPlugin(sourcePath, targetRoot, pluginName, manifest, conflicts) {
  const cursorDir = path.join(targetRoot, '.cursor');
  let total = 0;

  for (const comp of COMPONENT_DIRS) {
    const srcComp = path.join(sourcePath, comp);
    const destComp = path.join(cursorDir, comp);

    if (comp === 'skills') {
      const n = copySkillsDir(srcComp, destComp, pluginName, targetRoot, manifest, conflicts);
      if (n) total += n;
    } else {
      const n = copyFlatDir(srcComp, destComp, comp, pluginName, targetRoot, manifest, conflicts);
      if (n) total += n;
    }
  }

  return total;
}

function main() {
  const targetRoot = getTargetRoot();
  console.log('插件仓库根目录:', PLUGIN_REPO_ROOT);
  console.log('目标项目根目录:', targetRoot);

  const marketplace = readMarketplace();
  const plugins = marketplace.plugins;
  if (!Array.isArray(plugins) || plugins.length === 0) {
    console.log('marketplace.json 中无插件，跳过安装。');
    return;
  }

  const manifest = loadManifest(targetRoot);
  let totalFiles = 0;
  const conflicts = [];
  const openspecWarnPlugins = [];
  for (const entry of plugins) {
    const name = entry.name;
    const source = typeof entry.source === 'string' ? entry.source : (entry.source && entry.source.path);
    if (!name || !source) {
      console.warn('跳过无效插件项:', entry);
      continue;
    }
    const sourcePath = path.join(PLUGIN_REPO_ROOT, source);
    if (!fs.existsSync(sourcePath) || !fs.statSync(sourcePath).isDirectory()) {
      console.warn('跳过：插件目录不存在:', sourcePath);
      continue;
    }
    const n = installPlugin(sourcePath, targetRoot, name, manifest, conflicts);
    totalFiles += n;
    if (n) console.log('  已安装插件:', name, '(', n, '个组件 )');
    if (n && entry.requiresOpenspec) {
      const openspecDir = path.join(targetRoot, 'openspec');
      if (!fs.existsSync(openspecDir) || !fs.statSync(openspecDir).isDirectory()) {
        openspecWarnPlugins.push(name);
      }
    }
  }

  saveManifest(targetRoot, manifest);
  console.log('安装完成，共写入', totalFiles, '个组件。');

  if (conflicts.length > 0) {
    console.log('');
    console.log('以下目标已存在且非本脚本上次安装，已跳过，请按需手动处理：');
    for (const c of conflicts) {
      console.log('  - 插件', c.pluginName + ':', c.sourceRelative, '→', c.destPath);
    }
    console.log('  可从插件仓库对应路径拷贝到上述目标路径，或保留现有文件。');
  }

  if (openspecWarnPlugins.length > 0) {
    console.log('');
    console.log('提示：以下插件依赖 OpenSpec，但未检测到项目已初始化 OpenSpec（项目根无 openspec/ 目录）：');
    openspecWarnPlugins.forEach(function (p) { console.log('  -', p); });
    console.log('  使用前请先执行：npm install -g @fission-ai/openspec@latest');
    console.log('  然后在项目根目录执行：openspec init');
  }
}

main();
