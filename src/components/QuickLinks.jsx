import useReveal from "../hooks/useReveal.js";
import Icon from "./Icons.jsx";
import { QUICK_LINKS } from "../data/content.js";

/** 居中一排快捷入口按钮（OlivOS 主页同款）。 */
export default function QuickLinks() {
  const [ref, visible] = useReveal({ threshold: 0.25 });
  return (
    <section
      ref={ref}
      className={`quick-links-section${visible ? " is-revealed" : ""}`}
      aria-label="快速链接"
    >
      <div className="quick-links">
        {QUICK_LINKS.map((link, index) => (
          <a
            key={link.href}
            className="btn btn-lg quick-link"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            style={{ "--i": index }}
          >
            <Icon name={link.icon} size={18} />
            <span>{link.label}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
