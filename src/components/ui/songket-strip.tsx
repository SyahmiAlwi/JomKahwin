import { useId } from "react";

/* Songket / batik ornaments, drawn exactly like the rose & sage design kit. */

export function SongketStrip({
  height = 14,
  color = "#C3D3BE",
  accent = "#6F8A6C",
  className = "",
}: {
  height?: number;
  color?: string;
  accent?: string;
  className?: string;
}) {
  const id = `ssk-${useId().replace(/:/g, "")}`;
  return (
    <svg
      width="100%"
      height={height}
      viewBox="0 0 240 22"
      preserveAspectRatio="none xMidYMid"
      style={{ display: "block" }}
      className={className}
      aria-hidden
    >
      <defs>
        <pattern id={id} x="0" y="0" width="24" height="22" patternUnits="userSpaceOnUse">
          <rect width="24" height="22" fill="transparent" />
          <path d="M12 3 L19 11 L12 19 L5 11 Z" fill="none" stroke={color} strokeWidth="0.8" />
          <path d="M12 7 L15 11 L12 15 L9 11 Z" fill={color} opacity="0.8" />
          <circle cx="12" cy="11" r="1" fill={accent} />
          <path d="M0 11 L5 11 M19 11 L24 11" stroke={color} strokeWidth="0.6" />
          <circle cx="0" cy="11" r="0.9" fill={color} />
          <circle cx="24" cy="11" r="0.9" fill={color} />
        </pattern>
      </defs>
      <rect width="240" height="22" fill={`url(#${id})`} />
    </svg>
  );
}

export function MiniOrnament({ size = 18, color = "#9DB59A" }: { size?: number; color?: string }) {
  return (
    <svg width={size * 3} height={size} viewBox="0 0 60 20" aria-hidden>
      <g fill="none" stroke={color} strokeWidth="0.9">
        <line x1="0" y1="10" x2="20" y2="10" />
        <line x1="40" y1="10" x2="60" y2="10" />
        <path d="M22 10 L26 6 L30 10 L26 14 Z" fill={color} fillOpacity="0.5" />
        <circle cx="34" cy="10" r="2.5" />
        <circle cx="34" cy="10" r="0.8" fill={color} />
        <circle cx="20" cy="10" r="1" fill={color} />
        <circle cx="40" cy="10" r="1" fill={color} />
      </g>
    </svg>
  );
}

/** Ornate corner flourish. */
export function Flourish({ size = 28, color = "#9DB59A", flip = false }: { size?: number; color?: string; flip?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ transform: flip ? "scaleX(-1)" : "none" }} aria-hidden>
      <g fill="none" stroke={color} strokeWidth="1" strokeLinecap="round">
        <path d="M2 2 L14 2 M2 2 L2 14" />
        <path d="M2 6 Q8 6 8 12 Q8 8 12 8" />
        <path d="M6 2 Q6 8 12 8" />
        <circle cx="14" cy="2" r="0.8" fill={color} />
        <circle cx="2" cy="14" r="0.8" fill={color} />
        <circle cx="8" cy="8" r="1.4" fill={color} opacity="0.4" />
      </g>
    </svg>
  );
}

/** Full-page diamond background pattern ("subtle" intensity). */
export function BgPattern({ opacity = 0.04 }: { opacity?: number }) {
  return (
    <svg
      width="100%"
      height="100%"
      style={{ position: "fixed", inset: 0, opacity, pointerEvents: "none", zIndex: 0 }}
      aria-hidden
    >
      <defs>
        <pattern id="jk-bg-pat" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
          <path d="M30 5 L55 30 L30 55 L5 30 Z" fill="none" stroke="#9C4D63" strokeWidth="0.6" />
          <path d="M30 15 L45 30 L30 45 L15 30 Z" fill="none" stroke="#6F8A6C" strokeWidth="0.5" />
          <circle cx="30" cy="30" r="2" fill="#6F8A6C" />
          <circle cx="0" cy="30" r="1" fill="#9C4D63" />
          <circle cx="60" cy="30" r="1" fill="#9C4D63" />
          <circle cx="30" cy="0" r="1" fill="#9C4D63" />
          <circle cx="30" cy="60" r="1" fill="#9C4D63" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#jk-bg-pat)" />
    </svg>
  );
}
