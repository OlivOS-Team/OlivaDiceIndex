import SectionHead from "./SectionHead.jsx";
import Icon from "./Icons.jsx";
import useReveal from "../hooks/useReveal.js";
import useTilt from "../hooks/useTilt.js";
import { ABOUT } from "../data/content.js";

function AboutCard({ item, index }) {
  const tiltRef = useTilt({ max: 10, scale: 1.02 });
  const [revealRef, revealed] = useReveal({ threshold: 0.12 });
  const setRef = (element) => {
    tiltRef.current = element;
    revealRef.current = element;
  };
  return (
    <a
      ref={setRef}
      className={`plugin-card link-card about-card tilt reveal${revealed ? " is-revealed" : ""}`}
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

export default function About() {
  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <SectionHead
        id="about-title"
        title="关于项目"
        description="OlivaDice 由仑质和他所领导的 OlivOS Team 创建并维护，众多贡献者共同参与开发。项目全栈开源，欢迎加入社区。"
      />
      <div className="card-grid">
        {ABOUT.map((item, index) => (
          <AboutCard key={item.href} item={item} index={index} />
        ))}
      </div>
    </section>
  );
}
