// src/components/property/interactive.jsx
"use client";
// Small interactive pieces of the property page (old inline scripts + Bootstrap collapse):
//   Rotate360   — drag (mouse / touch) or the button to turn the 360° picture
//   FloorPlans  — Bootstrap-style accordion (one open at a time), keyboard accessible
//   AgentSlider — more than one agent: one at a time, every 4 s, pauses on hover, swipe left for next
import { Children, useEffect, useRef, useState } from "react";

export function Rotate360({ children, rotateIcon }) {
  const [rot, setRot] = useState(0);
  const [smooth, setSmooth] = useState(false);
  const drag = useRef(null);
  const onDown = (x) => (drag.current = x);
  const onMove = (x) => {
    if (drag.current == null) return;
    setSmooth(false);
    setRot((r) => (r + (x - drag.current) * 0.5) % 360);
    drag.current = x;
  };
  const end = () => (drag.current = null);
  return (
    <div className="rotate-images" id="rotate360Container">
      <div
        className="img1"
        style={{ cursor: "grab", userSelect: "none", touchAction: "pan-y" }}
        onMouseDown={(e) => onDown(e.clientX)}
        onMouseMove={(e) => onMove(e.clientX)}
        onMouseUp={end}
        onMouseLeave={end}
        onTouchStart={(e) => onDown(e.touches[0].clientX)}
        onTouchMove={(e) => onMove(e.touches[0].clientX)}
        onTouchEnd={end}
      >
        <div style={{ transform: `rotateY(${rot}deg)`, transition: smooth ? "transform 0.6s ease" : "transform 0.1s linear" }}>{children}</div>
      </div>
      <button
        type="button"
        className="rotate-btn"
        aria-label="Rotate the 360° view"
        onClick={() => {
          setSmooth(true);
          setRot((r) => (r + 45) % 360);
        }}
      >
        {rotateIcon}
      </button>
    </div>
  );
}

const ORD = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth"];

export function FloorPlans({ children }) {
  const plans = Children.toArray(children);
  const [open, setOpen] = useState(-1);
  return (
    <div className="accordion-area">
      <div className="accordion accordion-flush" id="accordionFlushExample">
        {plans.map((plan, k) => {
          const id = `flush-collapse${k + 1}`;
          const isOpen = open === k;
          return (
            <div className="accordion-item" key={k}>
              <h4 className="accordion-header">
                <button
                  className={`accordion-button${isOpen ? "" : " collapsed"}`}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={id}
                  onClick={() => setOpen(isOpen ? -1 : k)}
                >
                  <span>{ORD[k] ?? `#${k + 1}`} Floor</span>
                </button>
              </h4>
              <div id={id} className={`accordion-collapse collapse${isOpen ? " show" : ""}`}>
                <div className="accordion-body">
                  <div className="img1">{plan}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AgentSlider({ children }) {
  const items = Children.toArray(children);
  const n = items.length;
  const [i, setI] = useState(0);
  const paused = useRef(false);
  const startX = useRef(null);
  useEffect(() => {
    if (n < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => !paused.current && setI((v) => (v + 1) % n), 4000);
    return () => clearInterval(t);
  }, [n]);
  if (n < 2) return items;
  return (
    <div
      style={{ overflow: "hidden", width: "100%", position: "relative" }}
      aria-roledescription="carousel"
      aria-label="Agents for this property"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        if (startX.current != null && e.clientX - startX.current < -50) setI((v) => (v + 1) % n);
        startX.current = null;
      }}
    >
      <div style={{ display: "flex", transition: "transform 0.5s ease", transform: `translateX(-${i * 100}%)` }}>
        {items.map((it, k) => (
          <div key={k} style={{ flex: "0 0 100%" }} aria-hidden={k === i ? undefined : "true"} inert={k === i ? undefined : true}>
            {it}
          </div>
        ))}
      </div>
    </div>
  );
}
