// src/components/layout/site-behaviors.jsx
"use client";
// Replaces jQuery + main.js + mobilemenu.js + AOS + GSAP + counterUp for the shared layout, in ~3 KB:
//   • sticky header after scrolling          • search pop-up (open / close / Esc)
//   • mobile sidebar + sub-menus              • [data-aos] scroll animations (not on phones)
//   • .text-anime-style-3 letter animation    • .reveal image animation        • .counter count-up
// Works on the server-rendered markup (same classes as the old site), so pages stay fast Server Components.
// Runs again after every client-side page change.

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function onView(elements, cb, rootMargin = "0px 0px -10% 0px") {
  if (!elements.length) return () => {};
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          io.unobserve(e.target);
          cb(e.target);
        }
      }
    },
    { rootMargin },
  );
  elements.forEach((el) => io.observe(el));
  return () => io.disconnect();
}

function splitHeading(el) {
  if (el.dataset.split) return;
  el.dataset.split = "1";
  const text = el.textContent;
  el.setAttribute("aria-label", text.trim());
  let i = 0;
  const frag = document.createDocumentFragment();
  text.split(/(\s+)/).forEach((part) => {
    if (!part) return;
    if (/^\s+$/.test(part)) {
      frag.append(document.createTextNode(" "));
      return;
    }
    const word = document.createElement("span");
    word.className = "ta-word";
    word.setAttribute("aria-hidden", "true");
    for (const ch of part) {
      const c = document.createElement("span");
      c.className = "ta-char";
      c.style.setProperty("--i", String(i++));
      c.textContent = ch;
      word.append(c);
    }
    frag.append(word);
  });
  el.replaceChildren(frag);
  el.classList.add("ta-ready");
}

function countUp(el) {
  const target = el.dataset.to ?? el.textContent.trim();
  el.dataset.to = target;
  const end = Number(String(target).replace(/,/g, ""));
  if (!Number.isFinite(end)) return;
  const time = 2000;
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / time);
    el.textContent = String(Math.round(end * p));
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = target;
  };
  el.textContent = "0";
  requestAnimationFrame(step);
}

export default function SiteBehaviors() {
  const pathname = usePathname();

  // ----- things that live in the layout (set up once) -----
  useEffect(() => {
    const header = document.querySelector(".header-area");
    const onScroll = () => header?.classList.toggle("sticky", window.scrollY >= 1);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const search = document.querySelector(".header-search-form-wrapper");
    const overlay = document.querySelector(".body-overlay");
    const sidebar = document.querySelector(".mobile-sidebar");
    const menuBtn = document.querySelector(".mobile-nav-icon");

    const openSearch = () => {
      search?.classList.add("open");
      overlay?.classList.add("active");
      setTimeout(() => search?.querySelector("input")?.focus(), 50);
    };
    const closeSearch = () => {
      search?.classList.remove("open");
      overlay?.classList.remove("active");
    };
    const setSidebar = (open) => {
      sidebar?.classList.toggle("mobile-menu-active", open);
      menuBtn?.setAttribute("aria-expanded", String(open));
      if (open) setTimeout(() => sidebar?.querySelector(".menu-close")?.focus(), 50);
    };

    const onClick = (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest(".header-search-btn")) {
        e.preventDefault();
        openSearch();
      } else if (t.closest(".tx-search-close") || t.closest(".body-overlay")) {
        e.preventDefault();
        closeSearch();
      } else if (t.closest(".mobile-nav-icon")) {
        setSidebar(true);
      } else if (t.closest(".menu-close")) {
        setSidebar(false);
      } else if (t.closest(".submenu-button") || t.closest(".mobile-nav [data-menu-toggle]")) {
        e.preventDefault();
        const li = t.closest("li");
        const btn = li?.querySelector(":scope > .submenu-button");
        const ul = li?.querySelector(":scope > ul");
        if (!btn || !ul) return;
        const open = !ul.classList.contains("open-sub");
        ul.classList.toggle("open-sub", open);
        ul.style.display = open ? "block" : "none";
        btn.classList.toggle("submenu-opened", open);
        btn.setAttribute("aria-expanded", String(open));
      } else if (t.closest("[data-menu-toggle]")) {
        e.preventDefault(); // desktop "Buy / Sell / Rent" open on hover or focus
      } else if (t.closest(".mobile-sidebar a[href]:not([href='#'])")) {
        setSidebar(false);
      }
    };
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      closeSearch();
      setSidebar(false);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // ----- page content animations (again after each navigation) -----
  useEffect(() => {
    const root = document.documentElement;
    const cleanups = [];
    // close menus after navigating
    document.querySelector(".mobile-sidebar")?.classList.remove("mobile-menu-active");
    document.querySelector(".header-search-form-wrapper")?.classList.remove("open");
    document.querySelector(".body-overlay")?.classList.remove("active");

    if (root.classList.contains("aos-on")) {
      cleanups.push(onView($$("[data-aos]:not(.aos-animate)"), (el) => el.classList.add("aos-animate")));
    }
    if (root.classList.contains("js-anim")) {
      const headings = $$(".text-anime-style-3");
      headings.forEach(splitHeading);
      cleanups.push(onView(headings, (el) => el.classList.add("ta-play")));
      cleanups.push(onView($$(".reveal:not(.is-revealed)"), (el) => el.classList.add("is-revealed"), "0px"));
    }
    cleanups.push(onView($$(".counter"), countUp, "0px"));
    return () => cleanups.forEach((c) => c());
  }, [pathname]);

  return null;
}
