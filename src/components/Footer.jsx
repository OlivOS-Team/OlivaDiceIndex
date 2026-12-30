import { FOOTER_LINKS } from "../data/content.js";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-info">
          <p className="footer-brand">OlivaDice 青果核心</p>
          <p className="muted small">
            全栈开源，永久免费 · 为 TRPG 玩家提供稳定、高效、跨平台的掷骰体验
          </p>
          <p className="muted small">
            代码以{" "}
            <a
              href="https://www.gnu.org/licenses/agpl-3.0.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              AGPL-3.0
            </a>{" "}
            协议开源 · OlivOS Team
          </p>
        </div>
        <nav className="footer-links" aria-label="页脚链接">
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
