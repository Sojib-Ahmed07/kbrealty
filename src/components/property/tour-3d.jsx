// src/components/property/tour-3d.jsx
"use client";
// "Explore in 3D" on the property page (new — no old version). One tab per 3D model from Admin → property → 3D Tour.
//
// Speed: until the visitor clicks "Explore in 3D" this is only a photo and a button (a few KB) — the 3D viewer
// (Google <model-viewer> + three.js, ~1 MB) and the model are downloaded after the click, so Lighthouse doesn't change.
// Models are optimized with meshopt (npm run model:optimize); model-viewer has the decoder built in and only needs a
// script address to "load" first — a tiny data: URL, so nothing comes from a CDN.
//
// Full screen: browsers with the Fullscreen API (Android, desktop, iPad) use it. iPhones (Safari, Chrome and every other
// iOS browser — they all use Apple's WebKit) only allow real full screen for videos, so there the viewer is stretched
// over the whole window instead (class "is-full"), page scrolling is locked, and the same button / Esc closes it.
import { useEffect, useRef, useState } from "react";

const MESHOPT = "data:text/javascript,";

function loadViewer() {
    // read by model-viewer when each <model-viewer> is created
    self.ModelViewerElement = { ...(self.ModelViewerElement || {}), meshoptDecoderLocation: MESHOPT };
    return import("@google/model-viewer").then(() => {
        const El = customElements.get("model-viewer");
        if (El && El.meshoptDecoderLocation !== MESHOPT) El.meshoptDecoderLocation = MESHOPT;
    });
}

const CubeIcon = () => (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M12 1 2.5 6.5v11L12 23l9.5-5.5v-11L12 1Zm0 2.3 7.1 4.1L12 11.5 4.9 7.4 12 3.3ZM4.5 9.1l6.5 3.8v7.5l-6.5-3.8V9.1Zm8.5 11.3v-7.5l6.5-3.8v7.5L13 20.4Z" />
    </svg>
);
const ExitIcon = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M8 3h2v7H3V8h5V3Zm6 0h2v5h5v2h-7V3ZM3 14h7v7H8v-5H3v-2Zm11 0h7v2h-5v5h-2v-7Z" />
    </svg>
);
const FullIcon = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M3 3h7v2H5v5H3V3Zm11 0h7v7h-2V5h-5V3ZM3 14h2v5h5v2H3v-7Zm16 0h2v7h-7v-2h5v-5Z" />
    </svg>
);

/**
 * @param {{ title: string, models: { id: number, title: string, src: string, orbit?: string|null, target?: string|null, credit?: string|null }[], cover?: React.ReactNode }} props
 */
