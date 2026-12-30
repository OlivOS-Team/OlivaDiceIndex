/**
 * 站点内容数据（与页面展示一一对应）。
 * 修改文案 / 外链 / 指令示例时只需改这里。
 */

export const STATS = [
  { num: "全栈开源", label: "代码以 AGPL 协议永久开源" },
  { num: "永久免费", label: "无任何隐藏收费，所见即所得" },
  { num: "跨平台", label: "QQ / Telegram / Discord 以及更多" },
  { num: "onedice", label: "划时代的标准掷骰技术" },
];

export const QUICK_LINKS = [
  { href: "https://wiki.dice.center", icon: "book", label: "使用文档" },
  { href: "https://forum.olivos.run", icon: "chat", label: "社区论坛" },
  { href: "http://chat.olivos.run/?OlivaDice", icon: "terminal", label: "在线试用" },
  { href: "https://github.com/OlivOS-Team/OlivaDiceCore", icon: "github", label: "GitHub" },
];

/**
 * 核心能力：按宣传画排版与样式构建的全屏交互式展示。
 * word / slogan / desc 驱动网页内复刻的左侧排版；具体右侧交互视觉在 components/PosterScenes.jsx。
 * public/screenshots/feature-1..6.png 为对应的静态宣传画成图（保留作静态视觉资产/参考）。
 */
export const FEATURES = [
  {
    id: "feature-1",
    word: "ONEDICE",
    wordSize: 132,
    title: "onedice 掷骰引擎",
    desc: "先进的掷骰核心，支持所有标准骰子表达式、优势 / 劣势、暗检定、代骰等高级功能。",
    slogan: ["让每一次判定，", [["都", false], ["掷地有声", true]]],
  },
  {
    id: "feature-2",
    word: "CHARACTER",
    wordSize: 98,
    title: "人物卡系统",
    desc: "完整的角色卡管理，支持属性引用、自动计算、多群同步，让数据查询触手可及。",
    slogan: ["一张人物卡，", [["装下", false], ["整场冒险", true]]],
  },
  {
    id: "feature-3",
    word: "LOGGER",
    wordSize: 140,
    title: "Log 记录与回放",
    desc: "自动记录跑团日志，支持导出与回放，不遗漏任何一次精彩的判定瞬间。",
    slogan: ["每一场冒险，", [["都", false], ["值得回放", true]]],
  },
  {
    id: "feature-4",
    word: "CUSTOM",
    wordSize: 140,
    title: "高可定制性",
    desc: "支持自定义回复、牌堆、规则集，通过设置面板即可打造属于你的专属骰子。",
    slogan: ["你的骰子，", [["你来定义", true]]],
  },
  {
    id: "feature-5",
    word: "ANYWHERE",
    wordSize: 102,
    title: "多平台适配",
    desc: "基于 OlivOS 框架，同时支持 QQ、KOOK、Telegram、Discord 等主流聊天平台。",
    slogan: ["一个框架，", [["连接", false], ["所有平台", true]]],
  },
  {
    id: "feature-6",
    word: "MODULAR",
    wordSize: 118,
    title: "模块化架构",
    desc: "包含核心模块等多个模块化分离设计，按需扩展，保持轻量与灵活。",
    slogan: ["按需组合，", [["自由扩展", true]]],
  },
];

export const RESOURCES = [
  {
    href: "https://wiki.dice.center",
    icon: "book",
    title: "官方 Wiki（主文档）",
    meta: "wiki.dice.center",
    summary: "安装、配置、指令与开发文档一站查阅。",
  },
  {
    href: "https://forum.olivos.run",
    icon: "chat",
    title: "OlivOS 论坛",
    meta: "forum.olivos.run",
    summary: "交流使用经验、反馈问题与获取官方支持。",
  },
  {
    href: "https://github.com/OlivOS-Team/OlivaDiceCore",
    icon: "github",
    title: "GitHub 仓库",
    meta: "OlivOS-Team / OlivaDiceCore",
    summary: "查看 OlivaDice 源码、提交 Issue 与追踪每一次版本发布。",
  },
  {
    href: "https://logrender.dice.center/",
    icon: "fileText",
    title: "日志渲染站",
    meta: "logrender.dice.center",
    summary: "青果跑团记录着色器：粘贴日志即可按玩家着色并导出 BBCode / DOC。",
  },
  {
    href: "https://hub.docker.com/r/olivosteam/olivadice",
    icon: "container",
    title: "OlivaDice Docker",
    meta: "hub.docker.com/r/olivosteam/olivadice",
    summary: "通过 Docker 镜像快速部署 OlivaDice 青果骰。",
  },
  {
    href: "https://afdian.com/a/OlivOS",
    icon: "heart",
    title: "赞助支持",
    meta: "afdian.com/a/OlivOS",
    summary: "在爱发电支持 OlivOS 项目的持续开发与维护。",
  },
];

export const COMMAND_TITLE = "OlivaDice · 指令预览";

