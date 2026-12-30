/**
 * 悬停透视变形（与 OlivOS 主页同一套实现）：
 * 鼠标在元素上移动时，按指针相对元素中心的位置写入 --tilt-x / --tilt-y
 * 与 --mx / --my（供高光使用），CSS 侧组合成
 * perspective(1000px) rotateX(...) rotateY(...) scale(...)。
 * 仅在支持 hover 的设备且未开启 prefers-reduced-motion 时启用。
 */

export const TILT_DEFAULTS = { max: 12, scale: 1.02, perspective: 1000 };

export function attachTilt(element, options = {}) {
  if (!element || typeof window === "undefined") return () => {};
  const max = typeof options.max === "number" ? options.max : TILT_DEFAULTS.max;
  const scale = typeof options.scale === "number" ? options.scale : TILT_DEFAULTS.scale;
  const perspective =
    typeof options.perspective === "number" ? options.perspective : TILT_DEFAULTS.perspective;

  const canHover =
    typeof window.matchMedia === "function" && window.matchMedia("(hover: hover)").matches;
  const prefersReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!canHover || prefersReduced) return () => {};

  let rafId = 0;
  let lastEvent = null;

  const apply = () => {
    rafId = 0;
    const event = lastEvent;
    if (!event) return;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    const rotateY = (x - 0.5) * max;
    const rotateX = (0.5 - y) * max;
    element.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    element.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    element.style.setProperty("--tilt-x", `${rotateX.toFixed(2)}deg`);
    element.style.setProperty("--tilt-y", `${rotateY.toFixed(2)}deg`);
    element.style.setProperty("--tilt-scale", String(scale));
    element.style.setProperty("--tilt-perspective", `${perspective}px`);
    element.classList.add("is-tilting");
  };

  const onMove = (event) => {
    lastEvent = event;
    if (!rafId) rafId = window.requestAnimationFrame(apply);
  };

  const reset = () => {
    lastEvent = null;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    element.classList.remove("is-tilting");
    element.style.removeProperty("--mx");
    element.style.removeProperty("--my");
    element.style.removeProperty("--tilt-x");
    element.style.removeProperty("--tilt-y");
    element.style.removeProperty("--tilt-scale");
    element.style.removeProperty("--tilt-perspective");
  };

  element.addEventListener("pointermove", onMove);
  element.addEventListener("pointerleave", reset);
  element.addEventListener("pointercancel", reset);
  return () => {
    element.removeEventListener("pointermove", onMove);
    element.removeEventListener("pointerleave", reset);
    element.removeEventListener("pointercancel", reset);
    reset();
  };
}
