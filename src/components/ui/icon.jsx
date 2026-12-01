// src/components/ui/icon.jsx
// Font Awesome icons as inline SVG (the old site's fontawesome.js turned <i class="fa-…"> into the same SVGs).
// No icon font is downloaded; each icon costs a few hundred bytes. Import the icon you need from
// @fortawesome/free-solid-svg-icons or @fortawesome/free-brands-svg-icons and pass it as `icon`.

/** @param {{ icon: { iconName: string, icon: [number, number, any, any, string | string[]] }, className?: string, title?: string }} props */
export default function Icon({ icon, className = "", title }) {
  const [w, h, , , path] = icon.icon;
  const d = Array.isArray(path) ? path.join(" ") : path;
  return (
    <svg
      className={`svg-inline--fa fa-${icon.iconName} ${className}`.trim()}
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-hidden={title ? undefined : "true"}
      aria-label={title}
      focusable="false"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path fill="currentColor" d={d} />
    </svg>
  );
}