export const COMMAND_ROWS = [
  { prompt: "$", text: ".r3d6+2", comment: "# 基础掷骰" },
  { prompt: "$", result: "→ [仑质]掷骰: 3d6+2={4+2+6}(12)+2=14" },
  { prompt: "$", text: ".ra 侦查", comment: "# COC 技能检定", gap: true },
  { prompt: "$", result: "→ [仑质]进行技能[侦查:60]检定: 1D100=23 成功" },
  { prompt: "$", text: ".sc1/1d3", comment: "# 理智检定", gap: true },
  { prompt: "$", result: "→ [仑质]进行理智检定[50]: 1D100=92 失败 理智减少1d3=1点，当前剩余[49]点" },
  { prompt: "$", text: ".rh d20", comment: "# 暗骰（仅自己可见）", gap: true },
  { prompt: "$", result: "→ [仑质]掷骰暗骰" },
  { prompt: "$", result: "→ 于群[114514]中[仑质]掷骰: 1D20=15" },
];

export const ABOUT = [
  {
    href: "https://github.com/OlivOS-Team",
    icon: "users",
    title: "仑质与他的 OlivOS Team",
    meta: "创建者 / 维护者",
    summary: "OlivaDice 与 OlivOS 的核心开发者",
  },
  {
    href: "https://github.com/OlivOS-Team/OlivOS",
    icon: "code",
    title: "Python · OlivOS · onedice",
    meta: "技术栈",
    summary: "跨平台机器人框架 + 先进掷骰引擎",
  },
  {
    href: "https://forum.olivos.run/",
    icon: "chat",
    title: "828786809",
    meta: "用户群",
    summary: "青果铺 | 用户交流",
  },
];

export const FOOTER_LINKS = [
  { href: "https://wiki.dice.center", label: "Wiki" },
  { href: "https://forum.olivos.run", label: "论坛" },
  { href: "https://github.com/OlivOS-Team", label: "GitHub" },
];

/**
 * Hero 聊天打字演示脚本（与「指令示例」静态终端展示保持一致）。
 */
export const CHAT_SCRIPT = [
  { turns: [ { role: "user", text: "[仑质] .r3d6+2" }, { role: "bot", text: "→ [仑质]掷骰: 3d6+2={4+2+6}(12)+2=14" } ] },
  { turns: [ { role: "user", text: "[仑质] .r1d100" }, { role: "bot", text: "→ [仑质]掷骰: 1d100=42" } ] },
  { turns: [ { role: "user", text: "[仑质] .ra 侦查" }, { role: "bot", text: "→ [仑质]进行技能[侦查:60]检定: 1D100=23 成功" } ] },
  { turns: [ { role: "user", text: "[仑质] .ra 闪避" }, { role: "bot", text: "→ [仑质]进行技能[闪避:45]检定: 1D100=87 失败" } ] },
  { turns: [ { role: "user", text: "[仑质] .sc1/1d3" }, { role: "bot", text: "→ [仑质]进行理智检定[50]: 1D100=92 失败 理智减少1d3=1点，当前剩余[49]点" } ] },
  { turns: [ { role: "user", text: "[仑质] .sc1d3/1d10" }, { role: "bot", text: "→ [仑质]进行理智检定[55]: 1D100=31 成功 理智减少1d3=2点，当前剩余[53]点" } ] },
  { turns: [ { role: "user", text: "[仑质] .rh d20" }, { role: "bot", text: "→ [仑质]掷暗骰" }, { role: "bot", text: "→ 于群[114514]中[仑质]掷骰: 1D20=15" } ] },
  { turns: [ { role: "user", text: "[仑质] .rh 2d6+3" }, { role: "bot", text: "→ [仑质]掷暗骰" }, { role: "bot", text: "→ 于群[114514]中[仑质]掷骰: 2d6+3={5+3}(8)+3=11" } ] },
  { turns: [ { role: "user", text: "[仑质] .st 博丽灵梦-说服60" }, { role: "bot", text: "→ [仑质]的人物卡[博丽灵梦]已保存" } ] },
  { turns: [ { role: "user", text: "[仑质] .st 说服+10" }, { role: "bot", text: "→ [仑质]的人物卡已更新:" }, { role: "bot", text: "[说服]: 60+10=70" } ] },
  { turns: [ { role: "user", text: "[仑质] .bot on" }, { role: "bot", text: "→ 开启成功" } ] },
  { turns: [ { role: "user", text: "[仑质] .story 向火独行" }, { role: "bot", text: "→ 太阳高悬天空，无情地释放着热量。当你来到奥斯本药店门口的汽车站时，感觉自己都..." } ] },
  { turns: [ { role: "user", text: "[普瑞赛斯] .log on 源石计划" }, { role: "bot", text: "→ 开始记录日志 [源石计划] (UUID: 3f0108e5-1286-45a1-bf69-28e9d7005555)" } ] },
  { turns: [ { role: "user", text: "[博士] .bot off" }, { role: "bot", text: "→ 全舰防御系统关闭成功" } ] },
  { turns: [ { role: "user", text: "[巴别塔的恶灵] .st set 预言家" }, { role: "bot", text: "→ 人物卡已切换至[预言家]" } ] },
  { turns: [ { role: "user", text: "[特雷西娅] .draw 文明的存续" }, { role: "bot", text: "→ [特雷西娅]抽到了:" }, { role: "bot", text: "阿米娅" } ] },
];
