# 华夏雅境 · 十朝风华 (`agy-song-studio`)

专为 **Antigravity 2.40+** 打造的纯粹轻量中国历代美学全站美化插件：不改 `app.asar`、纯本地高清画卷与字体资源、不做用量或遥测扫描，开箱即用且与其他插件零冲突共存。

## ✨ 核心特性

- **十朝全满 · 60 套跨题材日夜主题**：覆盖 **商周 / 战国 / 大秦 / 大汉 / 魏晋 / 盛唐 / 雅宋 / 大元 / 大明 / 大清** 十朝，每朝 6 套（3 浅 3 暗），共 60 幅独一无二的满幅高清画卷（`1344×756` + `180×101` 画廊缩略图），涵盖白鹤清泉、银杏光束、紫藤花瀑、宣纸朱鲤、十里桃花、翡翠虹瀑、金乌极光、蓝眼星海、天空之镜、寒夜冰湖、苍松寒枝、青花荷塘、千里江山、雪溪梅影等丰富自然意境。
- **真 3D WebGL2 开机运镜**：每次打开会话呈现约 5.8 秒的由近及远真 3D 透视穿峰运镜（曲面山峦、真实镜像水波、丝绸云门与流光微尘，无多余文字遮挡，支持点击/按键即时跳过，自动适配减弱动态效果与 2D 回退）。
- **鲜活书房美学**：
  - 柔缓画卷呼吸微动与阻尼鼠标视差、宣纸卷轴装裱边线与四角雅纹；
  - 轻质宣纸磨砂输入栏与聚焦金墨流光边线、可一键启停的右侧竖排题跋与 **十二时辰** 实时挂钟；
  - 水墨晕染切换转场、点击水墨涟漪、以及一键 **🎲 雅韵漫游** 随机赏画。
- **历代十景输入框动效 & 动态朱文方印**：内置花鸟 / 流萤 / 寻梅 / 烟雨 / 千灯 / 金尘 / 丹羽 / 飞天 / 青花 / 瑞雪 30FPS 局部裁剪动效；输入框底栏朱文印章随所选朝代自动切换（`商 / 周 / 楚 / 秦 / 汉 / 晋 / 唐 / 宋 / 元 / 明 / 清`）。

## 📦 安装方式

### Windows (PowerShell)

```powershell
git clone https://github.com/linyuhhh/agy-song-studio.git "$env:USERPROFILE\.gemini\config\plugins\agy-song-studio"
```

### macOS / Linux

```bash
git clone https://github.com/linyuhhh/agy-song-studio.git ~/.gemini/config/plugins/agy-song-studio
```

克隆完成后，在 Antigravity 客户端的 **Plugins Manager** 中启用 `华夏雅境 · 十朝风华`（或重启/重载插件）即可生效。

## 🧪 本地自检

插件基于原生 Node.js ESM，无额外第三方依赖，可直接运行单元测试：

```bash
node --test sidecars/song_studio/song_studio.test.mjs
```

## 📁 目录结构

```text
agy-song-studio/
├── plugin.json                  # 插件清单与元信息
├── assets/
│   ├── logo.svg                 # 插件朱印图标
│   └── scrolls/                 # 60 幅 1344×756 满幅高清画卷
│       └── thumbs/              # 60 幅 180×101 画廊缩略图
└── sidecars/song_studio/
    ├── sidecar.json             # Sidecar 启动配置
    ├── server.mjs               # 本地资源与热重载服务
    ├── themes.mjs               # 十朝 60 套日夜配色与画卷目录
    ├── settings.mjs             # 用户偏好默认值与持久化
    ├── page_runtime.mjs         # 全站视觉注入、3D 开机运镜与交互运行时
    ├── song_bloom.mjs           # 历代十景 30FPS 动效引擎
    ├── song_bloom_assets.mjs    # 动效贴图资源
    └── song_studio.test.mjs     # 自动化完整性与体积测试
```
