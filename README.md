<div align="center">
  <img src="assets/logo.svg" width="76" height="76" alt="华夏雅境 · 十朝风华 Logo" />
  <h1>华夏雅境 · 十朝风华 (<code>agy-song-studio</code>)</h1>
  <p><strong>专为 Google Antigravity 2.40+ 打造的纯粹轻量中国历代美学全站美化插件</strong></p>
  <p>
    <img src="https://img.shields.io/badge/Antigravity-2.40%2B-6366f1?style=flat-square" alt="Antigravity 2.40+" />
    <img src="https://img.shields.io/badge/Version-1.7.0-10b981?style=flat-square" alt="Version 1.7.0" />
    <img src="https://img.shields.io/badge/Platform-Win%20%7C%20macOS%20%7C%20Linux-0ea5e9?style=flat-square" alt="Win | macOS | Linux" />
    <img src="https://img.shields.io/badge/Dependencies-Zero-38bdf8?style=flat-square" alt="Zero Dependencies" />
    <img src="https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square" alt="MIT License" />
  </p>
</div>

<p align="center">
  <img src="assets/preview.jpg" alt="华夏雅境 · 十朝风华 精选画卷预览" width="100%" />
</p>

> 不修改 `app.asar`、零第三方依赖、纯本地高清画卷与字体、不做用量/遥测扫描，开启即生效、关闭零残留，可与 `AGY Beautify` / `AGY PowerTools` 等其他插件和平共存。

---

## ✨ 核心特性

- **十朝全满 · 60 套日夜主题 × 60 幅独立高清画卷**：涵盖 **商周 / 战国 / 大秦 / 大汉 / 魏晋 / 盛唐 / 雅宋 / 大元 / 大明 / 大清** 十朝，每朝 6 套（3 浅 3 暗），零重复、居中满幅高清（`1344×756`）搭配缩略图画廊（`180×101`）。题材覆盖玉泉白鹤、黄金银杏、紫藤花瀑、宣纸朱鲤、十里桃花、翡翠虹瀑、金乌极光、蓝眼星海、天空之镜、寒夜冰湖、青花荷塘、千里江山、雪溪梅影等丰富意境。
- **电影级真 3D WebGL2 开机运镜**：每次打开呈现约 5.8 秒的由近及远真 3D 透视穿峰运镜（曲面山峦、真实镜像水波、丝绸云门与流光微尘，无文字遮挡，支持点击或按任意键静默跳过，自动适配减弱动态效果及 2D 回退）。
- **鲜活书房美学细节**：
  - 柔缓画卷呼吸微动与阻尼鼠标视差、宣纸卷轴装裱边线与四角雅纹；
  - 轻质宣纸磨砂输入栏与聚焦金墨流光边线、可一键开关的右侧竖排题跋与 **十二时辰** 实时挂钟；
  - 水墨晕染切换转场、点击水墨涟漪、以及一键 **🎲 雅韵漫游** 随机切画。
- **历代十景输入框动效 & 动态朱文方印**：内置花鸟 / 流萤 / 寻梅 / 烟雨 / 千灯 / 金尘 / 丹羽 / 飞天 / 青花 / 瑞雪 30FPS 轻量化动效；输入框底栏朱文方印随所选朝代自动切换为 `商 / 周 / 楚 / 秦 / 汉 / 晋 / 唐 / 宋 / 元 / 明 / 清`。
- **支持自定义壁纸**：除内置 60 幅画卷外，还支持在画廊内直接上传本地图片作为专属书房画卷。

---

## 📦 快速安装（Windows / macOS / Linux 全平台）

> **⚠️ 安装避坑提示（必看）**
> - **不要**把插件文件夹直接拖进 Antigravity 聊天框让 AI 安装（AI 按安全规则不会修改本地插件配置）。
> - 确保最终目录层级为 **`插件目录/agy-song-studio/plugin.json`**，不要多套一层 `agy-song-studio-main/`。
> - 安装完成后请**完全退出并重启 Antigravity**，然后在左侧 **自定义 / 插件（Plugins）** 中确认 **华夏雅境 · 十朝风华** 为开启状态。

### 方式一：终端一键克隆（推荐，后续可 `git pull` 更新）

**Windows（PowerShell）：**
```powershell
git clone --depth 1 https://github.com/linyuhhh/agy-song-studio.git "$env:USERPROFILE\.gemini\config\plugins\agy-song-studio"
```

**macOS / Linux：**
```bash
git clone --depth 1 https://github.com/linyuhhh/agy-song-studio.git ~/.gemini/config/plugins/agy-song-studio
```

### 方式二：免装 Git，下载 Release 压缩包直接解压（新手推荐）

1. 前往本仓库 **[Releases 页面](https://github.com/linyuhhh/agy-song-studio/releases/latest)**，下载 **`agy-song-studio-v1.7.0.zip`**。
2. 直接解压到 Antigravity 插件目录（压缩包内已自带 `agy-song-studio/` 根目录）：
   - **Windows**：`%USERPROFILE%\.gemini\config\plugins\`（解压后路径应为 `%USERPROFILE%\.gemini\config\plugins\agy-song-studio\plugin.json`）
   - **macOS / Linux**：`~/.gemini/config/plugins/`（解压后路径应为 `~/.gemini/config/plugins/agy-song-studio/plugin.json`）
3. **完全退出并重新打开 Antigravity**，在「插件 / Plugins」中确认 **华夏雅境 · 十朝风华** 已启用即可。

---

## 🎨 使用指南

1. **打开主题控制浮窗**：点击主聊天输入框右下方的 **朱文方印按钮**（如 `宋`、`商`、`唐`），即可展开十朝主题控制台。
2. **随心定制**：
   - 按朝代浏览并一键切换 60 套日夜主题与 60 幅独立高清画卷；
   - 点击 **🎲 雅韵漫游** 随机邂逅一套历代画卷与配色；
   - 自由调节 **画卷明晰度**、**侧栏通透度**、**书卷排版字体**、**历代十景动效**、**竖排题跋** 与 **开机 3D 运镜**，所有偏好自动保存在本地。

---

## 🛠️ 常见问题排查

- **重启后没有看到背景或右下角朱文方印？**
  1. 请确认在 Antigravity 左侧 **插件（Plugins）** 页面中 **华夏雅境 · 十朝风华** 开关已打开；
  2. 检查目录结构是否正确（`plugin.json` 必须直接位于 `plugins/agy-song-studio/plugin.json`，不能多嵌套一层文件夹）；
  3. 本插件通过本地 Electron 调试通道无侵入挂载界面（不改 `app.asar`）。若你的 Antigravity 未开启调试端口（日志显示 `DevToolsActivePort not found`），可给 Antigravity 启动快捷方式加上 `--remote-debugging-port=0` 参数后重启（或配合 `AGY Beautify` 一键修复调试端口）。
- **如何彻底卸载？**
  在 Antigravity 插件列表关闭本插件并删除 `plugins/agy-song-studio` 文件夹即可，界面自动恢复原样、零残留。

---

## 🧪 本地自检（开发者）

基于原生 Node.js ESM，零外部依赖：

```bash
node --test sidecars/song_studio/song_studio.test.mjs
```

## 📄 开源协议

本项目基于 [MIT License](LICENSE) 开源，欢迎自用、分享与 Star。
