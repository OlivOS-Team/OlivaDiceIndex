import { useEffect, useRef } from "react";

/**
 * 全局特效层：
 * - AmbientBackground：极光光斑 + 上浮粒子（与 OlivOS 主页 / 插件市场同一套视觉语言）
 * - ScrollProgress：顶部渐变进度条
 * - CursorGlow：光标光晕与光标点（桌面端 hover 设备）
 * - PageScrollbar：自定义页面滚动条（参考 OlivOSPluginHub）
 * 全部为装饰元素，aria-hidden。
 */

const PARTICLE_TINTS = ["", "tint-blue", "tint-cyan", "tint-violet"];

// 模块加载时生成一次，避免每次渲染粒子位置跳动
const PARTICLES = Array.from({ length: 16 }, (_, index) => {
  const seed = (index * 2654435761) % 1000;
  const rand = (offset) => ((seed * (offset + 7)) % 997) / 997;
  return {
    left: 4 + rand(1) * 92,
    size: 3 + Math.round(rand(2) * 5),
    duration: 16 + Math.round(rand(3) * 18),
    delay: Math.round(rand(4) * 30),
    opacity: 0.35 + rand(5) * 0.5,
    tint: PARTICLE_TINTS[index % PARTICLE_TINTS.length],
  };
});

export function AmbientBackground() {
  return (
    <>
      <div className="ambient-aurora" aria-hidden="true" />
      <div className="ambient-particles" aria-hidden="true">
        {PARTICLES.map((particle, index) => (
          <span
            key={index}
            className={`ambient-particle ${particle.tint}`.trim()}
            style={{
              left: `${particle.left}%`,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              opacity: particle.opacity,
              animationDuration: `${particle.duration}s`,
              animationDelay: `-${particle.delay}s`,
            }}
          />
        ))}
      </div>
    </>
  );
}

export function ScrollProgress() {
  const barRef = useRef(null);
  const frameRef = useRef(0);

  useEffect(() => {
    const update = () => {
      frameRef.current = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const value = max > 0 ? window.scrollY / max : 0;
      const bar = barRef.current;
      if (bar) bar.style.width = `${Math.min(1, Math.max(0, value)) * 100}%`;
    };
    const onScroll = () => {
      if (!frameRef.current) frameRef.current = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return <div ref={barRef} className="progress-bar" aria-hidden="true" />;
}

export function CursorGlow() {
  const glowRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover)").matches;
    if (reduceMotion || !canHover) return undefined;
    const glow = glowRef.current;
    const dot = dotRef.current;
    if (!glow) return undefined;

    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let cx = tx;
    let cy = ty;
    let dx = tx;
    let dy = ty;
    let visible = false;
    let rafId = null;

    const loop = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      glow.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      if (dot) dot.style.transform = `translate3d(${dx}px,${dy}px,0)`;
      if (Math.abs(tx - cx) < 0.3 && Math.abs(ty - cy) < 0.3) {
        cx = tx;
        cy = ty;
        glow.style.transform = `translate3d(${cx}px,${cy}px,0)`;
        rafId = null;
        return;
      }
      rafId = window.requestAnimationFrame(loop);
    };
    const wake = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(loop);
    };
    const onMove = (event) => {
      tx = event.clientX;
      ty = event.clientY;
      dx = event.clientX;
      dy = event.clientY;
      if (!visible) {
        visible = true;
        glow.style.opacity = "1";
        if (dot) dot.style.opacity = "1";
      }
      wake();
    };
    const onLeave = () => {
      visible = false;
      glow.style.opacity = "0";
      if (dot) dot.style.opacity = "0";
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      glow.style.opacity = "0";
      if (dot) dot.style.opacity = "0";
    };
  }, []);

  return (
    <>
      <div className="cursor-glow" ref={glowRef} aria-hidden="true" />
      <div className="cursor-dot" ref={dotRef} aria-hidden="true" />
    </>
  );
}

