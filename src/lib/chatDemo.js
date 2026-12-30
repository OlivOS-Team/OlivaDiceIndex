/**
 * Hero 聊天演示（打字机 + 字符翻转效果）。
 * 原单文件版本的逻辑移植为独立模块：每轮随机抽取两段对话，
 * 逐字“解码”输出并自动循环；点击卡片可跳过当前轮，reduced-motion 下改为静态展示。
 *
 * 返回清理函数，供 React effect 在卸载 / 重新挂载时停止所有定时器与事件。
 */

const CONFIG = {
  FLIP_INTERVAL: 18,
  FLIP_MIN: 3,
  FLIP_EXTRA: 2,
  CHAR_DELAY: 14,
  PUNCT_DELAY: 70,
  botFactor: 0.55,
  holdMs: 6000,
  fadeMs: 320,
  startDelay: 800,
};

const CJK_POOL = "青果骰核心数据情报决定检定掷命运轨迹触发器信号输入输出交互";
const ASCII_POOL = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&*_+-=<>?/[]{}";

function isCJK(ch) {
  const code = ch.charCodeAt(0);
  return (code >= 0x4e00 && code <= 0x9fff) || (code >= 0x3400 && code <= 0x4dbf);
}

function randomCharLike(target) {
  if (target === " ") return " ";
  const pool = isCJK(target) ? CJK_POOL : ASCII_POOL;
  return pool.charAt(Math.floor(Math.random() * pool.length));
}

