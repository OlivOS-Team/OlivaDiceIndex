import { useEffect, useRef } from "react";
import { attachTilt } from "../lib/tilt.js";

/**
 * 给元素挂上悬停透视变形，返回 ref 供元素引用。
 * 用法：const ref = useTilt({ max: 12, scale: 1.02 }); <div ref={ref} className="tilt">…
 */
export default function useTilt(options = {}) {
  const ref = useRef(null);
  const max = options.max;
  const scale = options.scale;
  const perspective = options.perspective;
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    return attachTilt(element, { max, scale, perspective });
  }, [max, scale, perspective]);
  return ref;
}
