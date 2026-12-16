<div align="center">
  <img src="assets/logo.svg" width="76" height="76" alt="华夏雅境 · 十朝风华 Logo" />
  <h1>华夏雅境 · 十朝风华 (<code>agy-song-studio</code>)</h1>
  <p><strong>纯粹轻量的中国历代美学全站美化插件 — 原生双端支持 Google Antigravity 2.40+ & DeepSeek Harness</strong></p>
  <p>
    <img src="https://img.shields.io/badge/Antigravity-2.40%2B-6366f1?style=flat-square" alt="Antigravity 2.40+" />
    <img src="https://img.shields.io/badge/DeepSeek%20Harness-Native-2563eb?style=flat-square" alt="DeepSeek Harness Native" />
    <img src="https://img.shields.io/badge/Version-1.8.0-10b981?style=flat-square" alt="Version 1.8.0" />
    <img src="https://img.shields.io/badge/Platform-Win%20%7C%20macOS%20%7C%20Linux-0ea5e9?style=flat-square" alt="Win | macOS | Linux" />
    <img src="https://img.shields.io/badge/Dependencies-Zero-38bdf8?style=flat-square" alt="Zero Dependencies" />
    <img src="https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square" alt="MIT License" />
  </p>
</div>

<p align="center">
  <img src="assets/preview.jpg" alt="华夏雅境 · 十朝风华 精选画卷预览" width="100%" />
</p>

> 不修改 `app.asar`、零第三方依赖、纯本地高清画卷与字体、不做用量/遥测扫描，开启即生效、关闭零残留，可与 `AGY Beautify` / `AGY PowerTools` / `DSH Market` 等其他插件和平共存。

---

## ✨ 核心特性

- **十朝全满 · 60 套日夜主题 × 60 幅独立高清画卷**：涵盖 **商周 / 战国 / 大秦 / 大汉 / 魏晋 / 盛唐 / 雅宋 / 大元 / 大明 / 大清** 十朝，每朝 6 套（3 浅 3 暗），零重复、居中满幅高清（`1344×756`）搭配缩略图画廊（`180×101`）。题材覆盖玉泉白鹤、黄金银杏、紫藤花瀑、宣纸朱鲤、十里桃花、翡翠虹瀑、金乌极光、蓝眼星海、天空之镜、寒夜冰湖、青花荷塘、千里江山、雪溪梅影等丰富意境。
- **双端原生适配（Antigravity & DeepSeek Harness）**：
  - **Antigravity**：作为标准 Sidecar 插件直接放入 `~/.gemini/config/plugins/agy-song-studio` 即用；
  - **DeepSeek Harness**：作为官方原生 Cordis 插件（`dsh.bundle` + `dsh.client` + `--dsw-*` 设计令牌映射）直接挂载进桌面端，无需开启调试端口、不修改 `app.asar`。
- **电影级真 3D WebGL2 开机运镜**：每次打开呈现约 5.8 秒的由近及远真 3D 透视穿峰运镜（曲面山峦、真实镜像水波、丝绸云门与流光微尘，无文字遮挡，支持点击或按任意键静默跳过，自动适配减弱动态效果及 2D 回退）。
- **鲜活书房美学细节**：
  - 柔缓画卷呼吸微动与阻尼鼠标视差、宣纸卷轴装裱边线与四角雅纹；
  - 轻质宣纸磨砂输入栏与聚焦金墨流光边线、可一键开关的右侧竖排题跋与 **十二时辰** 实时挂钟；
  - 水墨晕染切换转场、点击水墨涟漪、以及一键 **🎲 雅韵漫游** 随机切画。
- **历代十景输入框动效 & 动态朱文方印**：内置花鸟 / 流萤 / 寻梅 / 烟雨 / 千灯 / 金尘 / 丹羽 / 飞天 / 青花 / 瑞雪 30FPS 轻量化动效；输入框底栏朱文方印随所选朝代自动切换为 `商 / 周 / 楚 / 秦 / 汉 / 晋 / 唐 / 宋 / 元 / 明 / 清`。
- **支持自定义壁纸**：除内置 60 幅画卷外，还支持在画廊内直接上传本地图片作为专属书房画卷。

---

## 📦 在 Antigravity 上安装

