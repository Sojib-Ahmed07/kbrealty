// src/components/listing/property-map.jsx
"use client";
// Listing map (old property-list.blade.php script): OpenStreetMap + Leaflet, one marker per property card on the page.
//   • hover a card → its marker turns red, popup opens, map pans to it • click a card → zoom 15 on it
//   • click a marker → page scrolls to the card and highlights it      • Ctrl/⌘ + scroll zooms (plain scroll shows a hint)
//   • phones: one finger scrolls the page (hint shown), two fingers move / zoom the map
// Leaflet (~40 KB) is only downloaded when the map comes near the screen.
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

const ICON = "/website/assets/img/map/";

function hint(el, id, html, ms, dark) {
  el.querySelectorAll(`[data-hint="${id}"]`).forEach((n) => n.remove());
  const overlay = document.createElement("div");
  overlay.dataset.hint = id;
  overlay.style.cssText = `position:absolute;inset:0;background:rgba(0,0,0,${dark});z-index:999;pointer-events:none`;
  const msg = document.createElement("div");
  msg.dataset.hint = id;
  msg.setAttribute("role", "status");
  msg.style.cssText =
    "position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.9);color:#fff;padding:12px 20px;border-radius:6px;font-size:14px;z-index:1000;pointer-events:none;text-align:center";
  msg.innerHTML = html;
  el.append(overlay, msg);
  setTimeout(() => {
    overlay.remove();
    msg.remove();
  }, ms);
}

export default function PropertyMap() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let map;
    const cleanups = [];
    let cancelled = false;

    const start = async () => {
      const L = (await import("leaflet")).default;
      if (cancelled) return;
      const cards = Array.from(document.querySelectorAll(".property-card-wrapper[data-lat]"));
      if (!cards.length) return;
      const touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;

      map = L.map(el, {
        scrollWheelZoom: false,
        attributionControl: false,
        zoomControl: true,
        touchZoom: touch,
        dragging: !touch,
        tap: true,
        tapTolerance: 15,
        doubleClickZoom: !touch,
        boxZoom: !touch,
        keyboard: true,
        minZoom: 3,
        maxZoom: 18,
      }).setView([-33.8688, 151.2093], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);
      // OpenStreetMap asks for credit; kept small and out of the way (the old site hid it).
      L.control.attribution({ prefix: false, position: "bottomright" }).addAttribution("© OpenStreetMap").addTo(map);

      const icon = (c, big) =>
        L.icon({
          iconUrl: `${ICON}marker-${c}.png`,
          shadowUrl: `${ICON}marker-shadow.png`,
          iconSize: big ? [32, 52] : [25, 41],
          iconAnchor: big ? [16, 52] : [12, 41],
          popupAnchor: big ? [1, -44] : [1, -34],
          shadowSize: big ? [52, 52] : [41, 41],
        });
      const blue = icon("blue", false);
      const red = icon("red", true);

      const markers = new Map();
      const bounds = [];
      for (const card of cards) {
        const lat = parseFloat(card.dataset.lat);
        const lng = parseFloat(card.dataset.lng);
        if (Number.isNaN(lat) || Number.isNaN(lng)) continue;
        const m = L.marker([lat, lng], { icon: blue, title: card.dataset.title, alt: card.dataset.title }).addTo(map);
        const strong = document.createElement("strong");
        strong.textContent = card.dataset.title || "";
        m.bindPopup(strong);
        m.on("click", () => {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
          card.classList.add("active");
          setTimeout(() => card.classList.remove("active"), 2000);
        });
        markers.set(card, { m, lat, lng });
        bounds.push([lat, lng]);
      }
      if (bounds.length === 1) map.setView(bounds[0], 15);
      else if (bounds.length > 1) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });

      for (const [card, { m, lat, lng }] of markers) {
        const enter = () => {
          for (const { m: o } of markers.values()) {
            o.setIcon(blue);
            o.closePopup();
          }
          m.setIcon(red);
          m.openPopup();
          map.setView([lat, lng], map.getZoom(), { animate: true, duration: 0.5 });
        };
        const leave = () => {
          m.setIcon(blue);
          m.closePopup();
        };
        const click = () => {
          for (const { m: o } of markers.values()) o.setIcon(blue);
          m.setIcon(red);
          m.openPopup();
          map.setView([lat, lng], 15, { animate: true, duration: 0.8 });
        };
        card.addEventListener("mouseenter", enter);
        card.addEventListener("mouseleave", leave);
        card.addEventListener("click", click);
        cleanups.push(() => {
          card.removeEventListener("mouseenter", enter);
          card.removeEventListener("mouseleave", leave);
          card.removeEventListener("click", click);
        });
      }

      if (!touch) {
        const wheel = (e) => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            if (e.deltaY < 0) map.zoomIn();
            else map.zoomOut();
          } else hint(el, "scroll", "Use Ctrl + Scroll to zoom", 2000, 0.4);
        };
        el.addEventListener("wheel", wheel, { passive: false });
        cleanups.push(() => el.removeEventListener("wheel", wheel));
      } else {
        const ts = (e) => e.touches.length === 1 && hint(el, "touch", "Use two fingers to move the map", 2500, 0.5);
        const te = () => el.querySelectorAll('[data-hint="touch"]').forEach((n) => n.remove());
        el.addEventListener("touchstart", ts, { passive: true });
        el.addEventListener("touchend", te, { passive: true });
        cleanups.push(() => {
          el.removeEventListener("touchstart", ts);
          el.removeEventListener("touchend", te);
        });
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);

    return () => {
      cancelled = true;
      io.disconnect();
      cleanups.forEach((c) => c());
      map?.remove();
    };
  }, []);

  return <div id="property-map" ref={ref} role="region" aria-label="Map of the properties on this page" style={{ height: "100%", width: "100%", border: 0 }} />;
}
