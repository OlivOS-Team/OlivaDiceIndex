import SectionHead from "./SectionHead.jsx";
import useReveal from "../hooks/useReveal.js";
import { COMMAND_ROWS, COMMAND_TITLE } from "../data/content.js";

/** 指令示例：终端风格静态展示，保留扫描线与逐行交错入场动画。 */
export default function Commands() {
  const [wrapRef, visible] = useReveal({ threshold: 0.2 });
  return (
    <section id="commands" className="section" aria-labelledby="commands-title">
      <SectionHead
        id="commands-title"
        title="指令示例"
        description="先进的 onedice 标准，沿袭经典跑团骰子指令风格，同时支持更丰富的表达式与高级检定。"
      />
      <div ref={wrapRef} className={`cmd-wrap${visible ? " is-revealed" : ""}`}>
        <div className="cmd" role="region" aria-label="OlivaDice 指令预览示例">
          <div className="cmd-bar" aria-hidden="true">
            <span className="dot r" />
            <span className="dot y" />
            <span className="dot g" />
            <span className="title">{COMMAND_TITLE}</span>
          </div>
          <div className="cmd-body">
            {COMMAND_ROWS.map((row, index) => (
              <div
                key={index}
                className={`cmd-row${row.gap ? " gap" : ""}`}
                style={{ "--i": index }}
              >
                <span className="p" aria-hidden="true">{row.prompt}</span>
                {row.text ? <span className="t">{row.text}</span> : null}
                {row.comment ? <span className="c">{row.comment}</span> : null}
                {row.result ? <span className="r">{row.result}</span> : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
