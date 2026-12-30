import { useLayoutEffect, useRef } from "react";
import Icon from "./Icons.jsx";
import DiceCube from "./DiceCube.jsx";
import ChatDemo from "./ChatDemo.jsx";
import { handleFxClick } from "../lib/fx.js";
import { osLabel } from "../lib/platform.js";
import {
  getRelease,
  resolveReleaseTargets,
  pickPrimaryTarget,
  formatBytes,
} from "../lib/releases.js";
import { resolveRoute } from "../lib/mirrors.js";

const DICE_D1_FACES = { front: 1, back: 6, right: 3, left: 4, top: 5, bottom: 2 };
const DICE_D2_FACES = { front: 6, back: 1, right: 4, left: 3, top: 2, bottom: 5 };

const BUNDLE_URL = "https://plugins.olivos.run/#/bundle/olivadice-standard";
const OLIVOS_HOME_URL = "https://olivos.run/";
const RELEASE_LATEST_URL = "https://github.com/OlivOS-Team/OlivaDiceCore/releases/latest";

const HERO_QUICK_LINKS = [
  { href: "https://wiki.dice.center", label: "前往文档" },
  { href: "http://chat.olivos.run/?OlivaDice", label: "立即试用" },
  { href: "https://forum.olivos.run", label: "访问论坛" },
];

const HERO_LINKS = [
  { type: "product", id: "olivadice", title: "下载 OlivaDice 懒人包", icon: "download" },
  {
    href: BUNDLE_URL,
    title: "OlivaDice 组合包",
    detail: "plugins.olivos.run · 标准组合包",
    icon: "package",
    external: true,
  },
  {
    href: OLIVOS_HOME_URL,
    title: "OlivOS 主页",
    detail: "olivos.run · 青果核心交互栈",
    icon: "home",
    external: true,
  },
];

/** 按当前平台解析首页主下载按钮（参考 OlivOS 主页 Hero 下载按钮）。 */
function resolveHeroDownload(productId, snapshot, platform, proxyContext) {
  const release = getRelease(snapshot, productId, "stable");
  if (!release) return null;
  const resolved = resolveReleaseTargets(productId, release);
  const { target, isFallback } = pickPrimaryTarget(productId, resolved, platform);
  if (!target) return null;
  const useDownloadPage = productId === "olivadice" && isFallback;
  return {
    release,
    target,
    isFallback,
    useDownloadPage,
    href: useDownloadPage
      ? "#/download"
      : resolveRoute(target.asset.url, proxyContext).url,
  };
}

function HeroShowcase() {
  return (
    <div className="hero-showcase" role="group" aria-label="掷骰演示">
      <DiceCube variant="d1" faces={DICE_D1_FACES} />
      <DiceCube variant="d2" faces={DICE_D2_FACES} />
      <ChatDemo />
    </div>
  );
}

