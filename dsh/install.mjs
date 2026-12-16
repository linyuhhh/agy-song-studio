#!/usr/bin/env node
/**
 * Cross-platform installer/uninstaller for DeepSeek Harness (Desktop / Web profiles).
 * Usage:
 *   node dsh/install.mjs                  # install into ~/.dsh/profiles/desktop
 *   node dsh/install.mjs --profile web    # install into another DSH profile
 *   node dsh/install.mjs --uninstall      # cleanly remove from profile
 */
import { cpSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG_NAME = 'agy-song-studio';
const args = process.argv.slice(2);
const uninstall = args.includes('--uninstall') || args.includes('-u');
const copyMode = args.includes('--copy');
const profileIdx = args.indexOf('--profile');
const profile = (profileIdx !== -1 && args[profileIdx + 1]) ? args[profileIdx + 1] : 'desktop';

const pluginRoot = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const dshHome = process.env.DSH_HOME || join(homedir(), '.dsh');
const profileDir = join(dshHome, 'profiles', profile);
const manifestPath = join(profileDir, 'package.json');
const nmDir = join(profileDir, 'node_modules');
const targetDir = join(nmDir, PKG_NAME);

if (!existsSync(manifestPath)) {
  console.error(`[${PKG_NAME}] 未找到 DeepSeek Harness profile 清单: ${manifestPath}`);
  console.error('请先至少启动过一次 DeepSeek Harness 桌面端，或用 --profile <名称> 指定目标配置目录。');
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(manifestPath, 'utf8'));
pkg.dependencies = pkg.dependencies && typeof pkg.dependencies === 'object' ? pkg.dependencies : {};
pkg.dsh = pkg.dsh && typeof pkg.dsh === 'object' ? pkg.dsh : {};
pkg.dsh.profile = pkg.dsh.profile && typeof pkg.dsh.profile === 'object' ? pkg.dsh.profile : {};
const bundles = Array.isArray(pkg.dsh.profile.bundles) ? pkg.dsh.profile.bundles.filter(x => typeof x === 'string') : [];

if (uninstall) {
  delete pkg.dependencies[PKG_NAME];
  pkg.dsh.profile.bundles = bundles.filter(b => b !== PKG_NAME);
  writeFileSync(manifestPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  if (existsSync(targetDir)) {
    rmSync(targetDir, { recursive: true, force: true });
  }
  console.log(`[${PKG_NAME}] 已从 DeepSeek Harness (${profile}) 卸载完成，重启客户端即可恢复默认界面。`);
  process.exit(0);
}

mkdirSync(nmDir, { recursive: true });
if (existsSync(targetDir)) {
  rmSync(targetDir, { recursive: true, force: true });
}

let linked = false;
if (!copyMode) {
  try {
    symlinkSync(pluginRoot, targetDir, process.platform === 'win32' ? 'junction' : 'dir');
    linked = true;
  } catch {}
}
if (!linked) {
  cpSync(pluginRoot, targetDir, {
    recursive: true,
    filter: src => !/[\\/]\.git([\\/]|$)/.test(src),
  });
}

pkg.dependencies[PKG_NAME] = `file:${pluginRoot.replace(/\\/g, '/')}`;
if (!bundles.includes(PKG_NAME)) bundles.push(PKG_NAME);
pkg.dsh.profile.bundles = bundles;
writeFileSync(manifestPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

console.log(`[${PKG_NAME}] 安装成功！`);
console.log(`  Profile : ${profileDir}`);
console.log(`  Mode    : ${linked ? 'directory link' : 'copied'}`);
console.log('请完全退出并重新打开 DeepSeek Harness 桌面端，点击输入框底栏朱文方印即可切换十朝 60 套画卷。');
