// src/components/home/hero-slider.jsx
"use client";
// Home hero: fades between active sliders every 2 s (old slick: fade, speed 1500, autoplay 2000). With one slide
// there are no arrows and nothing moves — same as slick. Slide images come in as server-rendered <Image>s.
import { useEffect, useState } from "react";
import { faAngleLeft, faAngleRight } from "@fortawesome/free-solid-svg-icons";
import Icon from "@/components/ui/icon";

export default function HeroSlider({ slides }) {
  const [i, setI] = useState(0);
  const n = slides.length;

  useEffect(() => {
    if (n < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 2000 + 1500);
    return () => clearInterval(t);
  }, [n]);

  return (
    <>
      <div className="hero-area-slider" aria-roledescription={n > 1 ? "carousel" : undefined}>
        {slides.map((s, k) => (
          <div className="hero1-section-area" key={k} aria-hidden={k === i ? undefined : "true"} inert={k === i ? undefined : true}>
            {s}
          </div>
        ))}
      </div>
      {n > 1 ? (
        <div className="testimonial-arrows">
          <div className="testimonial-prev-arrow">
            <button type="button" aria-label="Previous slide" onClick={() => setI((v) => (v - 1 + n) % n)}>
              <Icon icon={faAngleLeft} />
            </button>
          </div>
          <div className="testimonial-next-arrow">
            <button type="button" aria-label="Next slide" onClick={() => setI((v) => (v + 1) % n)}>
              <Icon icon={faAngleRight} />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
