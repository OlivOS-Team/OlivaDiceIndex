# 维护说明

> 主 README 只保留调试说明；本文档收录项目概述、目录结构、部署、常见维护任务、主题与动效等维护内容。

## 项目概述

OlivaDice 青果核心（跑团掷骰机器人）的官方主页，线上地址：[https://dice.trpgwiki.com/](https://dice.trpgwiki.com/)。

基于 **Vite + React** 的纯静态站点，整体样式与同级 [OlivOS 主页](../../OlivOSIndex)（olivos.run）对齐：品牌蓝点阵画布、0px 直角白色面板、偏移白色光晕、Nord 暗色令牌、居中全屏首屏（按视口高度自适应缩放）、快捷链接、卡片网格与白底页脚；同时保留 OlivaDice 原有的特色动画（3D 骰子、聊天打字演示、极光/粒子、光标光晕、滚动进度条、自定义滚动条、点击涟漪/爆发粒子、卡片透视倾斜、扫描线、指令交错入场等）。

## 目录结构

```text
OlivaDiceIndex/
├─ index.html               # SEO 元信息、JSON-LD、防闪烁主题脚本、静态首屏兜底
├─ vite.config.js           # Vite 配置（替换 __SITE_URL__ 占位符、注入下载线路配置，base 为相对路径）
├─ config/mirrors.json      # GitHub 下载加速代理站与测速目标定义（与 OlivOS 插件市场 / OlivOSIndex 同源）
├─ scripts/generate-seo.mjs # postbuild 生成 sitemap.xml / robots.txt
├─ scripts/update-releases.mjs # 拉取 OlivaDiceCore Releases 写入 src/data/releases.json
├─ .github/workflows/deploy.yml # CI：构建、上传 dist artifact 并发布 GitHub Pages 备用站（无 CNAME）
├─ public/                  # 原样拷贝到 dist 的静态资源：favicon.png、logo.png、robots.txt
├─ src/
│  ├─ main.jsx / App.jsx    # 入口与页面装配
│  ├─ assets/logo.png       # 页头 Logo（Vite 打包 import）
│  ├─ components/           # Header、Hero、DiceCube、ChatDemo、Stats、QuickLinks、
│  │                        # Features、PosterScenes（核心能力 6 个交互场景）、Resources、Commands、
│  │                        # TrySection、About、Footer、SectionHead、Effects、Icons、
│  │                        # DownloadCard（下载卡）、ProxyPanel（线路选择面板 / 弹窗）
│  ├─ pages/                # HomePage（主页首屏 + 内容区块）、DownloadPage（#/download 独立下载页）
│  ├─ hooks/                # useReveal（滚动显现）、useTilt（悬停透视）、useHeroSnap（首屏整屏滑动）
│  ├─ lib/                  # theme（主题）、tilt、seo、fx（涟漪/爆发粒子）、chatDemo（打字演示）、
│  │                        # platform（系统/架构识别）、router（#/ 与 #/download hash 路由）、
│  │                        # mirrors（代理站改写与自动测速）、proxySettings（线路选择持久化）、
│  │                        # releases（OlivaDiceCore 发行版数据与 GitHub 实时查询）
│  ├─ data/content.js       # 站点内容数据（文案、外链、指令示例、聊天脚本）
│  ├─ data/releases.json    # OlivaDiceCore Releases 内置快照（版本、资产、SHA-256）
│  └─ styles/
│     ├─ index.css          # 设计令牌（明暗）、基础、头部、按钮、卡片、页脚、特效、响应式
│     ├─ home.css           # 首屏、3D 骰子、聊天卡片、数据栏、指令终端、在线试用
│     ├─ posters.css        # 核心能力全屏交互式海报（字标/标语排版与 6 个场景样式）
│     └─ downloads.css      # 页头「线路」按钮、Hero 自动平台下载按钮、下载页与线路面板样式
├─ LICENSE                  # GNU AGPL v3（与页面声明一致）
├─ README.md                # 调试说明（本地开发 / 构建 / 预览）
├─ docs/
│  └─ maintenance.md        # 本维护说明（目录结构、部署、维护任务与动效索引）
└─ .env.example             # SITE_URL 配置说明
```

`public/logo.png`（512×512 方形 OlivOS 官方 Logo）用于 `og:image` / `twitter:image` / JSON-LD 分享图；`public/favicon.png` 为浏览器标签图标。更新这两个文件时请保持文件名与路径不变。`src/assets/logo.png` 与 `public/logo.png` 是同一份图片。

## 部署

发布构建产物 `dist/` 目录即可（Nginx / Cloudflare Pages / GitHub Pages 等任意静态托管），需要保证以下路径可访问：

- `dist/index.html`
- `dist/assets/*`（带指纹的 JS/CSS/Logo）
- `dist/favicon.png`
- `dist/logo.png`
- `dist/robots.txt`
- `dist/sitemap.xml`

### GitHub Pages 备用站（CI 自动发布，不设置 CNAME）

`.github/workflows/deploy.yml` 会在 `main` 分支 push 或手动触发（`workflow_dispatch`）时：用 Node.js 22 执行 `npm ci`，以 `SITE_URL=https://dice.trpgwiki.com` 执行 `npm run build`；构建产物会同时：

- **自建服务器部署包**：打包为 `olivadice-index-selfhosted.zip`（含 `olivadice-index-selfhosted.zip.sha256`），作为 workflow artifact `olivadice-index-selfhosted` 上传（保留 90 天），可在 Actions 运行记录页直接单独下载，解压到主站服务器 Web 根目录即可用于 `https://dice.trpgwiki.com`（构建时 canonical/OG/JSON-LD/sitemap 固定指向主域名）；
- 同时上传未压缩的 `dist/` 目录 artifact `olivadice-index-dist`（保留 30 天）；
- 再通过 `actions/configure-pages`、`actions/upload-pages-artifact`、`actions/deploy-pages` 发布到 GitHub Pages 备用站；仓库与 `public/` 均**不设置 CNAME**，备用站使用 GitHub Pages 默认地址（`https://<owner>.github.io/OlivaDiceIndex/`），符合「GitHub Pages 只是备份入口」的定位（参考 OlivOSIndex 的部署方式）。
- 页面使用 `base: "./"` 相对资源路径，子路径托管可直接打开；hash 路由（`#/`、`#/download`）不依赖服务端 rewrite。
- 站点的 `SITE_URL` 默认仍为 `https://dice.trpgwiki.com`，因此备用站构建出的 canonical、OG、JSON-LD、sitemap 仍指向主域名，不会与主站形成重复收录。
- 仓库 Settings → Pages 的 Source 需选择 **GitHub Actions**；`workflow_dispatch` 可用于手动重跑发布。

页面 canonical、`og:url`、`og:image`、`twitter:image`、JSON-LD（`WebSite` / `Organization` / `SoftwareApplication`）与 `sitemap.xml` / `robots.txt` 构建时统一输出为 `https://dice.trpgwiki.com/` 主域名绝对地址（可用 `SITE_URL` 覆盖，运行时 `initSeo` 的相对地址兜底也固定指向主域名）；`sitemap.xml` 附带 Logo 的图片站点地图，`robots.txt` 声明 `Host` 与 `Sitemap`；OG/Twitter 分享图与 JSON-LD 图片使用 `logo.png`（512×512）；`#root` 内保留更新后的静态 SEO 兜底正文（核心能力、下载、相关资源与指令示例）。页面自身资源仍使用相对路径，部署不依赖域名。推荐启用 gzip/brotli 压缩。

## 常见维护任务

### 修改文案 / 外链 / 卡片

站点内容数据集中在 `src/data/content.js`：

| 数据 | 用途 | 对应组件 |
|---|---|---|
| `STATS` | 数据栏 4 项 | `Stats.jsx` |
| `QUICK_LINKS` | 快捷入口按钮 | `QuickLinks.jsx` |
| `FEATURES` | 核心能力 6 屏交互展示（word / wordSize / slogan / desc / title） | `Features.jsx` + `PosterScenes.jsx` |
| `RESOURCES` | 相关资源 6 张链接卡片 | `Resources.jsx` |
| `COMMAND_TITLE` / `COMMAND_ROWS` | 指令示例终端展示 | `Commands.jsx` |
| `ABOUT` | 关于项目 3 张卡片 | `About.jsx` |
| `FOOTER_LINKS` | 页脚链接 | `Footer.jsx` |
| `CHAT_SCRIPT` | Hero 聊天打字演示脚本 | `ChatDemo.jsx` |

> 注：指令示例有两份数据（终端展示 `COMMAND_ROWS` 与 Hero 打字演示 `CHAT_SCRIPT`），修改示例时请同步。在线试用入口目前仍为 `http://chat.olivos.run/?OlivaDice`（2026-12-16 验证时该域名 HTTPS 握手不可用，HTTP 正常）；待服务端启用 TLS 后请将 `src/data/content.js`、`src/components/Hero.jsx`、`src/components/TrySection.jsx` 里的试用链接统一改为 `https://chat.olivos.run/?OlivaDice`。

导航链接在 `src/components/Header.jsx` 的 `NAV_LINKS`（主页 / 下载 / 文档 / 插件 / 论坛 / 赞助 / GitHub；插件指向组合包详情页 `https://plugins.olivos.run/#/bundle/olivadice-standard`、论坛 `https://forum.olivos.run`、赞助 `https://afdian.com/a/OlivOS`；原功能特性等页面内位置标签已移除，主页标签用于返回主页）；首屏按钮与文案在 `src/components/Hero.jsx`。

核心能力为按宣传画排版与样式用网页实现的**全屏交互式展示**（`Features.jsx` + `PosterScenes.jsx` + `posters.css`）：6 屏各占满一屏（`100svh`）、全宽铺满视口，随页面自然自由滚动（不做吸附）。六屏共用一块固定在视口中的连续动态背景（`.features-backdrop` 使用 `position: fixed` 与 `100lvh` 高度，由 `Features.jsx` 按特性区块与可视视口的交集动态设置 `clip-path: inset(...)` 做遮罩：进入 / 离开区块时只露出区块范围内的背景，区块内部滚动时背景保持固定不动而不会被上下顶走；背景包含缓慢漂移的极光、点阵、旋转的六边形与轨道环、上升粒子、随当前屏左右移动的光晕），让背景成为贯穿整个区块的活画布，而不是每屏重复一张静态底图；面板本身透明，仅通过 `poster-visual` 的局部光晕与背景衔接。背景与排版配色支持明暗主题：`posters.css` 在 `.features-block` 定义浅色主题令牌（浅蓝白画布、深蓝字标与标语、蓝色点阵/几何/粒子、柔和蓝色投影），在 `html.dark .features-block` 覆盖为 Nord 深色宣传画配色（光晕、粒子、几何、贴纸、阴影均通过变量切换），切换明暗主题即时生效；场景内卡片在两种主题下保持一致的白底粗描边漫画风。六屏切换时，背景中的六边形、轨道环与光晕会随当前屏交互视觉所在的左右侧平滑移动（`FeaturesBackdrop` 的 `data-side` 与 `BACKDROP_MOODS` 位置，桌面端生效）。文案列与交互视觉列左右交替排布（第 1、3、5 屏文案在左、交互在右；第 2、4、6 屏交互在左、文案在右；≤960px 统一恢复为文案在上、交互在下）。文案列用 HTML/CSS 复刻宣传画排版（渐变字标 + 青色偏移阴影、两行标语 + 青色高亮下划线、功能说明段落（沿用原 `desc` 文案），数据在 `src/data/content.js` 的 `FEATURES`：`word` / `wordSize` / `slogan` / `desc`）；交互列为各功能点的可交互网页视觉：

1. **onedice 掷骰引擎**：点击骰子掷 `3d6+2`，骰面与贴纸同步更新；贴纸按 OlivaDice 实际输出格式显示 `3d6+2={4+2+6}(12)+2=14`。
2. **人物卡系统**：点击位于「说服」栏左上角的 `+10` 徽章切换 `.st 说服+10` 修正；启用时贴纸为 `> .st 说服+10  60+10=70`，关闭时为 `> .st 说服 60`（60 ↔ 70）。
3. **高可定制性**：设置面板标题为「核心配置」（取自 OlivaDice WebUI 的「核心配置」页），三个开关对应 OlivaDice 真实配置/功能（默认自动群名片 `defaultAutoSn` / `.sn auto`、人物卡特殊技能自动计算、显示全部技能 `.st defaultshow`），均可点击切换；默认回复词模板 `strRoll` 与规则模板 `COC7 / COC7R / DND5E` 芯片可选中。
4. **Log 记录与回放**：按青果跑团记录着色器（logrender.dice.center）设计，示例日志为 `预言家(#0080FF)`、`普瑞赛斯(#228B22)` 与骰子 `文明的存续(#FF1493)` 的跑团记录：预览按发言人着色显示「`<发言人>` + 内容」（不显示发言时间），包含 `.log on 源石计划`（回复 `开始记录日志 [源石计划] (UUID: …)`）、`.ra 侦查 60`（回复 `[普瑞赛斯]进行技能[侦查:60]检定: 1D100=21/60 困难成功`）、`.st 说服+10`（回复 `[普瑞赛斯]的人物卡已更新，本次录入了1条:` / `[说服]: 60+10=70`）；可切换「预览染色 / 论坛代码 / 回声工坊」三个视图——论坛代码输出与日志条目对应的完整 `[color=…]` BBCode（隐藏发言时间，与预览一致），回声工坊输出 `[角色]:台词` 与 `<dice>:(角色-技能,100,目标值,出目)`；日志展示区桌面固定高度 222px，≤560px 为 250px 并缩小代码字号以保证完整显示不裁切；右下角贴纸「青果跑团记录着色器 →」为新标签页链接，点击打开 `https://logrender.dice.center/`。
5. **多平台适配**：中心节点使用 OlivOS logo（`src/assets/olivos-logo.png`），右下角贴纸「认识 OlivOS 框架 →」为新标签页链接（`https://olivos.run/`），平台节点使用各平台官方 App 图标（QQ 企鹅、Discord、Telegram 纸飞机、KOOK、微信、钉钉，品牌色圆角方块），悬停 / 点击节点高亮对应连线与中心标签。
6. **模块化架构**：未选择模块时信息条默认展示 OlivaDiceCore 的主要功能（OneDice 掷骰、人物卡引擎、配置符号表、用户记录引擎、子模块挂载点）；悬停 / 点击模块卡片高亮连线，并在信息条显示对应模块说明；右下角贴纸「认识 OlivaDice 组合包 →」为新标签页链接，点击打开 `https://plugins.olivos.run/#/bundle/olivadice-standard`。

修改交互场景中的指令 / 模板须参照 OlivaDice 实际源码（`msgCustom.py`、`pcCardData.py`、`OlivaDiceLogger` 等）。

### 下载设计（参考 OlivOS 主页）

首屏在任何分辨率下都锁定为一屏高度（与 OlivOS 主页一致，内容由 `Hero.jsx` 的 `--hero-scale` 自适应缩放），主区为「左侧下载区 + 右侧 3D 骰子 / 聊天演示」两栏（≤900px 主区改为单列，仍锁定一屏并缩放）。

左侧下载区采用与 OlivOS 主页一致的下载按钮样式（`DownloadCard.jsx` / `downloads.css` 的 `.hero-dl-btn`），根据访问平台自动切换：

- **`下载 OlivaDice 懒人包`**：按 `src/lib/platform.js` 识别的系统（Windows x64 / Linux x64）自动指向 OlivaDiceCore 最新 Release 的 `OlivaDice-OlivOS-Win.zip` 或 `OlivaDice-OlivOS-Linux.zip`；macOS / 移动端等没有桌面懒人包的平台，首页按钮改为「选择平台下载」并进入 `#/download`。
- 同款大按钮还包含 `OlivaDice 组合包`（`https://plugins.olivos.run/#/bundle/olivadice-standard`，插件市场标准组合包）与 `OlivOS 主页`（`https://olivos.run/`，下载 OlivOS 后从内部插件市场安装组合包）；三个大按钮下方是与大按钮同宽的「更多版本 →」（`section-button`，进入独立下载页 `#/download`），其下是「前往文档 / 立即试用 / 访问论坛」三个快捷入口（`HERO_QUICK_LINKS`）。首页不再放 Docker 入口（Docker 可在下载页「获取与安装」与相关资源中访问）。
- 版本信息来自 `src/data/releases.json` 快照并在后台通过 GitHub Releases 实时刷新（失败自动回退快照）；`npm run update-releases` 可手动更新快照。

### 独立下载页与下载线路

- **独立下载页**：hash 路由 `#/download`（`src/lib/router.js`；`#/` 为主页，主页区块锚点如 `#features` 继续走原生锚点滚动）。页头「下载」导航高亮当前页；下载页（`src/pages/DownloadPage.jsx`）参照 OlivOS 下载页：页头说明当前系统识别结果、一张下载卡（`OlivaDice 懒人包`，主按钮自动匹配平台、下方始终展开 Windows / Linux 全部资产列表与 SHA-256 摘要）以及「获取与安装」三张卡片（OlivaDice 组合包插件市场详情页 / 下载 OlivOS 后从内部插件市场安装组合包 / OlivaDice Docker）；不单独提供核心模块 OPK 的下载。
- **自动测速与可选线路**：线路定义在 `config/mirrors.json`（与 OlivOS 插件市场、OlivOSIndex 同源，构建时由 `vite.config.js` 注入 `__OLIVADICE_INDEX_MIRRORS__`）。`src/lib/mirrors.js` 负责代理站 URL 改写、SHA-256 校验测速与按 RTT 自动选路；`src/lib/proxySettings.js` 负责 `auto / direct / <mirrorId>` 选择与 `localStorage`（键 `olivadice-index-proxy`）持久化。页面加载后立即在后台静默测速全部代理站，默认「自动」选择最快健康线路（全部不可用回退 GitHub 直连）；页头「线路」按钮打开 `ProxyPanel.jsx` 弹窗，可查看每条线路的耗时/速度/失败原因，并手动选择 `自动`、`GitHub 直连` 或任一代理站；所有下载链接与 GitHub API 查询都实时经当前线路解析。

### 修改主题配色 / 字体

- 浅色与暗色 CSS 变量都定义在 `src/styles/index.css` 顶部（`:root` 与 `html.dark`），与 OlivOS 主页明暗令牌同源（暗色为 Nord 配色）。
- 组件样式优先使用语义令牌（`--panel`、`--text`、`--muted`、`--line`、`--accent`、`--brand`、`--success` 等），避免硬编码颜色。
- 防闪烁脚本在 `index.html` 内联，主题切换逻辑在 `src/lib/theme.js`，`localStorage` 键为 `olivadice-theme`，`theme-color` 浅色 `#00A0EA` / 暗色 `#242933`。

### 修改动画 / 交互

- 3D 骰子：`src/components/DiceCube.jsx` + `home.css` 中的 `.die-3d` / `.cube` / `.cube-face`（≤900px 隐藏）。
- Hero 聊天打字演示：`src/lib/chatDemo.js`（点击卡片跳过当前轮；`prefers-reduced-motion` 下改为静态展示并点击切换下一组）。
- 滚动显现与卡片透视倾斜：`src/hooks/useReveal.js`、`src/hooks/useTilt.js`、`src/lib/tilt.js`。
- 全局氛围（极光 + 粒子）、滚动进度条、光标光晕/点、自定义页面滚动条：`src/components/Effects.jsx` + `index.css` 中的特效区。
- 点击涟漪/爆发粒子：`src/lib/fx.js`（`prefers-reduced-motion` 下不触发）。
- 首屏自适应缩放：`src/components/Hero.jsx`（`--hero-scale` / `--hero-spread`，按视口高度把首屏内容缩放到一屏内）。
- 首屏整屏滑动：`src/hooks/useHeroSnap.js`（与 OlivOS 主页一致，所有分辨率生效：滚轮直接翻一屏——向下从首屏进入第二视图、向上返回首屏；触摸 / 滚动条 / 键盘滚动停在两屏之间时吸附到最近端点；`prefers-reduced-motion` 下用即时滚动）。首屏在任何分辨率下都占满整屏（`hero-screen` 高度为视口高度减去 header）。

所有动画均支持 `prefers-reduced-motion: reduce` 降级；移动端（≤800px）导航折叠为菜单按钮，3D 骰子在 ≤900px 隐藏；首屏在所有分辨率下都锁定为一屏高度并按视口缩放适配。

### 平板 / 触屏性能优化

- 在 `@media (hover: none), (pointer: coarse), (any-pointer: coarse), (max-width: 1024px)` 下：噪点叠层由 `mix-blend-mode` 改为普通叠层，关闭页头 / 移动菜单的 `backdrop-filter`，关闭环境极光、核心能力背景及场景发光的大半径 `filter` 模糊（柔和渐变本身保留），停止极光 / 光束 / 光晕 / 星芒的常驻动画（保留六边形与轨道环旋转）并减少粒子层数量（16 → 6、22 → 8）；原有配色、构图、左右移动与明暗主题保持不变。
- 全局把 `body` 的固定点阵背景移到固定的 `body::before` 合成层（替代 `background-attachment: fixed`）；指令面板扫描线改为 `transform` 动画；核心能力背景固定在视口中并通过 `clip-path` 遮罩裁切到区块可视范围，不再随滚动产生 sticky / 视差位移与相应样式重算；聊天演示改用 `ResizeObserver` 同步高度（不再逐帧读取 `scrollHeight`），并在卡片滚出视口时暂停打字循环；首屏尺寸轮询缩短为 2.5 秒（仍由 `ResizeObserver` / 字体就绪 / `load` 事件兜底）。

### 交互动效模块索引

- 主题切换：`src/components/Header.jsx` + `src/lib/theme.js`；
- 3D 骰子：`DiceCube.jsx`；
- 光标光晕/点：`Effects.jsx` 的 `CursorGlow`；
- Hero 聊天打字演示：`ChatDemo.jsx` + `chatDemo.js`；
- 顶部滚动进度条：`Effects.jsx` 的 `ScrollProgress`；
- 自定义页面滚动条：`Effects.jsx` 的 `PageScrollbar`（滚动或鼠标靠近右侧时显现，支持拖动/点击轨道跳转，明暗主题各有令牌）；
- 首屏整屏滑动与吸附：`useHeroSnap.js`（`HomePage.jsx` 挂载，仅主页生效）；
- 滚动显现（`.reveal` / `.reveal-block` / `.is-revealed`）：`useReveal.js`；
- 粒子/极光：`Effects.jsx` 的 `AmbientBackground`；
- 涟漪/爆发粒子：`fx.js`；
- 核心能力全屏交互展示：`Features.jsx` + `PosterScenes.jsx` + `posters.css` 的 `.features-block` / `.feature-panel` / `.poster-*`（自由滚动、进场动画与各场景交互）；
- 下载与线路：`HomePage.jsx` / `Hero.jsx`（自动平台下载按钮）、`DownloadPage.jsx` + `DownloadCard.jsx`（独立下载页与下载卡）、`ProxyPanel.jsx`（线路选择弹窗）、`releases.js` / `mirrors.js` / `proxySettings.js`；
- 资源 / 关于卡片 3D 倾斜与旋转边框：`useTilt.js` + `index.css` 的 `.plugin-card` / `.tilt`；
- 指令行交错入场与扫描线：`Commands.jsx` + `home.css` 的 `.cmd-*`。

修改样式或脚本后，建议至少回归浅色/暗色、桌面/移动端、reduced-motion 三类场景。

## 许可

代码以 [GNU Affero General Public License v3.0](LICENSE)（AGPL-3.0）开源，与页面「代码以 AGPL 协议永久开源」声明一致。