export function startChatDemo({ inner, body, card, script, reduceMotion = false }) {
  if (!inner || !body || !card || !Array.isArray(script) || !script.length) {
    return () => {};
  }

  let disposed = false;
  let currentAC = null;
  let startTimer = 0;
  let lastKey = "";
  let resizeObserver = null;
  let intersectionObserver = null;
  let lastText = "";
  let inView = true;
  const visibleWaiters = [];

  function syncHeight() {
    body.style.height = `${inner.scrollHeight}px`;
  }

  function waitUntilVisible() {
    if (disposed || inView) return Promise.resolve();
    return new Promise((resolve) => visibleWaiters.push(resolve));
  }

  // 用 ResizeObserver 代替逐帧读取 scrollHeight，避免打字阶段每帧强制同步布局
  if (typeof ResizeObserver === "function") {
    resizeObserver = new ResizeObserver(() => syncHeight());
    resizeObserver.observe(inner);
  }

  // 首屏滚出视口后暂停打字循环，避免在后台持续占用主线程与布局
  if (!reduceMotion && typeof IntersectionObserver === "function") {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        const nextVisible = entry.isIntersecting;
        if (nextVisible === inView) return;
        inView = nextVisible;
        if (!inView) {
          if (currentAC) currentAC.abort();
        } else {
          visibleWaiters.splice(0).forEach((resolve) => resolve());
        }
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(card);
  }

  function sleep(ms, signal) {
    return new Promise((resolve) => {
      const id = window.setTimeout(resolve, ms);
      signal.addEventListener("abort", () => {
        window.clearTimeout(id);
        resolve();
      }, { once: true });
    });
  }

  function typeLine(el, text, factor, signal) {
    return new Promise((resolve) => {
      if (!text) {
        resolve();
        return;
      }

      const events = [];
      let t = 0;
      for (let i = 0; i < text.length; i++) {
        const ch = text.charAt(i);
        const flips = CONFIG.FLIP_MIN + Math.floor(Math.random() * CONFIG.FLIP_EXTRA);
        for (let f = 0; f < flips; f++) {
          t += CONFIG.FLIP_INTERVAL * factor;
          events.push({ at: t, committed: i, flash: randomCharLike(ch) });
        }
        t += CONFIG.CHAR_DELAY * factor;
        if (ch === "，" || ch === "。" || ch === "：" || ch === "," || ch === "." || ch === ":") {
          t += CONFIG.PUNCT_DELAY * factor;
        }
        events.push({ at: t, committed: i + 1, flash: "" });
      }

      const start = performance.now();
      let eIdx = 0;
      lastText = el.textContent || "";

      function tick(now) {
        if (signal.aborted || disposed) {
          resolve();
          return;
        }
        const elapsed = now - start;
        while (eIdx < events.length - 1 && events[eIdx + 1].at <= elapsed) eIdx++;
        const ev = events[eIdx];
        const nextText = text.slice(0, ev.committed) + ev.flash;
        if (nextText !== lastText) {
          lastText = nextText;
          el.textContent = nextText;
        }
        if (eIdx >= events.length - 1 && elapsed >= events[events.length - 1].at) {
          resolve();
          return;
        }
        window.requestAnimationFrame(tick);
      }
      window.requestAnimationFrame(tick);
    });
  }

  function mergeTurns(picked) {
    const merged = [];
    picked.forEach((turn, turnIdx) => {
      turn.turns.forEach((item, itemIdx) => {
        merged.push({ role: item.role, text: item.text, gap: turnIdx > 0 && itemIdx === 0 });
      });
    });
    return merged;
  }

  async function playList(items, signal) {
    inner.classList.add("is-typing");
    for (let i = 0; i < items.length; i++) {
      if (signal.aborted || disposed) return;
      const item = items[i];
      const row = document.createElement("div");
      row.className = `chat-line${item.gap ? " gap" : ""}`;
      const span = document.createElement("span");
      span.className = item.role === "user" ? "user" : "result";
      row.appendChild(span);
      inner.appendChild(row);
      syncHeight();
      const factor = item.role === "bot" ? CONFIG.botFactor : 1;
      await typeLine(span, item.text, factor, signal);
    }
  }

  function renderStatic(items) {
    inner.classList.remove("is-typing");
    inner.classList.remove("is-idle");
    inner.replaceChildren();
    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = `chat-line${item.gap ? " gap" : ""}`;
      const span = document.createElement("span");
      span.className = item.role === "user" ? "user" : "result";
      span.textContent = item.text;
      row.appendChild(span);
      inner.appendChild(row);
    });
    syncHeight();
  }

  function pickPair() {
    let a;
    let b;
    let key;
    let tries = 0;
    do {
      a = Math.floor(Math.random() * script.length);
      b = Math.floor(Math.random() * script.length);
      key = `${a}|${b}`;
      tries++;
    } while ((a === b || key === lastKey) && tries < 10);
    lastKey = key;
    return [script[a], script[b]];
  }

  async function loop() {
    while (!disposed) {
      await waitUntilVisible();
      if (disposed) break;
      currentAC = new AbortController();
      const signal = currentAC.signal;
      const picked = pickPair();
      const items = mergeTurns(picked);

      body.classList.remove("closing");
      body.style.transition = "none";
      body.style.height = "0px";
      inner.replaceChildren();
      inner.classList.remove("is-typing");
      inner.classList.remove("is-idle");
      void body.offsetHeight;
      body.style.transition = "";

      body.style.height = `${inner.scrollHeight}px`;
      await playList(items, signal);
      if (signal.aborted || disposed) continue;

      inner.classList.remove("is-typing");
      inner.classList.add("is-idle");

      await sleep(CONFIG.holdMs, signal);
      if (signal.aborted || disposed) continue;

      body.classList.add("closing");
      body.style.height = "0px";
      await sleep(CONFIG.fadeMs, signal);
      body.classList.remove("closing");
    }
  }

  function onCardClick() {
    if (reduceMotion) {
      switchStatic();
      return;
    }
    if (currentAC) currentAC.abort();
  }

  function onCardKeydown(event) {
    if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      if (reduceMotion) {
        switchStatic();
      } else if (currentAC) {
        currentAC.abort();
      }
    }
  }

  function switchStatic() {
    const picked = pickPair();
    renderStatic(mergeTurns(picked));
  }

  function startStatic() {
    const picked = pickPair();
    body.style.height = "0px";
    void body.offsetHeight;
    renderStatic(mergeTurns(picked));
  }

  card.addEventListener("click", onCardClick);
  card.addEventListener("keydown", onCardKeydown);

  startTimer = window.setTimeout(() => {
    if (disposed) return;
    if (reduceMotion) startStatic();
    else loop();
  }, CONFIG.startDelay);

  return () => {
    disposed = true;
    window.clearTimeout(startTimer);
    if (currentAC) currentAC.abort();
    if (resizeObserver) resizeObserver.disconnect();
    if (intersectionObserver) intersectionObserver.disconnect();
    visibleWaiters.splice(0).forEach((resolve) => resolve());
    card.removeEventListener("click", onCardClick);
    card.removeEventListener("keydown", onCardKeydown);
  };
}
