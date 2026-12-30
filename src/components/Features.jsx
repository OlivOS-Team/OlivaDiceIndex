import { useEffect, useRef, useState } from "react";
import useReveal from "../hooks/useReveal.js";
import { FEATURES } from "../data/content.js";
import { SCENES } from "./PosterScenes.jsx";

/**
 * 核心能力：按宣传画排版与样式构建的全屏交互式展示（自由滚动）。
 * 背景为一整块随滚动持续存在的动态画布（极光、粒子、旋转几何、随当前屏移动的光晕），
 * 六屏内容浮在其上，连续过渡而不是一屏一张静态背景。
 */
const BACKDROP_MOODS = [
  { ax: "72%", ay: "40%", bx: "92%", by: "78%" },
  { ax: "28%", ay: "46%", bx: "8%", by: "72%" },
  { ax: "76%", ay: "42%", bx: "94%", by: "80%" },
  { ax: "32%", ay: "50%", bx: "8%", by: "84%" },
  { ax: "70%", ay: "42%", bx: "92%", by: "76%" },
  { ax: "24%", ay: "46%", bx: "6%", by: "82%" },
];

const BACKDROP_PARTICLES = Array.from({ length: 22 }, (_, index) => {
  const seed = (index * 2654435761) % 1000;
  const rand = (offset) => ((seed * (offset + 5)) % 997) / 997;
  return {
    left: 3 + rand(1) * 94,
    size: 2 + Math.round(rand(2) * 4),
    duration: 18 + Math.round(rand(3) * 20),
    delay: Math.round(rand(4) * 28),
    opacity: 0.18 + rand(5) * 0.45,
    drift: Math.round((rand(6) - 0.5) * 90),
  };
});

function FeaturesBackdrop({ active, backdropRef }) {
  const mood = BACKDROP_MOODS[active] || BACKDROP_MOODS[0];
  const side = active % 2 === 1 ? "left" : "right";
  return (
    <div
      ref={backdropRef}
      className="features-backdrop"
      data-side={side}
      aria-hidden="true"
      style={{
        "--glow-a-x": mood.ax,
        "--glow-a-y": mood.ay,
        "--glow-b-x": mood.bx,
        "--glow-b-y": mood.by,
      }}
    >
      <div className="fb-aurora" />
      <div className="fb-dots" />
      <div className="fb-beam" />
      <div className="fb-hex fb-hex--1" />
      <div className="fb-hex fb-hex--2" />
      <div className="fb-ring fb-ring--1" />
      <div className="fb-ring fb-ring--2" />
      <div className="fb-glow fb-glow--a" />
      <div className="fb-glow fb-glow--b" />
      <div className="fb-particles">
        {BACKDROP_PARTICLES.map((particle, index) => (
          <span
            key={index}
            className="fb-particle"
            style={{
              left: `${particle.left}%`,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              opacity: particle.opacity,
              animationDuration: `${particle.duration}s`,
              animationDelay: `-${particle.delay}s`,
              "--drift": `${particle.drift}px`,
            }}
          />
        ))}
      </div>
      <span className="fb-spark fb-spark--1" />
      <span className="fb-spark fb-spark--2" />
      <span className="fb-spark fb-spark--3" />
    </div>
  );
}

function PosterCopy({ feature }) {
  return (
    <div className="poster-copy">
      <h3
        id={`${feature.id}-title`}
        className="poster-wordmark"
        data-text={feature.word}
        style={{ "--word-size": feature.wordSize }}
      >
        {feature.word}
      </h3>
      <p className="poster-slogan">
        <span className="poster-slogan-line">{feature.slogan[0]}</span>
        <span className="poster-slogan-line">
          {feature.slogan[1].map(([text, accent], index) =>
            accent ? (
              <span className="poster-accent" key={index}>{text}</span>
            ) : (
              <span key={index}>{text}</span>
            )
          )}
          <span className="poster-period" aria-hidden="true" />
        </span>
      </p>
      <p className="poster-points">{feature.desc}</p>
    </div>
  );
}

function FeaturePanel({ feature, index }) {
  const [ref, revealed] = useReveal({ threshold: 0.2 });
  const Scene = SCENES[feature.id];
  const flipped = index % 2 === 1;
  return (
    <article
      ref={ref}
      data-index={index}
      className={`feature-panel feature-panel--${feature.id}${flipped ? " is-flipped" : ""}${revealed ? " is-revealed" : ""}`}
      aria-labelledby={`${feature.id}-title`}
    >
      <div className="poster-layout">
        <PosterCopy feature={feature} />
        <div className="poster-visual">
          <Scene feature={feature} />
        </div>
      </div>
    </article>
  );
}

export default function Features() {
  const blockRef = useRef(null);
  const backdropRef = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const block = blockRef.current;
    if (!block || typeof IntersectionObserver === "undefined") return undefined;
    const panels = Array.from(block.querySelectorAll(".feature-panel"));
    if (!panels.length) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = Number(entry.target.getAttribute("data-index"));
            if (!Number.isNaN(index)) setActive(index);
          }
        });
      },
      { threshold: 0.55 }
    );
    panels.forEach((panel) => observer.observe(panel));
    return () => observer.disconnect();
  }, []);

  // 背景固定在视口中，仅使用 clip-path 按特性区块与可视视口的交集做遮罩，
  // 避免随滚动被上下顶走（进入 / 离开区块时表现为平滑揭幕与遮挡）
  useEffect(() => {
    const block = blockRef.current;
    const backdrop = backdropRef.current;
    if (!block || !backdrop) return undefined;
    let frame = 0;
    let lastTop = NaN;
    let lastBottom = NaN;
    let lastVisible = null;
    const update = () => {
      frame = 0;
      const rect = block.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const height = backdrop.clientHeight || vh;
      const visibleTop = Math.max(0, rect.top);
      const visibleBottom = Math.min(vh, rect.bottom);
      const visible = rect.bottom > 0 && rect.top < vh && visibleBottom > visibleTop;
      if (!visible) {
        if (lastVisible !== false) {
          backdrop.style.visibility = "hidden";
          lastVisible = false;
        }
        return;
      }
      if (lastVisible !== true) {
        backdrop.style.visibility = "visible";
        lastVisible = true;
      }
      const top = Math.min(height, visibleTop);
      const bottom = Math.max(0, height - Math.min(height, visibleBottom));
      if (top !== lastTop || bottom !== lastBottom) {
        backdrop.style.clipPath = `inset(${top.toFixed(2)}px 0px ${bottom.toFixed(2)}px 0px)`;
        lastTop = top;
        lastBottom = bottom;
      }
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", onScroll);
    }
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", onScroll);
      }
    };
  }, []);

  return (
    <section id="features" className="features-block" aria-label="核心能力" ref={blockRef}>
      <FeaturesBackdrop active={active} backdropRef={backdropRef} />
      <div className="features">
        {FEATURES.map((feature, index) => (
          <FeaturePanel key={feature.id} feature={feature} index={index} />
        ))}
      </div>
    </section>
  );
}
