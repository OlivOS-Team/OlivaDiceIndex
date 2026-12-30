import SectionHead from "./SectionHead.jsx";
import Icon from "./Icons.jsx";
import useReveal from "../hooks/useReveal.js";
import useTilt from "../hooks/useTilt.js";
import { RESOURCES } from "../data/content.js";

function ResourceCard({ item, index }) {
  const tiltRef = useTilt({ max: 10, scale: 1.02 });
  const [revealRef, revealed] = useReveal({ threshold: 0.12 });
  const setRef = (element) => {
    tiltRef.current = element;
    revealRef.current = element;
  };
  return (
    <a
      ref={setRef}
      className={`plugin-card link-card tilt reveal${revealed ? " is-revealed" : ""}`}
      style={{ "--reveal-delay": `${(index % 3) * 70}ms` }}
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
  );
}

export default function Resources() {
  return (
    <section id="resources" className="section" aria-labelledby="resources-title">
      <SectionHead
        id="resources-title"
        title="相关资源"
        description="使用文档、社区论坛与源码仓库，都在这里。"
      />
      <div className="card-grid">
        {RESOURCES.map((item, index) => (
          <ResourceCard key={item.href} item={item} index={index} />
        ))}
      </div>
    </section>
  );
}
