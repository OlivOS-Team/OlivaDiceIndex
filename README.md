# OlivaDice 青果核心 · 官网首页

OlivaDice 青果核心（跑团掷骰机器人）的单页静态宣传网站，线上地址：[https://dice.trpgwiki.com/](https://dice.trpgwiki.com/)。

当前视觉仿照 OlivOS 的「青果先锋」（`olivos-avant-garde`）主题：品牌蓝点阵画布、0px 直角面板、白色/青色偏移光晕、Bahnschrift 展示字体，并保留项目原有的明暗双主题切换与全部交互动效（包括 3D 骰子、粒子、极光、光标光晕、进度条、涟漪/爆发粒子、卡片 3D 倾斜、扫描线、指令交错入场与聊天打字演示等）。

## 技术栈与文件结构

- **纯静态单文件**：`index.html` 内含 HTML、CSS、原生 JavaScript；无框架、无构建工具、无外部字体/CDN 依赖（除下方静态资产外零外部请求）。
- **明暗主题**：浅色令牌取自 OlivOS `OlivOS/webUI/themes/olivos-avant-garde/theme.json`；暗色沿用主页原有 `html.dark` 配色并套用青果先锋的几何与阴影语言。CSS 变量定义在 `index.html` 顶部（搜索 `青果先锋（olivos-avant-garde）浅色令牌`），组件样式集中在 `青果先锋主题层` 注释块。
- **不引入 Vite、不拆分多文件**：如需拆分，请先评估引入构建工具。

```text
OlivaDiceIndex/
├─ index.html        # 页面主体（HTML + CSS + JS）
├─ favicon.png       # 浏览器标签图标（OlivOS 标志，64×64）
├─ logo.png          # 页头/页脚 Logo + OG/Twitter/JSON-LD 分享图（方形 OlivOS 官方 Logo，512×512）
├─ robots.txt        # 爬虫规则与 sitemap 地址
├─ sitemap.xml       # 站点地图
├─ LICENSE           # GNU AGPL v3（与页面声明一致）
├─ README.md         # 本文件
└─ .gitignore        # 忽略 .zcode/ 等本地目录
```

仓库内已提供 `favicon.png`（64×64）；`logo.png` 是网页用新版 OlivOS 标志（512×512，纯色 `#00A0EA` 背景、无渐变）。更新这两个文件时请保持文件名与路径不变。

## 本地预览

无需安装依赖，直接打开 `index.html` 或启动任意静态服务器：

```bash
# 方式一：Python 内置静态服务器
python -m http.server 8080
# 访问 http://127.0.0.1:8080/

# 方式二：Node（如已安装）
npx serve .
```

建议在浏览器中验证：

- 浅色 / 暗色切换（右上角按钮、`prefers-color-scheme` 初始偏好、刷新后持久化）；
- 3D 骰子旋转/浮动、Hero 聊天打字演示（点击卡片可跳过）、卡片 3D 倾斜、粒子与进度条；
- 移动端（≤768px）导航展开/收起/Esc 关闭；
- `prefers-reduced-motion: reduce` 下的降级（聊天静态展示、粒子/部分装饰隐藏）。

## 部署

直接将仓库根目录作为静态站点发布即可（GitHub Pages / Cloudflare Pages / Nginx 等），需要保证以下路径可访问：

- `/index.html`
- `/favicon.png`
- `/logo.png`
- `/robots.txt`
- `/sitemap.xml`

推荐启用 gzip/brotli 压缩（页面 gzip 后约 24 KB）。页面 canonical 与 OG URL 均为 `https://dice.trpgwiki.com/`。

## 常见维护任务

### 修改外链

改链接时请全局搜索并同步以下位置：

| 名称 | 位置 |
|---|---|
| Wiki | 导航 CTA、Hero 主按钮、相关资源卡片、页脚、JSON-LD `softwareHelp` |
| 论坛 | Hero 按钮、相关资源卡片、关于项目卡片、页脚、JSON-LD `sameAs` |
| GitHub（组织 / OlivaDiceCore / OlivOS） | 相关资源卡片、关于项目卡片、页脚、JSON-LD |
| 在线试用 `chat.olivos.run/?OlivaDice` | Hero「立即试用」、在线试用卡片（共 2 处） |
| 用户群 `828786809` | 关于项目卡片（纯文本） |

> 注：在线试用入口目前仍为 `http://chat.olivos.run/?OlivaDice`。2026-12-16 验证时该域名 HTTPS 握手不可用（HTTP 正常），因此暂未切换；待服务端启用 TLS 后请将两处链接统一改为 `https://chat.olivos.run/?OlivaDice`。

### 修改指令示例

指令示例有两份数据，**必须同步修改**：

- 静态终端展示：`<section id="commands">` 内的 `.cmd-row`；
- Hero 打字机演示脚本：`index.html` 末尾 `var SCRIPT = [...]`（约在 JS 中部）。

当前两份示例已统一文案（`.ra 侦查` 的冒号、`.rh d20` 的暗骰两行输出与 `1D20` 大小写）。

### 修改主题配色 / 字体

- 浅色与暗色 CSS 变量都定义在 `<style>` 开头（`:root` 与 `html.dark`）。
- 组件级覆盖在 `青果先锋主题层` 注释块中，绝大多数颜色通过 `var(--...)` 自动适配明暗；新增样式请优先使用语义令牌，避免在组件里硬编码颜色。
- 主题切换按钮：`#themeToggle`；首屏防闪烁脚本在 `<head>` 内，`theme-color` 浅色 `#00A0EA` / 暗色 `#0c4a70`。

### 修改品牌资产 / SEO

- `favicon.png` 用于浏览器标签图标 `<link rel="icon">`；
- `logo.png`（方形 OlivOS 官方 Logo 原图）用于页头/页脚 Logo、`og:image`、`twitter:image`、JSON-LD `image`（512×512）；
- OG/Twitter/JSON-LD 元数据位于 `<head>`，canonical 为 `https://dice.trpgwiki.com/`。

### 交互动效模块索引（`index.html` 末尾 JS）

- 主题切换：`themeToggle` 块；
- 3D 骰子（纯 CSS 立方体，6 面、旋转/浮动/光环动画，桌面端显示；≤900px 沿用原有规则隐藏）；
- 光标光晕/光标点；
- Hero 聊天打字演示（`REDUCE_MOTION` 下切换为静态模式）；
- 顶部滚动进度条（rAF 节流）与 Header scrolled；
- 自定义页面滚动条（参考 OlivOSPluginHub：隐藏原生滚动条，滚动或鼠标靠近右侧时显现，支持拖动/点击轨道跳转，明暗主题各有独立颜色令牌）；
- 移动端导航；
- 滚动显现（`.reveal` / `.stagger`）与离屏动画暂停；
- 粒子生成、涟漪/爆发粒子、Feature 与 Hero 卡片 3D 倾斜、指令行交错动画。

修改样式或脚本后，建议至少回归浅色/暗色、桌面/移动端、reduced-motion 三类场景。

## 许可

代码以 [GNU Affero General Public License v3.0](LICENSE)（AGPL-3.0）开源，与页面「代码以 AGPL 协议永久开源」声明一致。
