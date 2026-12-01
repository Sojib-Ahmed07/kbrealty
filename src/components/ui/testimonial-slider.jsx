// src/components/ui/testimonial-slider.jsx
"use client";
// Customer reviews: one at a time, slides every 5 s (old slick .slider1: autoplay 5000, infinite).
// Pauses while hovered or focused; swipe / drag works like slick's.
import { useEffect, useRef, useState } from "react";

export default function TestimonialSlider({ children }) {
  const items = Array.isArray(children) ? children : [children];
  const n = items.length;
  const [i, setI] = useState(0);
  const paused = useRef(false);
  const startX = useRef(null);

  useEffect(() => {
    if (n < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (!paused.current) setI((v) => (v + 1) % n);
    }, 5000);
    return () => clearInterval(t);
  }, [n]);

  const onDown = (e) => (startX.current = e.clientX);
  const onUp = (e) => {
    if (startX.current == null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) setI((v) => (v + (dx < 0 ? 1 : -1) + n) % n);
  };

  return (
    <div
      className="testimonial-slider-area slider1"
      style={{ marginLeft: 0 }}
      aria-roledescription="carousel"
      aria-label="Customer reviews"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
      onPointerDown={onDown}
      onPointerUp={onUp}
    >
      <div className="slides-track" style={{ transform: `translateX(-${i * 100}%)` }}>
        {items.map((child, k) => (
          <div
            className="testimonial-box"
            key={k}
            role="group"
            aria-roledescription="slide"
            aria-label={`${k + 1} of ${n}`}
            aria-hidden={k === i ? undefined : "true"}
          >
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}
