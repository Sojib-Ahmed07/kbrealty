// src/components/ui/owl-carousel.jsx
"use client";
// Replaces jQuery Owl Carousel with the same markup (.owl-carousel.owl-loaded > .owl-stage-outer > .owl-stage >
// .owl-item, .owl-nav > .owl-prev/.owl-next, .owl-dots > .owl-dot), so the theme CSS styles it the same way.
// Loops, autoplays, pauses on hover/focus, swipes, and works with the keyboard (← →).
import { Children, useCallback, useEffect, useRef, useState } from "react";

/**
 * @param {{ className: string, children: React.ReactNode, label: string,
 *   responsive?: Record<number, number>, margin?: number, nav?: boolean, dots?: boolean,
 *   autoplay?: boolean, timeout?: number, speed?: number, hoverPause?: boolean }} props
 * responsive = { minWidth: itemsPerView }, like Owl: { 0: 1, 600: 2, 1000: 3 }
 */
export default function OwlCarousel({
  className,
  children,
  label,
  responsive = { 0: 1 },
  margin = 0,
  nav = false,
  dots = true,
  autoplay = true,
  timeout = 5000,
  speed = 1500,
  hoverPause = true,
}) {
  const items = Children.toArray(children);
  const n = items.length;
  const [perView, setPerView] = useState(() => responsive[0] ?? 1);
  const [index, setIndex] = useState(0);
  const paused = useRef(false);
  const startX = useRef(null);

  useEffect(() => {
    const pick = () => {
      let v = responsive[0] ?? 1;
      for (const [w, count] of Object.entries(responsive)) if (window.innerWidth >= Number(w)) v = count;
      setPerView(v);
    };
    pick();
    window.addEventListener("resize", pick);
    return () => window.removeEventListener("resize", pick);
  }, [responsive]);

  const view = Math.min(perView, n);
  const maxIndex = Math.max(0, n - view);
  const pages = maxIndex + 1;
  const go = useCallback((i) => setIndex(((i % pages) + pages) % pages), [pages]);

  useEffect(() => {
    if (!autoplay || pages < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => !paused.current && setIndex((v) => (v + 1) % pages), timeout);
    return () => clearInterval(t);
  }, [autoplay, pages, timeout]);

  const shift = `calc(-${index} * (100% + ${margin}px) / ${view})`;

  return (
    <div
      className={`${className} owl-carousel owl-loaded owl-drag`}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => hoverPause && (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
    >
      <div
        className="owl-stage-outer"
        style={{ overflow: "hidden", touchAction: "pan-y" }}
        onPointerDown={(e) => (startX.current = e.clientX)}
        onPointerUp={(e) => {
          if (startX.current == null) return;
          const dx = e.clientX - startX.current;
          startX.current = null;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div
          className="owl-stage"
          style={{ display: "flex", transform: `translate3d(${shift}, 0, 0)`, transition: `transform ${speed}ms ease` }}
        >
          {items.map((child, k) => {
            const visible = k >= index && k < index + view;
            return (
              <div
                key={k}
                className={`owl-item${visible ? " active" : ""}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${k + 1} of ${n}`}
                aria-hidden={visible ? undefined : "true"}
                inert={visible ? undefined : true}
                style={{ flex: `0 0 calc((100% - ${(view - 1) * margin}px) / ${view})`, marginRight: k < n - 1 ? margin : 0 }}
              >
                {child}
              </div>
            );
          })}
        </div>
      </div>
      {nav && pages > 1 ? (
        <div className="owl-nav">
          <button type="button" className="owl-prev" aria-label="Previous slide" onClick={() => go(index - 1)}>
            <span aria-hidden="true">‹</span>
          </button>
          <button type="button" className="owl-next" aria-label="Next slide" onClick={() => go(index + 1)}>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      ) : null}
      {dots && pages > 1 ? (
        <div className="owl-dots">
          {Array.from({ length: pages }, (_, k) => (
            <button
              type="button"
              key={k}
              className={`owl-dot${k === index ? " active" : ""}`}
              aria-label={`Go to slide ${k + 1}`}
              aria-current={k === index ? "true" : undefined}
              onClick={() => go(k)}
            >
              <span />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
