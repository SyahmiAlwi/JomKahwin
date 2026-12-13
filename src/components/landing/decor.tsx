/* Flowers and falling petals for the landing page. Purely decorative: hidden from screen readers. */

type LeafProps = { x: number; y: number; l: number; r: number; c: string };
const Leaf = ({ x, y, l, r, c }: LeafProps) => (
  <path
    d={`M0 0Q${l * 0.5} ${-l * 0.38} ${l} 0Q${l * 0.5} ${l * 0.38} 0 0z`}
    fill={c}
    transform={`translate(${x} ${y}) rotate(${r})`}
  />
);

const Rose = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill="#C97A8E" />
    <circle r={r * 0.78} fill="#B4687D" />
    <path d={`M${-r * 0.55} 0A${r * 0.55} ${r * 0.55} 0 1 1 ${r * 0.55} 0`} fill="none" stroke="#F3DED8" strokeWidth="1.4" strokeOpacity="0.75" />
    <path d={`M${-r * 0.32} ${r * 0.1}A${r * 0.32} ${r * 0.32} 0 1 0 ${r * 0.3} 0`} fill="none" stroke="#F3DED8" strokeWidth="1.2" strokeOpacity="0.75" />
    <circle r={r * 0.14} fill="#86405A" />
  </g>
);

const Blossom = ({ x, y, r, petal, core }: { x: number; y: number; r: number; petal: string; core: string }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse key={a} cx="0" cy={-r * 0.55} rx={r * 0.45} ry={r * 0.6} fill={petal} transform={`rotate(${a})`} />
    ))}
    <circle r={r * 0.3} fill={core} />
  </g>
);

const BABY_BREATH: [number, number][] = [[0, 0], [10, -8], [18, 4], [6, 12], [-8, 8]];

/** A small bouquet: roses, blossoms and sage leaves. `flip` mirrors it for the right-hand corner. */
export function Bouquet({ className, flip }: { className?: string; flip?: boolean }) {
  return (
    <svg className={className} viewBox="-90 -90 180 180" aria-hidden="true" focusable="false">
      <g transform={flip ? "scale(-1 1)" : undefined}>
        <Leaf x={0} y={0} l={72} r={-150} c="#9DB59A" />
        <Leaf x={0} y={0} l={66} r={-100} c="#6F8A6C" />
        <Leaf x={0} y={0} l={62} r={-20} c="#9DB59A" />
        <Leaf x={0} y={0} l={58} r={40} c="#88A385" />
        <Leaf x={0} y={0} l={50} r={95} c="#6F8A6C" />
        <Rose x={-14} y={-10} r={26} />
        <Rose x={26} y={16} r={18} />
        <Blossom x={36} y={-28} r={14} petal="#F3C9D2" core="#C9A961" />
        <Blossom x={-42} y={22} r={12} petal="#FFFBF9" core="#C9A961" />
        <g fill="#FFFBF9" stroke="#E7B7C2" strokeWidth="0.8">
          {BABY_BREATH.map(([dx, dy]) => <circle key={`a${dx}${dy}`} cx={-32 + dx} cy={-42 + dy} r="2.8" />)}
          {BABY_BREATH.map(([dx, dy]) => <circle key={`b${dx}${dy}`} cx={50 + dx} cy={32 + dy} r="2.8" />)}
        </g>
      </g>
    </svg>
  );
}

// Fixed values, so the server and the browser render the same petals.
const PETALS = Array.from({ length: 14 }, (_, i) => ({
  left: (i * 37 + 7) % 100,
  delay: (i * 1.7) % 12,
  duration: 13 + ((i * 3) % 9),
  size: 9 + ((i * 5) % 9),
  drift: (i % 2 ? 1 : -1) * (30 + ((i * 13) % 50)),
}));

/** Petals drifting down the hero. Stops under prefers-reduced-motion (landing.css). */
export function Petals() {
  return (
    <div className="lx-petals" aria-hidden="true">
      {PETALS.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.35,
            animationDelay: `-${p.delay}s`,
            animationDuration: `${p.duration}s`,
            ["--drift" as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
