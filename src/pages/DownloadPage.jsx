import Icon from "../components/Icons.jsx";
import DownloadCard from "../components/DownloadCard.jsx";
import { osLabel } from "../lib/platform.js";

/**
 * 下载页（#/download）：完整版本与平台选择。
 * 参考 OlivOS 主页的下载设计：两张下载卡（懒人包 / 核心模块）、平台自动识别、
 * 全部平台资产列表，以及自动测速/手动可选的下载线路。
 */

const ALT_CHANNELS = [
  {
    href: "https://plugins.olivos.run/#/bundle/olivadice-standard",
    icon: "package",
    title: "OlivaDice 组合包",
    meta: "plugins.olivos.run",
    summary: "已有 OlivOS？前往插件市场打开 OlivaDice 标准组合包详情页，一键安装核心与常用模块。",
  },
  {
    href: "https://olivos.run/",
    icon: "home",
    title: "下载 OlivOS",
    meta: "olivos.run",
    summary: "还没有 OlivOS？先前往 OlivOS 主页直接下载并安装，再从 OlivOS 内部的插件市场安装 OlivaDice 组合包。",
  },
  {
    href: "https://hub.docker.com/r/olivosteam/olivadice",
    icon: "container",
    title: "OlivaDice Docker",
    meta: "hub.docker.com/r/olivosteam/olivadice",
    summary: "通过 Docker 镜像快速部署 OlivaDice 青果骰。",
  },
];

function platformSummary(platform) {
  const os = osLabel(platform?.os || "unknown");
  const arch = platform?.arch && platform.arch !== "unknown" ? ` ${platform.arch}` : "";
  return `${os}${arch}`;
}

export default function DownloadPage({ snapshot, platform, proxyContext }) {
  return (
    <div className="download-page">
      <section className="page-head" aria-labelledby="download-title">
        <div>
          <h1 id="download-title">下载 OlivaDice</h1>
          <p>
            当前系统识别为 <strong>{platformSummary(platform)}</strong>
            ，首页与下方的下载按钮会自动匹配适合你的版本；也可以在下方选择其他平台。已有 OlivOS？在插件市场的 OlivaDice 组合包详情页即可安装。
          </p>
        </div>
      </section>

      <div className="download-grid">
        <DownloadCard
          productId="olivadice"
          snapshot={snapshot}
          platform={platform}
          proxyContext={proxyContext}
        />
      </div>

      <section className="download-alt" aria-labelledby="download-alt-title">
        <h2 id="download-alt-title" className="download-alt-title">
          获取与安装
        </h2>
        <div className="card-grid">
          {ALT_CHANNELS.map((item) => (
            <a
              key={item.href}
              className="plugin-card link-card"
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <div className="card-head">
                <h3 className="card-title">{item.title}</h3>
                <span className="link-card-icon">
                  <Icon name={item.icon} size={18} />
                </span>
              </div>
              <p className="card-meta">{item.meta}</p>
              <p className="card-summary">{item.summary}</p>
              <span className="sr-only">（在新标签页打开）</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
