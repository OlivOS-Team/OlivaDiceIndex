import SectionHead from "./SectionHead.jsx";
import Icon from "./Icons.jsx";
import useReveal from "../hooks/useReveal.js";
import { handleFxClick } from "../lib/fx.js";

/** 在线试用：演示房间入口卡片（保留光斑、扫光与点击爆发粒子）。 */
export default function TrySection() {
  const [cardRef, visible] = useReveal({ threshold: 0.2 });
  return (
    <section id="try" className="section" aria-labelledby="try-title">
      <SectionHead
        id="try-title"
        title="在线试用"
        description="无需安装，无需部署，直接在浏览器里和骰子对话。"
      />
      <a
        ref={cardRef}
        href="http://chat.olivos.run/?OlivaDice"
        className={`try-card reveal-block${visible ? " is-revealed" : ""}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleFxClick}
      >
        <div className="try-card-inner">
          <div className="try-icon" aria-hidden="true">
            <Icon name="chat" size={32} strokeWidth={1.6} />
          </div>
          <div className="try-content">
            <h3>进入 OlivaDice 演示房间</h3>
            <div className="try-actions">
              <span className="try-btn">
                新标签页打开
                <Icon name="arrowRight" size={14} />
              </span>
              <span className="try-url">chat.olivos.run/?OlivaDice</span>
            </div>
          </div>
        </div>
        <span className="sr-only">（在新标签页打开）</span>
      </a>
    </section>
  );
}
