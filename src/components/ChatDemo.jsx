import { useEffect, useRef } from "react";
import { startChatDemo } from "../lib/chatDemo.js";
import useTilt from "../hooks/useTilt.js";
import { CHAT_SCRIPT } from "../data/content.js";

/**
 * Hero 聊天演示卡片：打字机输出随机两段骰子对话（点击跳过 / 切换）。
 * 具体动画逻辑见 src/lib/chatDemo.js。
 */
export default function ChatDemo() {
  const innerRef = useRef(null);
  const bodyRef = useRef(null);
  const cardRef = useRef(null);
  const tiltRef = useTilt({ max: 12, scale: 1.02 });
  const setCardRef = (element) => {
    cardRef.current = element;
    tiltRef.current = element;
  };

  useEffect(() => {
    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return startChatDemo({
      inner: innerRef.current,
      body: bodyRef.current,
      card: cardRef.current,
      script: CHAT_SCRIPT,
      reduceMotion,
    });
  }, []);

  return (
    <div
      ref={setCardRef}
      className="hero-card tilt"
      role="button"
      tabIndex={0}
      aria-label="切换示例演示"
    >
      <div className="hero-chat-body" ref={bodyRef}>
        <div className="hero-chat-inner" ref={innerRef} />
      </div>
      <p className="sr-only">
        示例演示：模拟一次掷骰会话，每轮随机展示两段对话。按回车或空格可切换下一组。
      </p>
    </div>
  );
}
