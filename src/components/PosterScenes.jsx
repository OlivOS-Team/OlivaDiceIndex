import { useEffect, useRef, useState } from "react";
import olivosLogo from "../assets/olivos-logo.png";

/** 右下角倾斜的青绿色指令贴纸（动态结果时传入 right）。 */
export function PosterSticker({ left, right, href }) {
  const content = (
    <>
      <span className="poster-sticker-left">{left}</span>
      {right ? <span className="poster-sticker-right">{right}</span> : null}
    </>
  );
  if (href) {
    return (
      <a
        className="poster-sticker poster-sticker--link"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {content}
      </a>
    );
  }
  return <div className="poster-sticker">{content}</div>;
}

/* =====================================================================
   1. onedice 掷骰引擎：点击骰子掷 3d6+2（纯 HTML/CSS 骰子面）
   ===================================================================== */

const DICE_PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function DieFace({ value, size = "md", rolling = false }) {
  const shown = new Set(DICE_PIPS[value] || []);
  return (
    <span className={`od-die od-die--${size}${rolling ? " is-rolling" : ""}`} aria-hidden="true">
      {Array.from({ length: 9 }, (_, index) => (
        <span key={index} className={`od-pip${shown.has(index) ? "" : " is-empty"}`} />
      ))}
    </span>
  );
}

export function OneDiceScene() {
  const [values, setValues] = useState([4, 2, 6]);
  const [rolling, setRolling] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => window.clearInterval(timerRef.current), []);

  const roll = () => {
    if (rolling) return;
    setRolling(true);
    let ticks = 0;
    timerRef.current = window.setInterval(() => {
      ticks += 1;
      setValues([
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
      ]);
      if (ticks >= 8) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
        setRolling(false);
      }
    }, 80);
  };

  const sum = values[0] + values[1] + values[2];
  const total = sum + 2;
  const rollOutput = `3d6+2={${values.join("+")}}(${sum})+2=${total}`;

  return (
    <div className="od-scene">
      <div className="od-glow" aria-hidden="true" />
      <div className="od-dice" role="group" aria-label="3d6 掷骰演示">
        <button
          type="button"
          className="od-die-btn od-die-btn--left"
          onClick={roll}
          aria-label="重新掷骰"
        >
          <DieFace value={values[0]} size="sm" rolling={rolling} />
        </button>
        <button
          type="button"
          className="od-die-btn od-die-btn--main"
          onClick={roll}
          aria-label="点击掷骰"
        >
          <DieFace value={values[1]} size="lg" rolling={rolling} />
        </button>
        <button
          type="button"
          className="od-die-btn od-die-btn--right"
          onClick={roll}
          aria-label="重新掷骰"
        >
          <DieFace value={values[2]} size="sm" rolling={rolling} />
        </button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        3d6+2 的结果是 {total}
      </p>
      <PosterSticker left={rollOutput} />
    </div>
  );
}

/* =====================================================================
   2. 人物卡系统：点击 +10 徽章切换 .st 说服+10 修正
   ===================================================================== */

const CHARACTER_STATS = [
  ["力量", 60],
  ["敏捷", 70],
  ["体质", 55],
  ["智力", 75],
  ["意志", 65],
  ["教育", 70],
];

export function CharacterScene() {
  const [boosted, setBoosted] = useState(true);
  const talk = boosted ? 70 : 60;

  return (
    <div className="ch-scene">
      <div className="ch-card-wrap">
        <div className="ch-card">
          <div className="ch-head">
            <span className="ch-avatar" aria-hidden="true">普</span>
            <div className="ch-title">
              <strong>普瑞赛斯</strong>
              <small>COC7 · 调查员</small>
            </div>
            <span className="ch-saved">已保存</span>
          </div>
          <div className="ch-stats">
            {CHARACTER_STATS.map(([name, value]) => (
              <div className="ch-stat" key={name}>
                <span className="ch-stat-label">{name}</span>
                <strong className="ch-stat-value">{value}</strong>
                <span className="ch-bar" aria-hidden="true">
                  <i style={{ width: `${value}%` }} />
                </span>
              </div>
            ))}
          </div>
          <div className="ch-boost">
            <button
              type="button"
              className={`ch-plus${boosted ? " is-on" : ""}`}
              onClick={() => setBoosted((value) => !value)}
              aria-pressed={boosted}
              aria-label={boosted ? "取消 .st 说服+10 修正" : "应用 .st 说服+10 修正"}
              title=".st 说服+10"
            >
              +10
            </button>
            <span className="ch-boost-name">说服</span>
            <span className="ch-boost-expr">{boosted ? "60+10" : "60"}</span>
            <strong className={`ch-boost-value${boosted ? " is-on" : ""}`}>{talk}</strong>
          </div>
        </div>
        <div className="ch-tags" aria-hidden="true">
          <span className="ch-tag">跨多群同步</span>
          <span className="ch-tag">可单独锁定</span>
        </div>
      </div>
      <PosterSticker
        left={boosted ? "> .st 说服+10" : "> .st 说服 60"}
        right={boosted ? "60+10=70" : undefined}
      />
      <p className="sr-only" role="status" aria-live="polite">
        说服当前为 {talk}
      </p>
    </div>
  );
}

