export function SongketStrip({
  height = 14,
  color = "#C9A961",
  accent = "#9A7B2A",
  className = "",
}: {
  height?: number;
  color?: string;
  accent?: string;
  className?: string;
}) {
  const id = `ssk-${Math.random().toString(36).slice(2, 7)}`;
  return (
    <svg
      width="100%"
      height={height}
      viewBox="0 0 240 22"
      preserveAspectRatio="none xMidYMid"
      style={{ display: "block" }}
      className={className}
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

export function MiniOrnament({ size = 18, color = "#C9A961" }: { size?: number; color?: string }) {
  return (
    <svg width={size * 3} height={size} viewBox="0 0 60 20">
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
