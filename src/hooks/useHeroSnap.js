import { useLayoutEffect } from "react";

/**
 * 首屏 ↔ 第二视图的整屏滑动逻辑（与 OlivOS 主页 HomePage 一致）：
 * - 所有分辨率下首屏均锁定一屏高度（见 Hero.jsx 的 --hero-scale 自适应缩放）；
 * - 滚轮直接翻一屏：向下从首屏翻到第二视图，向上从第二视图翻回首屏；
 * - 触摸 / 滚动条 / 键盘滚动停止后，若停在首屏与第二视图之间则吸附到最近端点。
 */
function snapTargetY(restEl) {
  const header = document.querySelector(".site-header");
  const headerH = header ? header.offsetHeight : 0;
  const top = restEl.getBoundingClientRect().top + window.scrollY - headerH;
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  return Math.max(0, Math.min(top, max));
}

export default function useHeroSnap() {
  useLayoutEffect(() => {
    const rest = document.querySelector(".home-rest");
    if (!rest) return undefined;

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let animatingUntil = 0;
    let settleTimer = 0;

    const scrollTo = (top) => {
      animatingUntil = performance.now() + 800;
      window.scrollTo({ top, behavior: prefersReduced ? "auto" : "smooth" });
    };

    const onWheel = (event) => {
      if (event.ctrlKey || event.metaKey || event.deltaY === 0) return;
      if (performance.now() < animatingUntil) {
        event.preventDefault();
        return;
      }
      const snapY = snapTargetY(rest);
      if (snapY <= 1) return;
      const y = window.scrollY;
      const goingDown = event.deltaY > 0;
      if (goingDown && y < snapY - 1) {
        event.preventDefault();
        scrollTo(snapY);
      } else if (!goingDown && y > 1 && y <= snapY + 1) {
        event.preventDefault();
        scrollTo(0);
      }
    };

    const settle = () => {
      if (performance.now() < animatingUntil) return;
      const snapY = snapTargetY(rest);
      if (snapY <= 1) return;
      const y = window.scrollY;
      if (y > 1 && y < snapY - 1) {
        scrollTo(y < snapY / 2 ? 0 : snapY);
      }
    };

    const onScroll = () => {
      if (performance.now() < animatingUntil) return;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, 140);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(settleTimer);
    };
  }, []);
}
