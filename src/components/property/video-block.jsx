// src/components/property/video-block.jsx
"use client";
// "Play Video" box (old property-details.blade.php):
//   • uploaded video file → poster + play button → <video controls>
//   • YouTube link        → thumbnail + play button → YouTube player (loaded only on click); if the owner blocks
//                           embedding (errors 101 / 150) a "Watch on YouTube" link is shown instead
//   • Facebook link       → Facebook's video player (loaded lazily)
import { useEffect, useRef, useState } from "react";
import { Svg } from "@/components/ui/svg";

function PlayIcon({ size }) {
  return <Svg name="play" size={size} />;
}

function YouTube({ id, watchUrl }) {
  const [state, setState] = useState("thumb"); // thumb | player | blocked
  const [thumb, setThumb] = useState(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);
  const holder = useRef(null);

  useEffect(() => {
    if (state !== "player") return;
    const create = () => {
      // eslint-disable-next-line no-new
      new window.YT.Player(holder.current, {
        videoId: id,
        width: "100%",
        height: "100%",
        playerVars: { autoplay: 1, rel: 0 },
        events: {
          onReady: (e) => {
            const f = e.target.getIframe();
            Object.assign(f.style, { width: "100%", height: "100%", position: "absolute", inset: "0" });
            f.title = "Property video";
          },
          onError: (e) => (e.data === 101 || e.data === 150) && setState("blocked"),
        },
      });
    };
    if (window.YT?.Player) return create();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      create();
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      document.head.append(s);
    }
  }, [state, id]);

  return (
    <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 8, overflow: "hidden", background: "#000" }}>
      {state === "thumb" ? (
        <button
          type="button"
          onClick={() => setState("player")}
          aria-label="Play video"
          style={{ position: "absolute", inset: 0, cursor: "pointer", border: 0, padding: 0, background: "none", width: "100%" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumb}
            onLoad={(e) => e.currentTarget.naturalWidth < 200 && setThumb(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)}
            onError={() => setThumb(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)}
            alt=""
            loading="lazy"
            decoding="async"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: 0.85 }}
          />
          <span className="popup-youtube" style={{ pointerEvents: "none" }}>
            <PlayIcon />
          </span>
        </button>
      ) : null}
      {state === "player" ? (
        <div style={{ position: "absolute", inset: 0 }}>
          <div ref={holder} style={{ width: "100%", height: "100%" }} />
        </div>
      ) : null}
      {state === "blocked" ? (
        <div style={{ position: "absolute", inset: 0, background: "#111", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="yt-watch-link"
            style={{ display: "inline-flex", alignItems: "center", gap: 10, whiteSpace: "nowrap", fontSize: 15, color: "#fff", fontWeight: 600 }}
          >
            <span className="popup-youtube" style={{ position: "static", transform: "none", width: 56, height: 56, pointerEvents: "none", flexShrink: 0 }}>
              <PlayIcon size={24} />
            </span>
            Watch on YouTube
          </a>
        </div>
      ) : null}
    </div>
  );
}

function LocalVideo({ src, type, poster }) {
  const [playing, setPlaying] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (playing) ref.current?.play();
  }, [playing]);
  return playing ? (
    <video ref={ref} style={{ width: "100%", height: "auto", background: "#000", borderRadius: 8 }} controls controlsList="nodownload">
      <source src={src} type={type} />
      Your browser does not support the video tag.
    </video>
  ) : (
    <div style={{ position: "relative" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster} alt="" loading="lazy" style={{ width: "100%", height: "auto", display: "block", cursor: "pointer" }} onClick={() => setPlaying(true)} />
      <button type="button" className="popup-youtube" aria-label="Play video" onClick={() => setPlaying(true)}>
        <PlayIcon />
      </button>
    </div>
  );
}

/** @param {{ kind: "file"|"youtube"|"facebook", src: string, youtubeId?: string, mime?: string, poster?: string }} props */
export default function VideoBlock({ kind, src, youtubeId, mime, poster }) {
  return (
    <div className="vide-images">
      <div className="img1" id="videoContainer">
        {kind === "file" ? <LocalVideo src={src} type={mime} poster={poster} /> : null}
        {kind === "youtube" ? <YouTube id={youtubeId} watchUrl={src} /> : null}
        {kind === "facebook" ? (
          <iframe
            src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(src)}&show_text=false&width=640`}
            title="Property video"
            width="100%"
            height="420"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
            allowFullScreen
            style={{ border: 0, borderRadius: 8, display: "block" }}
          />
        ) : null}
      </div>
    </div>
  );
}
