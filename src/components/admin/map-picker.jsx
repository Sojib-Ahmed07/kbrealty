// src/components/admin/map-picker.jsx
"use client";
// "Location on Map" from the old property form: OpenStreetMap + Leaflet, address search (Nominatim), click or drag
// the marker, "use current location" button. Fills the Latitude / Longitude fields, like the old page script.
import { useEffect, useRef, useState } from "react";
import { faInfoCircle, faLocationDot, faSearch, faSpinner } from "fa6-solid";
import Icon from "@/components/ui/icon";
import "leaflet/dist/leaflet.css";

const setLatLng = (lat, lng) => {
  const a = document.getElementById("latitude");
  const b = document.getElementById("longitude");
  if (a) a.value = lat.toFixed(8);
  if (b) b.value = lng.toFixed(8);
};

export default function MapPicker({ wrap, values }) {
  const box = useRef(null);
  const api = useRef(null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null); // null = hidden, "loading", [] or list
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let map;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !box.current) return;
      const lat = parseFloat(values.latitude) || -33.8688;
      const lng = parseFloat(values.longitude) || 151.2093;
      map = L.map(box.current, { zoomControl: false }).setView([lat, lng], 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 19 }).addTo(map);
      const icon = L.icon({
        iconUrl: "/website/assets/img/map/marker-icon-2x-blue.png",
        shadowUrl: "/website/assets/img/map/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        shadowSize: [41, 41],
      });
      const marker = L.marker([lat, lng], { draggable: true, icon }).addTo(map);
      map.on("click", (e) => {
        marker.setLatLng(e.latlng);
        setLatLng(e.latlng.lat, e.latlng.lng);
      });
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        setLatLng(p.lat, p.lng);
      });
      api.current = {
        go(lat2, lng2) {
          marker.setLatLng([lat2, lng2]);
          map.setView([lat2, lng2], 15);
          setLatLng(lat2, lng2);
        },
      };
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const search = async (text) => {
    if (text.length < 2) return setResults(null);
    setResults("loading");
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(text)}&format=json&limit=8`);
      setResults(await r.json());
    } catch {
      setResults([]);
    }
  };

  return (
    <div className={wrap || "mb-3"}>
      <label className="form-label fw-500">
        Location on Map <span className="text-danger">*</span>
      </label>
      <p className="text-muted small">
        <Icon icon={faInfoCircle} /> Search for an address, or click/drag the marker to set the exact location
      </p>
      <div style={{ position: "relative", height: 450, borderRadius: 8, overflow: "hidden", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
        <div style={{ position: "absolute", top: 15, left: 15, right: 60, zIndex: 1000 }}>
          <div className="input-group">
            <input
              type="text"
              className="form-control"
              id="searchAddress"
              placeholder="Search for address or location..."
              autoComplete="off"
              aria-label="Search for address or location"
              style={{ fontSize: 14, padding: "10px 12px", borderRadius: "4px 0 0 4px" }}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                search(e.target.value.trim());
              }}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), search(q.trim()))}
              onBlur={() => setTimeout(() => setResults(null), 200)}
            />
            <button className="btn btn-primary" type="button" style={{ borderRadius: "0 4px 4px 0" }} onClick={() => search(q.trim())} aria-label="Search">
              <Icon icon={faSearch} />
            </button>
          </div>
          <div
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              background: "white",
              border: "1px solid #ddd",
              borderTop: "none",
              borderRadius: "0 0 4px 4px",
              maxHeight: 250,
              overflowY: "auto",
              display: results === null ? "none" : "block",
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
              marginTop: -4,
            }}
          >
            {results === "loading" ? (
              <div className="p-3 text-center text-muted">
                <Icon icon={faSpinner} /> Searching...
              </div>
            ) : Array.isArray(results) && results.length ? (
              results.map((r) => (
                <button
                  type="button"
                  key={r.place_id}
                  className="p-2 border-bottom d-block w-100 text-start bg-white border-0"
                  style={{ cursor: "pointer", borderBottom: "1px solid #eee" }}
                  onMouseDown={() => {
                    api.current?.go(parseFloat(r.lat), parseFloat(r.lon));
                    setQ("");
                    setResults(null);
                  }}
                >
                  <strong>{r.display_name.split(",")[0]}</strong>
                  <small className="text-muted d-block" style={{ fontSize: 12 }}>
                    {r.display_name.slice(r.display_name.indexOf(",") + 1)}
                  </small>
                </button>
              ))
            ) : Array.isArray(results) ? (
              <div className="p-3 text-center text-muted">No results found</div>
            ) : null}
          </div>
        </div>
        <div ref={box} id="map" style={{ height: "100%", width: "100%" }} />
        <button
          type="button"
          className="btn btn-light"
          style={{ position: "absolute", bottom: 15, right: 15, zIndex: 1000, borderRadius: 4, boxShadow: "0 2px 4px rgba(0,0,0,0.2)" }}
          title="Use current location"
          aria-label="Use current location"
          disabled={locating}
          onClick={() => {
            if (!navigator.geolocation) return;
            setLocating(true);
            navigator.geolocation.getCurrentPosition(
              (p) => {
                api.current?.go(p.coords.latitude, p.coords.longitude);
                setLocating(false);
              },
              () => setLocating(false),
            );
          }}
        >
          <Icon icon={locating ? faSpinner : faLocationDot} />
        </button>
      </div>
    </div>
  );
}