/* =====================================================================
   4. Log 记录：按 logrender.dice.center（青果跑团记录着色器）设计的日志染色预览
   ===================================================================== */

const LOG_PLAYERS = [
  { id: "prophet", name: "预言家", color: "#0080ff" },
  { id: "prisc", name: "普瑞赛斯", color: "#228b22" },
  { id: "dice", name: "文明的存续", color: "#ff1493" },
];

const LOG_PREVIEW_ROWS = [
  { key: "r1", player: "prophet", head: true, text: "大家晚上好，我们开始跑团。" },
  { key: "r2", player: "prisc", head: true, text: ".log on 源石计划" },
  { key: "r3", player: "dice", head: true, text: "开始记录日志 [源石计划] (UUID: 3f0108e5-1286-45a1-bf69-28e9d7005555)" },
  { key: "r4", player: "prisc", head: true, text: ".ra 侦查 60" },
  { key: "r5", player: "dice", head: true, text: "[普瑞赛斯]进行技能[侦查:60]检定: 1D100=21/60 困难成功" },
  { key: "r6", player: "prisc", head: true, text: ".st 说服+10" },
  { key: "r7", player: "dice", head: true, text: "[普瑞赛斯]的人物卡已更新，本次录入了1条:" },
  { key: "r8", player: "dice", text: "[说服]: 60+10=70" },
];

const LOG_BBCODE = [
  "[color=#0080FF]<预言家> 大家晚上好，我们开始跑团。[/color]",
  "[color=#228B22]<普瑞赛斯> .log on 源石计划[/color]",
  "[color=#FF1493]<文明的存续> 开始记录日志 [源石计划] (UUID: 3f0108e5-1286-45a1-bf69-28e9d7005555)[/color]",
  "[color=#228B22]<普瑞赛斯> .ra 侦查 60[/color]",
  "[color=#FF1493]<文明的存续> [普瑞赛斯]进行技能[侦查:60]检定: 1D100=21/60 困难成功[/color]",
  "[color=#228B22]<普瑞赛斯> .st 说服+10[/color]",
  "[color=#FF1493]<文明的存续> [普瑞赛斯]的人物卡已更新，本次录入了1条:\n[说服]: 60+10=70[/color]",
].join("\n");

const LOG_RGL = [
  "[预言家]:大家晚上好，我们开始跑团。",
  "[文明的存续]:开始记录日志 [源石计划] (UUID: 3f0108e5-1286-45a1-bf69-28e9d7005555)",
  "[文明的存续]:[普瑞赛斯]进行技能[侦查:60]检定: 1D100=21/60 困难成功",
  "<dice>:(普瑞赛斯-侦查,100,60,21)",
  "[文明的存续]:[普瑞赛斯]的人物卡已更新，本次录入了1条:#[说服]: 60+10=70",
].join("\n");

const LOG_VIEWS = [
  { id: "preview", label: "预览染色" },
  { id: "bbcode", label: "论坛代码" },
  { id: "echo", label: "回声工坊" },
];