export default function Tour3D({ title, models, cover }) {
    const [tab, setTab] = useState(0);
    const [stage, setStage] = useState("cover"); // cover → loading-lib → viewer | error
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);
    const [full, setFull] = useState(false); // true while in full screen (real or stretched)
    const [stretched, setStretched] = useState(false); // iPhone fallback
    const wrap = useRef(null);
    const viewer = useRef(null);
    const tabs = useRef([]);
    const m = models[tab];

    async function open() {
        setStage("loading-lib");
        try {
            await loadViewer();
            setStage("viewer");
        } catch {
            setStage("error");
        }
    }

    // listen to the viewer's own events (custom element → addEventListener)
    useEffect(() => {
        const el = viewer.current;
        if (stage !== "viewer" || !el) return;
        const onLoad = () => setLoaded(true);
        const onError = () => setFailed(true);
        el.addEventListener("load", onLoad);
        el.addEventListener("error", onError);
        return () => {
            el.removeEventListener("load", onLoad);
            el.removeEventListener("error", onError);
        };
    }, [stage]);

    function choose(i, focus = false) {
        if (i === tab) return;
        setTab(i);
        setLoaded(false);
        setFailed(false);
        if (focus) tabs.current[i]?.focus();
    }
    function onKey(e) {
        const n = models.length;
        const k = { ArrowRight: (tab + 1) % n, ArrowLeft: (tab - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault();
        choose(k, true);
    }
    // real full screen: keep the button icon in step (also when the visitor leaves with Esc / back gesture)
    useEffect(() => {
        const sync = () => setFull(Boolean(document.fullscreenElement || document.webkitFullscreenElement) || stretched);
        document.addEventListener("fullscreenchange", sync);
        document.addEventListener("webkitfullscreenchange", sync);
        return () => {
            document.removeEventListener("fullscreenchange", sync);
            document.removeEventListener("webkitfullscreenchange", sync);
        };
    }, [stretched]);

    // iPhone fallback: lock page scroll while stretched, Esc closes
    useEffect(() => {
        if (!stretched) return;
        const html = document.documentElement;
        const before = html.style.overflow;
        html.style.overflow = "hidden";
        document.body.classList.add("tour3d-lock");
        const onKey = (e) => e.key === "Escape" && closeStretched();
        document.addEventListener("keydown", onKey);
        return () => {
            html.style.overflow = before;
            document.body.classList.remove("tour3d-lock");
            document.removeEventListener("keydown", onKey);
        };
    }, [stretched]);

    function closeStretched() {
        setStretched(false);
        setFull(false);
    }

    async function fullscreen() {
        const el = wrap.current;
        if (!el) return;
        if (stretched) return closeStretched();
        if (document.fullscreenElement || document.webkitFullscreenElement) {
            (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
            return;
        }
        const enter = el.requestFullscreen || el.webkitRequestFullscreen;
        if (enter && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
            try {
                await enter.call(el);
                return;
            } catch {
                // refused → fall back to stretching below
            }
        }
        setStretched(true);
        setFull(true);
    }

    const credits = [...new Set(models.map((x) => x.credit).filter(Boolean))];

    return (
        <div className="tour3d">
            {models.length > 1 ? (
                <div className="tour3d-tabs" role="tablist" aria-label="3D views" onKeyDown={onKey}>
                    {models.map((x, i) => (
                        <button
                            key={x.id}
                            ref={(el) => (tabs.current[i] = el)}
                            type="button"
                            role="tab"
                            id={`tour3d-tab-${x.id}`}
                            aria-selected={i === tab}
                            aria-controls="tour3d-panel"
                            tabIndex={i === tab ? 0 : -1}
                            className={i === tab ? "active" : undefined}
                            onClick={() => choose(i)}
                        >
                            {x.title}
                        </button>
                    ))}
                </div>
            ) : null}

            <div
                className={`tour3d-stage${stretched ? " is-full" : ""}`}
                id="tour3d-panel"
                ref={wrap}
                {...(models.length > 1 ? { role: "tabpanel", "aria-labelledby": `tour3d-tab-${m.id}` } : {})}
            >
                {stage === "viewer" ? (
                    <>
                        <model-viewer
                            ref={viewer}
                            key="mv"
                            src={m.src}
                            alt={`3D model of ${title} — ${m.title}. Drag to turn, pinch or scroll to zoom.`}
                            camera-controls=""
                            touch-action="pan-y"
                            interaction-prompt="auto"
                            tone-mapping="neutral"
                            shadow-intensity="0"
                            camera-orbit={m.orbit || undefined}
                            camera-target={m.target || undefined}
                            min-camera-orbit="auto auto 0.5m"
                            max-camera-orbit="auto auto 80m"
                            field-of-view={m.orbit ? "35deg" : undefined}
                            max-field-of-view="80deg"
                            style={{ width: "100%", height: "100%", background: "linear-gradient(#cfdcec, #f3f5f7)" }}
                        />
                        {!loaded && !failed ? (
                            <p className="tour3d-note" role="status">
                                Loading {m.title}…
                            </p>
                        ) : null}
                        {failed ? (
                            <p className="tour3d-note" role="alert">
                                This 3D model could not be loaded. Please try again later.
                            </p>
                        ) : null}
                        <button type="button" className="tour3d-full" onClick={fullscreen} aria-label={full ? "Exit full screen" : "Full screen 3D view"}>
                            {full ? <ExitIcon /> : <FullIcon />}
                        </button>
                    </>
                ) : (
                    <>
                        {cover}
                        <div className="tour3d-cover">
                            <button type="button" className="tour3d-open" onClick={open} disabled={stage === "loading-lib"}>
                                <CubeIcon />
                                <span>{stage === "loading-lib" ? "Loading 3D viewer…" : stage === "error" ? "Try again" : "Explore in 3D"}</span>
                            </button>
                            {stage === "error" ? (
                                <p className="tour3d-hint" role="alert">
                                    The 3D viewer could not be loaded. Check your connection and try again.
                                </p>
                            ) : (
                                <p className="tour3d-hint">Spin, zoom and look around — works with mouse, touch and keyboard.</p>
                            )}
                        </div>
                    </>
                )}
            </div>

            {credits.length ? (
                <p className="tour3d-credit">
                    {credits.map((c, i) => (
                        <span key={i}>
                            {i ? " " : ""}
                            {c}
                        </span>
                    ))}
                </p>
            ) : null}
        </div>
    );
}