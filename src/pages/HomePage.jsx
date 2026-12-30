import Hero from "../components/Hero.jsx";
import useHeroSnap from "../hooks/useHeroSnap.js";
import Stats from "../components/Stats.jsx";
import QuickLinks from "../components/QuickLinks.jsx";
import Features from "../components/Features.jsx";
import Commands from "../components/Commands.jsx";
import TrySection from "../components/TrySection.jsx";
import Resources from "../components/Resources.jsx";
import About from "../components/About.jsx";

/**
 * 主页：首屏（Hero）+ 第二视图（数据栏、快捷链接、核心能力、指令示例、
 * 在线试用、相关资源、关于项目）。
 */
export default function HomePage({ snapshot, platform, proxyContext }) {
  // 首屏 ↔ 第二视图的整屏滑动逻辑（与 OlivOS 主页一致）
  useHeroSnap();

  return (
    <>
      <Hero snapshot={snapshot} platform={platform} proxyContext={proxyContext} />
      <div className="home-rest">
        <div className="container">
          <Stats />
          <QuickLinks />
          <Features />
          <Commands />
          <TrySection />
          <Resources />
          <About />
        </div>
      </div>
    </>
  );
}
