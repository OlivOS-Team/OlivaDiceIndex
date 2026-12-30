import useReveal from "../hooks/useReveal.js";

export default function SectionHead({ title, description, id }) {
  const [ref, visible] = useReveal({ threshold: 0.2 });
  return (
    <div ref={ref} className={`section-head reveal-block${visible ? " is-revealed" : ""}`}>
      <div className="section-heading">
        <h2 id={id}>{title}</h2>
        {description ? <p className="section-desc">{description}</p> : null}
      </div>
    </div>
  );
}