> **⚠️ 安装避坑提示**
> - **不要**把插件文件夹直接拖进聊天框让 AI 安装（AI 按安全规则不会修改本地插件配置）。
> - 确保最终目录层级为 **`插件目录/agy-song-studio/plugin.json`**，不要多套一层 `agy-song-studio-main/`。

### 方式一：终端一键克隆（推荐）

**Windows（PowerShell）：**
```powershell
git clone --depth 1 https://github.com/linyuhhh/agy-song-studio.git "$env:USERPROFILE\.gemini\config\plugins\agy-song-studio"
```

**macOS / Linux：**
```bash
git clone --depth 1 https://github.com/linyuhhh/agy-song-studio.git ~/.gemini/config/plugins/agy-song-studio
```

### 方式二：免装 Git，下载 Release 压缩包解压

1. 前往 **[Releases 页面](https://github.com/linyuhhh/agy-song-studio/releases/latest)** 下载 **`agy-song-studio-v1.8.0.zip`**；
2. 解压到 Antigravity 插件目录（压缩包内已自带 `agy-song-studio/` 根目录）：
   - Windows：`%USERPROFILE%\.gemini\config\plugins\`
   - macOS / Linux：`~/.gemini/config/plugins/`
3. **完全退出并重启 Antigravity**，在左侧 **自定义 / 插件（Plugins）** 中确认 **华夏雅境 · 十朝风华** 已开启。

---

## 🐳 在 DeepSeek Harness 桌面端上安装

DeepSeek Harness 通过原生 Cordis 插件机制直接加载本仓库（免调试端口、零改 `app.asar`）：

### 方式一：克隆后一行脚本自动安装（推荐）

**Windows（PowerShell）：**
```powershell
git clone --depth 1 https://github.com/linyuhhh/agy-song-studio.git "$env:USERPROFILE\.dsh\plugins\agy-song-studio"
node "$env:USERPROFILE\.dsh\plugins\agy-song-studio\dsh\install.mjs"
```

**macOS / Linux：**
```bash
git clone --depth 1 https://github.com/linyuhhh/agy-song-studio.git ~/.dsh/plugins/agy-song-studio
node ~/.dsh/plugins/agy-song-studio/dsh/install.mjs
```

> 若你是从 **[Releases](https://github.com/linyuhhh/agy-song-studio/releases/latest)** 下载的 ZIP 压缩包，解压后在解压目录里直接运行 `node dsh/install.mjs` 即可自动注册到 `~/.dsh/profiles/desktop`！
> 安装完成后**完全退出并重新打开 DeepSeek Harness 桌面端**即生效。如需卸载，运行 `node dsh/install.mjs --uninstall` 后重启即可零残留还原。

---

## 🎨 使用指南

1. **打开主题控制浮窗**：点击主聊天输入框底栏的 **朱文方印按钮**（如 `[宋] 天青汝窑`），即可展开十朝主题控制台。
2. **随心定制**：
   - 按朝代浏览并一键切换 60 套日夜主题与 60 幅独立高清画卷；
   - 点击 **🎲 雅韵漫游** 随机邂逅一套历代画卷与配色；
   - 自由调节 **画卷明晰度**、**侧栏通透度**、**书卷排版字体**、**历代十景动效**、**竖排题跋** 与 **开机 3D 运镜**，Antigravity 与 DeepSeek Harness 各自独立保存本地偏好。

---

## 🛠️ 常见问题排查

- **Antigravity 重启后没有看到背景或右下角朱文方印？**
  1. 确认在左侧 **插件（Plugins）** 页面中 **华夏雅境 · 十朝风华** 开关已打开；
  2. 确认目录结构为 `plugins/agy-song-studio/plugin.json`（没有多嵌套一层文件夹）；
  3. 若日志提示 `DevToolsActivePort not found`，请给 Antigravity 启动快捷方式加上 `--remote-debugging-port=0` 参数后重启（或配合 `AGY Beautify` 一键修复）。
- **DeepSeek Harness 重启后未生效？**
  请先确认安装前 DeepSeek Harness 桌面端已完全退出（托盘也退出），再运行 `node dsh/install.mjs` 并重新启动桌面端。

---

## 🧪 本地自检（开发者）

基于原生 Node.js ESM，零外部依赖：

```bash
node --test sidecars/song_studio/song_studio.test.mjs
```

## 📄 开源协议

本项目基于 [MIT License](LICENSE) 开源，欢迎自用、分享与 Star。
