/* Budget category icons + colours, 1:1 with the artifact's BAJET_CAT_META / CatIcon. */

export const BAJET_CAT_META: Record<string, { color: string; icon: string }> = {
  Sumber: { color: "#7E9C7A", icon: "wallet" },
  Tempat: { color: "#8AA6B8", icon: "building" },
  Makanan: { color: "#E39A7E", icon: "plate" },
  Hiasan: { color: "#D4738A", icon: "flower" },
  Pakaian: { color: "#6F8A6C", icon: "shirt" },
  Adat: { color: "#A8566C", icon: "gift" },
  Hiburan: { color: "#9C4D63", icon: "tag" },
  Lain: { color: "#7A6168", icon: "tag" },
};

const MATCH: [RegExp, keyof typeof BAJET_CAT_META][] = [
  [/tempat|dewan|venue|hall|khemah|tent|lokasi/i, "Tempat"],
  [/makan|katering|catering|food|kek|cake|minum/i, "Makanan"],
  [/hias|pelamin|bunga|flower|deco|dekor/i, "Hiasan"],
  [/pakai|baju|busana|dress|attire|mekap|make ?up|andam/i, "Pakaian"],
  [/adat|hantaran|mas kahwin|mahar|dowry|cincin|ring|door ?gift|cenderahati|gift/i, "Adat"],
  [/hibur|emcee|dj|muzik|music|band|photo|foto|gambar|video|kugiran/i, "Hiburan"],
  [/sumber|tabung|simpan|saving|income/i, "Sumber"],
];
const CYCLE = ["#8AA6B8", "#E39A7E", "#D4738A", "#6F8A6C", "#A8566C", "#9C4D63", "#7E9C7A", "#7A6168"];

/** Colour + icon for a category name (keyword match, else a stable palette colour). */
export function catMeta(name: string, i = 0) {
  const exact = BAJET_CAT_META[name];
  if (exact) return exact;
  const hit = MATCH.find(([re]) => re.test(name));
  if (hit) return BAJET_CAT_META[hit[1]];
  return { color: CYCLE[i % CYCLE.length], icon: "tag" };
}

export function CatIcon({ kind, color = "#FDF5F2", size = 18 }: { kind: string; color?: string; size?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (kind) {
    case "wallet":
      return <svg {...p}><path d="M3 7a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" /><path d="M16 12h3" /><path d="M3 7l8-3 5 3" /></svg>;
    case "building":
      return <svg {...p}><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2" /></svg>;
    case "plate":
      return <svg {...p}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5.5" /></svg>;
    case "flower":
      return <svg {...p}><circle cx="12" cy="12" r="2.5" /><path d="M12 5a3 3 0 11-3 3M12 19a3 3 0 113-3M5 12a3 3 0 113-3M19 12a3 3 0 11-3 3" /></svg>;
    case "shirt":
      return <svg {...p}><path d="M4 7l4-3 2 2h4l2-2 4 3-2 4h-2v9H8v-9H6z" /></svg>;
    case "gift":
      return <svg {...p}><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M5 12v9h14v-9M12 8v13M9 8a2 2 0 110-4c2 0 3 4 3 4M15 8a2 2 0 100-4c-2 0-3 4-3 4" /></svg>;
    default:
      return <svg {...p}><path d="M20 13.5L13.5 20a2 2 0 01-2.83 0L4 13.34V4h9.34L20 10.67a2 2 0 010 2.83z" /><circle cx="8" cy="8" r="1.2" /></svg>;
  }
}
