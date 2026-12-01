// src/components/ui/recaptcha.jsx
"use client";
// Google reCAPTCHA v2 checkbox. Google's script is only downloaded when the form comes near the screen (or is
// focused), so it doesn't slow the page down. Scales down on narrow phones like the old page did.
// The widget puts a hidden "g-recaptcha-response" field inside the form, which the server action checks.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
let loading;

function loadScript() {
  if (window.grecaptcha?.render) return Promise.resolve(window.grecaptcha);
  loading ??= new Promise((resolve) => {
    window.__kbRecaptchaReady = () => resolve(window.grecaptcha);
    const s = document.createElement("script");
    s.src = "https://www.google.com/recaptcha/api.js?onload=__kbRecaptchaReady&render=explicit";
    s.async = true;
    s.defer = true;
    document.head.append(s);
  });
  return loading;
}

const Recaptcha = forwardRef(function Recaptcha({ invalid = false, formRef }, ref) {
  const wrap = useRef(null);
  const box = useRef(null);
  const widget = useRef(null);
  const [scale, setScale] = useState(1);

  useImperativeHandle(ref, () => ({
    getResponse: () => (widget.current != null ? window.grecaptcha?.getResponse(widget.current) : ""),
    reset: () => widget.current != null && window.grecaptcha?.reset(widget.current),
  }));

  useEffect(() => {
    if (!SITE_KEY) return;
    let done = false;
    const start = () => {
      if (done) return;
      done = true;
      loadScript().then((g) => {
        if (box.current && widget.current == null) widget.current = g.render(box.current, { sitekey: SITE_KEY });
      });
    };
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && start(), { rootMargin: "400px" });
    if (wrap.current) io.observe(wrap.current);
    const form = formRef?.current;
    form?.addEventListener("focusin", start, { once: true });
    const resize = () => wrap.current && setScale(Math.min(1, wrap.current.clientWidth / 304));
    resize();
    window.addEventListener("resize", resize);
    return () => {
      io.disconnect();
      form?.removeEventListener("focusin", start);
      window.removeEventListener("resize", resize);
    };
  }, [formRef]);

  if (!SITE_KEY) return null;
  return (
    <div ref={wrap} className={`captcha-wrap${invalid ? " captcha-error" : ""}`} style={{ height: 78 * scale }}>
      <div ref={box} className="g-recaptcha" style={{ transform: `scale(${scale})` }} />
    </div>
  );
});

export default Recaptcha;