export default function Hero({ snapshot, platform, proxyContext }) {
  const screenRef = useRef(null);
  const scaleRef = useRef(null);

  // 自适应缩放：把首屏内容缩放到刚好放进一屏（大屏不放大，scale 上限 1）
  useLayoutEffect(() => {
    const screen = screenRef.current;
    const content = scaleRef.current;
    if (!screen || !content) return undefined;

    const fit = () => {
      const header = document.querySelector(".site-header");
      const headerH = header ? header.offsetHeight : 0;
      const screenStyle = window.getComputedStyle(screen);
      const padY =
        (parseFloat(screenStyle.paddingTop) || 0) +
        (parseFloat(screenStyle.paddingBottom) || 0);
      const avail = Math.max(0, window.innerHeight - headerH - padY);
      // 用带亚像素精度的渲染高度（除以当前缩放）计算基础自然高度，再扣掉已分配的
      // --hero-spread（标题与主区之间的组间距）。不用 offsetHeight 的整数取整值，避免
      // 取整误差让 spread 在相邻值之间反复微调（曾导致窄屏下按钮持续抖动）。
      const spreadNow = parseFloat(screen.style.getPropertyValue("--hero-spread")) || 0;
      const currentScale = parseFloat(screen.style.getPropertyValue("--hero-scale")) || 1;
      const layoutHeight = content.getBoundingClientRect().height / currentScale;
      const natural = layoutHeight - spreadNow;
      if (!avail || !natural) return;

      if (natural <= avail) {
        // 有富余高度时，把其中约 4 成（最多 72px）补给标题与主区之间的组间距，
        // 大屏下元素摆得更开，余下高度由居中留白均分
        const spare = avail - natural;
        const spread = Math.max(0, Math.min(72, spare * 0.45));
        const spreadValue = `${spread.toFixed(1)}px`;
        if (screen.style.getPropertyValue("--hero-spread") !== spreadValue) {
          screen.style.setProperty("--hero-spread", spreadValue);
        }
        if (screen.style.getPropertyValue("--hero-scale") !== "1") {
          screen.style.setProperty("--hero-scale", "1");
        }
        return;
      }

      if (spreadNow !== 0) {
        screen.style.setProperty("--hero-spread", "0px");
      }
      const scale = Math.min(1, Math.max(0.3, avail / natural));
      const next = scale.toFixed(4);
      if (screen.style.getPropertyValue("--hero-scale") !== next) {
        screen.style.setProperty("--hero-scale", next);
      }
    };

    fit();
    // 首帧布局 / 视口高度尚未稳定时可能量到瞬时尺寸，短时轮询 + 事件兜底
    const raf = window.requestAnimationFrame(fit);
    const lateTimer = window.setTimeout(fit, 300);
    const pollTimer = window.setInterval(fit, 200);
    const stopPollTimer = window.setTimeout(() => window.clearInterval(pollTimer), 15000);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    if (observer) {
      observer.observe(screen);
      observer.observe(content);
    }
    window.addEventListener("resize", fit);
    window.addEventListener("load", fit);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", fit);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fit).catch(() => {});
    }
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(lateTimer);
      window.clearInterval(pollTimer);
      window.clearTimeout(stopPollTimer);
      if (observer) observer.disconnect();
      window.removeEventListener("resize", fit);
      window.removeEventListener("load", fit);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", fit);
      }
    };
  }, []);

  return (
    <section className="hero-screen" id="hero" ref={screenRef} aria-label="首屏">
      <div className="hero-scale" ref={scaleRef}>
        <div className="container">
          <div className="hero" aria-labelledby="hero-title">
            <p className="hero-eyebrow">
              <span>WITNESS UNION</span>
              <span className="hero-eyebrow-dot" aria-hidden="true">·</span>
              <span>见证联合</span>
            </p>
            <h1 id="hero-title" className="hero-title">OlivaDice</h1>
            <p className="hero-subtitle">青果 TRPG 掷骰核心</p>
            <p className="hero-lead">
              OlivaDice 青果跑团核心机器人，采用 onedice 技术，基于 OlivOS 构建。为 TRPG 玩家提供稳定、高效、跨平台（支持QQ、KOOK、Discord等）的掷骰体验。在国内及部分海外地区的线上TRPG玩家中广受欢迎。
            </p>

            <div className="hero-main">
              <div className="hero-side">
                <div className="hero-downloads" role="group" aria-label="下载 OlivaDice">
                  {HERO_LINKS.map((link, index) => {
                    const info =
                      link.type === "product"
                        ? resolveHeroDownload(link.id, snapshot, platform, proxyContext)
                        : null;
                    if (link.type === "product" && !info) return null;
                    const { release, target, useDownloadPage, href } = info || {};
                    const title =
                      link.type === "product"
                        ? useDownloadPage
                          ? "选择平台下载"
                          : link.title
                        : link.title;
                    const detail =
                      link.type === "product"
                        ? useDownloadPage
                          ? `${osLabel(platform.os)} · 前往下载页选择 Windows / Linux 版本`
                          : `${target.label} · v${release.version} · ${formatBytes(target.asset.size)}${
                              link.id === "olivadice" && target.detail ? ` · ${target.detail}` : ""
                            }`
                        : link.detail;
                    const linkHref = link.type === "product" ? href : link.href;
                    const external = link.type === "product" ? !useDownloadPage : link.external;
                    return (
                      <div
                        className="hero-action-wrap hero-dl-wrap"
                        key={link.type === "product" ? link.id : link.href}
                        style={{ "--i": index }}
                      >
                        <a
                          className="hero-dl-btn hero-dl-btn--hero"
                          href={linkHref}
                          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          onClick={handleFxClick}
                          title={link.type === "product" && !useDownloadPage ? linkHref : detail}
                        >
                          <span className="hero-dl-icon" aria-hidden="true">
                            <Icon name={link.icon} size={22} />
                          </span>
                          <span className="hero-dl-text">
                            <strong>{title}</strong>
                            <small>{detail}</small>
                          </span>
                          {external ? (
                            <span className="sr-only">（在新标签页打开）</span>
                          ) : null}
                        </a>
                      </div>
                    );
                  })}
                </div>
                <div className="hero-dl-more">
                  <a className="section-button" href="#/download">
                    <span>更多版本</span>
                    <span aria-hidden="true">→</span>
                  </a>
                </div>
                <div className="hero-quick-links" role="group" aria-label="更多入口">
                  {HERO_QUICK_LINKS.map((link) => (
                    <a
                      key={link.href}
                      className="section-button"
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>{link.label}</span>
                      <span aria-hidden="true">→</span>
                      <span className="sr-only">（在新标签页打开）</span>
                    </a>
                  ))}
                </div>
              </div>
              <HeroShowcase />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
