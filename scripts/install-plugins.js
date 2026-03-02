#!/usr/bin/env node
/**
 * 将 cursor-plugins 仓库中的插件安装到目标项目的 .cursor/ 目录。
 * 支持多插件：按 marketplace.json 遍历，每个插件的 rules/agents/skills/commands
 * 会以「插件名__」为前缀写入，避免多插件重名覆盖。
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

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

function copyFile(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function copyFlatDir(pluginName, sourceDir, targetDir) {
  if (!fs.existsSync(sourceDir) || !fs.statSync(sourceDir).isDirectory()) return 0;
  let count = 0;
  for (const name of fs.readdirSync(sourceDir)) {
    const src = path.join(sourceDir, name);
    if (fs.statSync(src).isFile()) {
      const base = path.basename(name);
      const prefixed = `${pluginName}__${base}`;
      copyFile(src, path.join(targetDir, prefixed));
      count++;
    }
  }
  return count;
}

function copySkillsDir(pluginName, sourceDir, targetDir) {
  if (!fs.existsSync(sourceDir) || !fs.statSync(sourceDir).isDirectory()) return 0;
  let count = 0;
  for (const subdir of fs.readdirSync(sourceDir)) {
    const srcSub = path.join(sourceDir, subdir);
    if (!fs.statSync(srcSub).isDirectory()) continue;
    const destSub = path.join(targetDir, `${pluginName}__${subdir}`);
    ensureDir(destSub);
    copyDirRecursive(srcSub, destSub);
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

function installPlugin(pluginName, sourcePath, targetRoot) {
  const cursorDir = path.join(targetRoot, '.cursor');
  let total = 0;

  for (const comp of COMPONENT_DIRS) {
    const srcComp = path.join(sourcePath, comp);
    const destComp = path.join(cursorDir, comp);

    if (comp === 'skills') {
      const n = copySkillsDir(pluginName, srcComp, destComp);
      if (n) total += n;
    } else {
      const n = copyFlatDir(pluginName, srcComp, destComp);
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

  let totalFiles = 0;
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
    const n = installPlugin(name, sourcePath, targetRoot);
    totalFiles += n;
    if (n) console.log('  已安装插件:', name, '(', n, '个组件 )');
  }

  console.log('安装完成，共写入', totalFiles, '个组件。');
}

main();
