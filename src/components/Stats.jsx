import useReveal from "../hooks/useReveal.js";
import { STATS } from "../data/content.js";

export default function Stats() {
  const [ref, visible] = useReveal({ threshold: 0.2 });
  return (
    <div
      ref={ref}
      className={`stats${visible ? " is-revealed" : ""}`}
      role="list"
      aria-label="项目特性"
    >
      {STATS.map((item, index) => (
        <div className="stat" role="listitem" key={item.num} style={{ "--i": index }}>
          <div className="num">{item.num}</div>
          <div className="label">{item.label}</div>
        </div>
      ))}
    </div>
  );
}