export function PageScrollbar() {
  const trackRef = useRef(null);
  const thumbRef = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return undefined;

    let frame = 0;
    let hideTimer = 0;
    let near = false;
    let thumbHeight = 0;
    let endDrag = null;

    const update = () => {
      frame = 0;
      const scrollHeight = root.scrollHeight;
      const clientHeight = window.innerHeight;
      if (scrollHeight <= clientHeight + 1) {
        root.classList.remove("is-scrolling", "is-near", "is-dragging");
        return;
      }
      const trackHeight = track.clientHeight || clientHeight;
      thumbHeight = Math.max(36, Math.round((clientHeight / scrollHeight) * trackHeight));
      const maxTop = Math.max(0, trackHeight - thumbHeight);
      const maxScroll = Math.max(1, scrollHeight - clientHeight);
      const scrollTop = window.pageYOffset || root.scrollTop;
      const top = Math.min(1, Math.max(0, scrollTop / maxScroll)) * maxTop;
      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translate3d(0, ${top}px, 0)`;
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    const showScrolling = () => {
      root.classList.add("is-scrolling");
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => root.classList.remove("is-scrolling"), 900);
    };

    const onScroll = () => {
      schedule();
      showScrolling();
    };
    const onResize = () => schedule();
    const onPointerMove = (event) => {
      if (event.pointerType === "touch") return;
      const isNear = window.innerWidth - event.clientX <= 96;
      if (isNear !== near) {
        near = isNear;
        root.classList.toggle("is-near", near);
        schedule();
      }
    };
    const onPointerLeave = () => {
      near = false;
      root.classList.remove("is-near");
    };
    const onTrackPointerDown = (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const scrollHeight = root.scrollHeight;
      const clientHeight = window.innerHeight;
      const maxScroll = Math.max(1, scrollHeight - clientHeight);
      if (maxScroll <= 1) return;
      const trackHeight = track.clientHeight || clientHeight;
      const thumbHeightNow = thumb.getBoundingClientRect().height || thumbHeight || 36;
      const maxTop = Math.max(1, trackHeight - thumbHeightNow);
      const rect = track.getBoundingClientRect();
      const pointerY = event.clientY - rect.top;
      const scrollTop = window.pageYOffset || root.scrollTop;
      const currentTop = (scrollTop / maxScroll) * maxTop;
      let dragOffset = pointerY - currentTop;
      const clickingThumb = dragOffset >= 0 && dragOffset <= thumbHeightNow;
      // 页面全局启用 scroll-behavior: smooth，拖动期间临时关闭避免滚动延迟追赶
      const previousScrollBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      if (!clickingThumb) {
        dragOffset = thumbHeightNow / 2;
        const ratio = Math.max(0, Math.min(1, (pointerY - dragOffset) / maxTop));
        window.scrollTo(0, ratio * maxScroll);
      }
      root.classList.add("is-dragging");
      event.preventDefault();
      try {
        track.setPointerCapture(event.pointerId);
      } catch (_error) {
        // 忽略指针捕获失败
      }
      const onMove = (moveEvent) => {
        const y = moveEvent.clientY - rect.top;
        const moveRatio = Math.max(0, Math.min(1, (y - dragOffset) / maxTop));
        window.scrollTo(0, moveRatio * maxScroll);
      };
      const onUp = (upEvent) => {
        root.style.scrollBehavior = previousScrollBehavior;
        root.classList.remove("is-dragging");
        try {
          track.releasePointerCapture(upEvent.pointerId);
        } catch (_error) {
          // 忽略
        }
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointercancel", onUp);
        endDrag = null;
        schedule();
      };
      endDrag = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointercancel", onUp);
        root.style.scrollBehavior = previousScrollBehavior;
        root.classList.remove("is-dragging");
      };
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onUp);
    };

    let resizeObserver = null;
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(() => schedule());
      resizeObserver.observe(document.body);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerleave", onPointerLeave);
    track.addEventListener("pointerdown", onTrackPointerDown);
    update();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(hideTimer);
      if (endDrag) endDrag();
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      track.removeEventListener("pointerdown", onTrackPointerDown);
      root.classList.remove("is-scrolling", "is-near", "is-dragging");
    };
  }, []);

  return (
    <div className="page-scrollbar-track" ref={trackRef} aria-hidden="true">
      <div className="page-scrollbar-thumb" ref={thumbRef} />
    </div>
  );
}