export function ReplayScene() {
  const [view, setView] = useState("preview");
  const activeView = LOG_VIEWS.find((item) => item.id === view) || LOG_VIEWS[0];

  return (
    <div className="lg-scene">
      <div className="lg-card">
        <div className="lg-head">
          <img className="lg-logo" src={olivosLogo} alt="" draggable="false" />
          <strong className="lg-title"><span>青果</span>跑团记录着色器</strong>
          <span className="lg-head-tag" aria-hidden="true">LOGRENDER</span>
        </div>
        <div className="lg-tabs" role="tablist" aria-label="输出视图">
          {LOG_VIEWS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`lg-tab-${item.id}`}
                aria-selected={active}
                aria-controls={`lg-panel-${item.id}`}
                className={`lg-tab${active ? " is-active" : ""}`}
                onClick={() => setView(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="lg-body">
          {view === "preview" ? (
            <div
              className="lg-preview"
              role="tabpanel"
              id="lg-panel-preview"
              aria-labelledby="lg-tab-preview"
            >
              {LOG_PREVIEW_ROWS.map((row) => {
                const player = LOG_PLAYERS.find((item) => item.id === row.player);
                return (
                  <p key={row.key} className="lg-row" style={{ color: player.color }}>
                    {row.head ? (
                      <span className="lg-name">{`<${player.name}>`}</span>
                    ) : null}
                    <span className="lg-text">{row.text}</span>
                  </p>
                );
              })}
            </div>
          ) : (
            <pre
              className="lg-code"
              role="tabpanel"
              id={`lg-panel-${view}`}
              aria-labelledby={`lg-tab-${view}`}
            >
              <code>{view === "bbcode" ? LOG_BBCODE : LOG_RGL}</code>
            </pre>
          )}
        </div>
        <div className="lg-players">
          {LOG_PLAYERS.map((player) => (
            <span key={player.id} className="lg-player">
              <i style={{ backgroundColor: player.color }} aria-hidden="true" />
              <span>{player.name}</span>
              <small>{player.color.toUpperCase()}</small>
            </span>
          ))}
        </div>
      </div>
      <PosterSticker left="青果跑团记录着色器 →" href="https://logrender.dice.center/" />
      <p className="sr-only" role="status" aria-live="polite">
        当前视图：{activeView.label}
      </p>
    </div>
  );
}

/* =====================================================================
   3. 高可定制性：可切换开关与规则模板的设置面板
   ===================================================================== */

const CUSTOM_TOGGLES = [
  ["默认自动群名片", true],
  ["人物卡自动计算", true],
  ["显示全部技能", false],
];

const CUSTOM_CHIPS = ["COC7", "COC7R", "DND5E"];

export function CustomScene() {
  const [toggles, setToggles] = useState(CUSTOM_TOGGLES.map(([, on]) => on));
  const [template, setTemplate] = useState("COC7");

  const toggle = (index) => {
    setToggles((prev) => prev.map((value, i) => (i === index ? !value : value)));
  };

  return (
    <div className="cu-scene">
      <div className="cu-panel-wrap">
        <div className="cu-panel">
          <div className="cu-head">
            <h4>核心配置</h4>
            <span className="cu-pill">设置面板</span>
          </div>
          <div className="cu-rows">
            {CUSTOM_TOGGLES.map(([label], index) => (
              <button
                type="button"
                key={label}
                className={`cu-row${toggles[index] ? " is-on" : ""}`}
                role="switch"
                aria-checked={toggles[index]}
                onClick={() => toggle(index)}
              >
                <span>{label}</span>
                <span className="cu-switch" aria-hidden="true"><i className="cu-knob" /></span>
              </button>
            ))}
          </div>
          <p className="cu-label">默认回复词模板 · strRoll</p>
          <div className="cu-code">{"[{tName}]掷骰: {tRollResult}"}</div>
          <p className="cu-label">人物卡规则模板</p>
          <div className="cu-chips" role="group" aria-label="人物卡规则模板">
            {CUSTOM_CHIPS.map((name, index) => (
              <button
                type="button"
                key={name}
                className={`cu-chip cu-chip--${index}${template === name ? " is-active" : ""}`}
                aria-pressed={template === name}
                onClick={() => setTemplate(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <p className="cu-note">回复词、牌堆与规则集均可自定义</p>
        </div>
        <span className="cu-badge" aria-hidden="true" />
      </div>
      <PosterSticker left="> .strRoll" />
      <p className="sr-only" role="status" aria-live="polite">
        当前模板 {template}
      </p>
    </div>
  );
}

/* =====================================================================
   5. 多平台适配：平台节点悬停 / 点击高亮与连线反馈
   ===================================================================== */

const STAGE_W = 640;
const STAGE_H = 540;
const HUB_X = 320;
const HUB_Y = 270;

const ANYWHERE_PLATFORMS = [
  { id: "qq", name: "QQ", color: "#12b7f5", x: 150, y: 88, size: 96, rot: -7 },
  { id: "discord", name: "Discord", color: "#5865f2", x: 512, y: 78, size: 92, rot: 8 },
  { id: "telegram", name: "Telegram", color: "#2aabee", x: 566, y: 286, size: 88, rot: 5 },
  { id: "kook", name: "KOOK", color: "#87eb00", x: 80, y: 270, size: 86, rot: -8 },
  { id: "wechat", name: "微信", color: "#07c160", x: 176, y: 470, size: 92, rot: 6 },
  { id: "dingtalk", name: "钉钉", color: "#0089ff", x: 488, y: 452, size: 88, rot: -6 },
];

/* 各平台 App 图标：品牌官方图形（白色剪影放在平台品牌色圆角方块上） */
const PLATFORM_ICONS = {
  qq: { viewBox: "0 0 24 24", d: "M21.395 15.035a40 40 0 0 0-.803-2.264l-1.079-2.695c.001-.032.014-.562.014-.836C19.526 4.632 17.351 0 12 0S4.474 4.632 4.474 9.241c0 .274.013.804.014.836l-1.08 2.695a39 39 0 0 0-.802 2.264c-1.021 3.283-.69 4.643-.438 4.673c.54.065 2.103-2.472 2.103-2.472c0 1.469.756 3.387 2.394 4.771c-.612.188-1.363.479-1.845.835c-.434.32-.379.646-.301.778c.343.578 5.883.369 7.482.189c1.6.18 7.14.389 7.483-.189c.078-.132.132-.458-.301-.778c-.483-.356-1.233-.646-1.846-.836c1.637-1.384 2.393-3.302 2.393-4.771c0 0 1.563 2.537 2.103 2.472c.251-.03.581-1.39-.438-4.673" },
  discord: { viewBox: "0 0 256 199", d: "M216.856 16.597A208.5 208.5 0 0 0 164.042 0c-2.275 4.113-4.933 9.645-6.766 14.046q-29.538-4.442-58.533 0c-1.832-4.4-4.55-9.933-6.846-14.046a207.8 207.8 0 0 0-52.855 16.638C5.618 67.147-3.443 116.4 1.087 164.956c22.169 16.555 43.653 26.612 64.775 33.193A161 161 0 0 0 79.735 175.3a136.4 136.4 0 0 1-21.846-10.632a109 109 0 0 0 5.356-4.237c42.122 19.702 87.89 19.702 129.51 0a132 132 0 0 0 5.355 4.237a136 136 0 0 1-21.886 10.653c4.006 8.02 8.638 15.67 13.873 22.848c21.142-6.58 42.646-16.637 64.815-33.213c5.316-56.288-9.08-105.09-38.056-148.36ZM85.474 135.095c-12.645 0-23.015-11.805-23.015-26.18s10.149-26.2 23.015-26.2s23.236 11.804 23.015 26.2c.02 14.375-10.148 26.18-23.015 26.18m85.051 0c-12.645 0-23.014-11.805-23.014-26.18s10.148-26.2 23.014-26.2c12.867 0 23.236 11.804 23.015 26.2c0 14.375-10.148 26.18-23.015 26.18" },
  telegram: { viewBox: "0 0 256 256", d: "M57.94 126.648q55.98-24.385 74.64-32.152c35.56-14.786 42.94-17.354 47.76-17.441c1.06-.017 3.42.245 4.96 1.49c1.28 1.05 1.64 2.47 1.82 3.467c.16.996.38 3.266.2 5.038c-1.92 20.24-10.26 69.356-14.5 92.026c-1.78 9.592-5.32 12.808-8.74 13.122c-7.44.684-13.08-4.912-20.28-9.63c-11.26-7.386-17.62-11.982-28.56-19.188c-12.64-8.328-4.44-12.906 2.76-20.386c1.88-1.958 34.64-31.748 35.26-34.45c.08-.338.16-1.598-.6-2.262c-.74-.666-1.84-.438-2.64-.258c-1.14.256-19.12 12.152-54 35.686c-5.1 3.508-9.72 5.218-13.88 5.128c-4.56-.098-13.36-2.584-19.9-4.708c-8-2.606-14.38-3.984-13.82-8.41c.28-2.304 3.46-4.662 9.52-7.072" },
  wechat: { viewBox: "0 0 24 24", d: "M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213c0 .163.13.295.29.295a.33.33 0 0 0 .167-.054l1.903-1.114a.86.86 0 0 1 .717-.098a10.2 10.2 0 0 0 2.837.403c.276 0 .543-.027.811-.05c-.857-2.578.157-4.972 1.932-6.446c1.703-1.415 3.882-1.98 5.853-1.838c-.576-3.583-4.196-6.348-8.596-6.348M5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178a1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18m5.34 2.867c-1.797-.052-3.746.512-5.28 1.786c-1.72 1.428-2.687 3.72-1.78 6.22c.942 2.453 3.666 4.229 6.884 4.229c.826 0 1.622-.12 2.361-.336a.72.72 0 0 1 .598.082l1.584.926a.3.3 0 0 0 .14.047c.134 0 .24-.111.24-.247c0-.06-.023-.12-.038-.177l-.327-1.233a.6.6 0 0 1-.023-.156a.49.49 0 0 1 .201-.398C23.024 18.48 24 16.82 24 14.98c0-3.21-2.931-5.837-6.656-6.088V8.89c-.135-.01-.27-.027-.407-.03zm-2.53 3.274c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983a.976.976 0 0 1-.969-.983c0-.542.434-.982.97-.982zm4.844 0c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983a.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982" },
  dingtalk: { viewBox: "0 0 1024 1024", d: "M573.7 252.5C422.5 197.4 201.3 96.7 201.3 96.7c-15.7-4.1-17.9 11.1-17.9 11.1c-5 61.1 33.6 160.5 53.6 182.8c19.9 22.3 319.1 113.7 319.1 113.7S326 357.9 270.5 341.9c-55.6-16-37.9 17.8-37.9 17.8c11.4 61.7 64.9 131.8 107.2 138.4c42.2 6.6 220.1 4 220.1 4s-35.5 4.1-93.2 11.9c-42.7 5.8-97 12.5-111.1 17.8c-33.1 12.5 24 62.6 24 62.6c84.7 76.8 129.7 50.5 129.7 50.5c33.3-10.7 61.4-18.5 85.2-24.2L565 743.1h84.6L603 928l205.3-271.9H700.8l22.3-38.7c.3.5.4.8.4.8S799.8 496.1 829 433.8l.6-1h-.1c5-10.8 8.6-19.7 10-25.8c17-71.3-114.5-99.4-265.8-154.5" },
};

function PlatformIcon({ id }) {
  if (id === "kook") {
    return <img className="aw-node-img" src="./icons/kook-mark.png" alt="" draggable="false" />;
  }
  const icon = PLATFORM_ICONS[id];
  if (!icon) return null;
  return (
    <svg className="aw-node-svg" viewBox={icon.viewBox} aria-hidden="true" focusable="false">
      <path fill="currentColor" d={icon.d} />
    </svg>
  );
}

function lineStyle(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;
  return {
    left: `${(midX / STAGE_W) * 100}%`,
    top: `${(midY / STAGE_H) * 100}%`,
    width: `${(length / STAGE_W) * 100}%`,
    transform: `translate(-50%, -50%) rotate(${Math.atan2(dy, dx)}deg)`,
  };
}

const HUB_CENTER = { x: HUB_X, y: HUB_Y };

export function AnywhereScene() {
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  const current = ANYWHERE_PLATFORMS.find((item) => item.id === (hovered || selected)) || null;

  return (
    <div className="aw-scene">
      <div className="aw-stage">
        {ANYWHERE_PLATFORMS.map((platform) => (
          <span
            key={`line-${platform.id}`}
            className={`aw-line${current && current.id === platform.id ? " is-active" : ""}`}
            style={lineStyle(HUB_CENTER, platform)}
            aria-hidden="true"
          />
        ))}
        <div className="aw-hub" aria-hidden="true">
          <div className="aw-hub-inner">
            <img className="aw-logo" src={olivosLogo} alt="" draggable="false" />
            <span className="aw-hub-label">{current ? `${current.name} · 已连接` : "OlivaDice"}</span>
          </div>
        </div>
        {ANYWHERE_PLATFORMS.map((platform) => (
          <button
            key={platform.id}
            type="button"
            className={`aw-node aw-node--${platform.id}${current && current.id === platform.id ? " is-active" : ""}`}
            style={{
              left: `${(platform.x / STAGE_W) * 100}%`,
              top: `${(platform.y / STAGE_H) * 100}%`,
              width: `${(platform.size / STAGE_W) * 100}%`,
              backgroundColor: platform.color,
              "--rot": `${platform.rot}deg`,
            }}
            onMouseEnter={() => setHovered(platform.id)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(platform.id)}
            onBlur={() => setHovered(null)}
            onClick={() => setSelected((prev) => (prev === platform.id ? null : platform.id))}
            aria-pressed={selected === platform.id}
            aria-label={`${platform.name} 平台`}
          >
            <span className="aw-node-icon" aria-hidden="true">
              <PlatformIcon id={platform.id} />
            </span>
          </button>
        ))}
      </div>
      <PosterSticker left="认识 OlivOS 框架 →" href="https://olivos.run/" />
    </div>
  );
}

/* =====================================================================
   6. 模块化架构：核心与模块卡片悬停 / 点击联动
   ===================================================================== */

const MODULAR_MODULES = [
  { key: "joy", title: "娱乐模块", sub: "OlivaDiceJoy", desc: "娱乐模块，提供娱乐扩展功能", color: "#cfe9f5", x: 100, y: 97, rot: -2.5 },
  { key: "log", title: "日志模块", sub: "OlivaDiceLogger", desc: "日志模块，提供跑团日志记录与导出", color: "#d5eccf", x: 100, y: 270, rot: 0 },
  { key: "story", title: "故事引擎", sub: "OlivaStoryCore", desc: "故事引擎核心模块，提供文游引擎主要功能", color: "#f1e6c4", x: 100, y: 443, rot: 2.5 },
  { key: "master", title: "大师模块", sub: "OlivaDiceMaster", desc: "大师模块，提供高级骰主管理与模块管理", color: "#e6dcf4", x: 540, y: 97, rot: 2.5 },
  { key: "webui", title: "WebUI 管理", sub: "OlivaDiceWebUI", desc: "接入 OlivOS WebUI 的青果骰管理页面", color: "#f4d9dd", x: 540, y: 270, rot: 0 },
  { key: "custom", title: "程心自定义", sub: "ChanceCustom", desc: "程心自定义，提供自定义回复及扩展功能", color: "#cfe9ee", x: 540, y: 443, rot: -2.5 },
];

export function ModularScene() {
  const [hovered, setHovered] = useState(null);
  const [pinned, setPinned] = useState(null);
  const current = MODULAR_MODULES.find((item) => item.key === (hovered || pinned)) || null;

  return (
    <div className="md-scene">
      <div className="md-stage">
        {MODULAR_MODULES.map((module) => (
          <span
            key={`line-${module.key}`}
            className={`md-line${current && current.key === module.key ? " is-active" : ""}`}
            style={lineStyle(HUB_CENTER, module)}
            aria-hidden="true"
          />
        ))}
        <div className="md-hub" aria-hidden="true">
          <div className="md-hub-inner">
            <div className="md-hub-core">
              <strong>CORE</strong>
              <small>OlivaDiceCore</small>
            </div>
          </div>
        </div>
        {MODULAR_MODULES.map((module) => {
          const active = Boolean(current && current.key === module.key);
          return (
            <button
              key={module.key}
              type="button"
              className={`md-module${active ? " is-active" : ""}`}
              style={{
                left: `${(module.x / STAGE_W) * 100}%`,
                top: `${(module.y / STAGE_H) * 100}%`,
                "--mod-bg": module.color,
                "--rot": `${module.rot}deg`,
              }}
              onMouseEnter={() => setHovered(module.key)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(module.key)}
              onBlur={() => setHovered(null)}
              onClick={() => setPinned((prev) => (prev === module.key ? null : module.key))}
              aria-pressed={pinned === module.key}
            >
              <span className="md-mod-icon" aria-hidden="true" />
              <span className="md-mod-text">
                <strong>{module.title}</strong>
                <small>{module.sub}</small>
              </span>
            </button>
          );
        })}
      </div>
      <p className="md-info" aria-live="polite">
        {current ? (
          <>
            <strong>{current.title} · {current.sub}</strong>
            <span>{current.desc}</span>
          </>
        ) : (
          <>
            <strong>OlivaDiceCore · 核心模块</strong>
            <span>OneDice 掷骰 · 人物卡引擎 · 配置符号表 · 用户记录引擎 · 子模块挂载点</span>
          </>
        )}
      </p>
      <PosterSticker
        left="认识 OlivaDice 组合包 →"
        href="https://plugins.olivos.run/#/bundle/olivadice-standard"
      />
    </div>
  );
}

export const SCENES = {
  "feature-1": OneDiceScene,
  "feature-2": CharacterScene,
  "feature-3": CustomScene,
  "feature-4": ReplayScene,
  "feature-5": AnywhereScene,
  "feature-6": ModularScene,
};
