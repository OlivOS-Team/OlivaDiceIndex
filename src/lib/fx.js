/**
 * 点击反馈特效：按钮涟漪（ripple）与爆发粒子（burst）。
 * 保留原页面的交互动效，在 prefers-reduced-motion 下不触发。
 */

function prefersReducedMotion() {
  try {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  } catch (_error) {
    return false;
  }
}

/** 在容器内生成一次点击涟漪。 */
export function spawnRipple(container, event) {
  if (!container || prefersReducedMotion()) return;
  const rect = container.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const hasPointer = event && (event.clientX || event.clientY);
  const x = hasPointer ? event.clientX : rect.left + rect.width / 2;
  const y = hasPointer ? event.clientY : rect.top + rect.height / 2;
  const ripple = document.createElement("span");
  ripple.className = "ripple";
  ripple.setAttribute("aria-hidden", "true");
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${x - rect.left - size / 2}px`;
  ripple.style.top = `${y - rect.top - size / 2}px`;
  container.appendChild(ripple);
  window.setTimeout(() => ripple.remove(), 700);
}

/** 在点击位置向四周喷射粒子。 */
export function spawnBurst(event) {
  if (prefersReducedMotion()) return;
  const count = 14;
  const x = event && (event.clientX || event.clientY)
    ? event.clientX
    : window.innerWidth / 2;
  const y = event && (event.clientX || event.clientY)
    ? event.clientY
    : window.innerHeight / 2;
  const colors = ["#ffffff", "#22d3ff", "#9BDDFA"];
  for (let i = 0; i < count; i++) {
    const particle = document.createElement("span");
    particle.className = "burst-particle";
    particle.setAttribute("aria-hidden", "true");
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 40 + Math.random() * 60;
    const color = colors[i % 3];
    particle.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    particle.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.background = color;
    particle.style.boxShadow = `0 0 8px ${color}`;
    document.body.appendChild(particle);
    window.setTimeout(() => particle.remove(), 800);
  }
}

/** 同时触发涟漪与爆发粒子（用于按钮 / 卡片点击）。 */
export function handleFxClick(event) {
  spawnRipple(event.currentTarget, event);
  spawnBurst(event);
}
