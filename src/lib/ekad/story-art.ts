/* Instagram Story templates (1080×1920) drawn on a canvas, so they export as a PNG
   that the share sheet can hand to Instagram → Story. Pure drawing, no DOM.

   Design rule: the story is a frame, not a poster. Text stays small and sits in a
   top band and a bottom band; the middle (roughly y 700–1300) is left clear for the
   photo or sticker people add on top in Instagram. */

export const STORY_W = 1080;
export const STORY_H = 1920;

export type StoryData = {
  bride: string;
  groom: string;
  /** ISO date or null. */
  date: string | null;
  ayat: Ayat | null;
  wish: string;
  from: string;
  /** Card theme colours, for the "Ikut kad" design. */
  theme: Record<string, string>;
};

/** `ar` is a short excerpt, so it fits on one line. `ms` is shown only in the picker. */
export type Ayat = { ar: string; ms: string; ref: string };

export const AYAT: Record<string, Ayat & { label: string }> = {
  rum21: {
    label: "Ar-Rum : 21",
    ar: "وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً",
    ms: "…dan dijadikan-Nya antara kamu rasa kasih dan sayang.",
    ref: "Ar-Rum : 21",
  },
  zariyat49: {
    label: "Az-Zariyat : 49",
    ar: "وَمِن كُلِّ شَيْءٍ خَلَقْنَا زَوْجَيْنِ",
    ms: "Dan segala sesuatu Kami ciptakan berpasang-pasangan…",
    ref: "Az-Zariyat : 49",
  },
  naba8: {
    label: "An-Naba' : 8",
    ar: "وَخَلَقْنَاكُمْ أَزْوَاجًا",
    ms: "Dan Kami ciptakan kamu berpasang-pasangan.",
    ref: "An-Naba' : 8",
  },
  furqan74: {
    label: "Al-Furqan : 74",
    ar: "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ",
    ms: "Wahai Tuhan kami, kurniakanlah kepada kami pasangan dan zuriat yang menjadi penyejuk mata…",
    ref: "Al-Furqan : 74",
  },
  doa: {
    label: "Doa pengantin",
    ar: "بَارَكَ اللَّهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ",
    ms: "Semoga Allah memberkatimu, melimpahkan keberkatan ke atasmu, dan menghimpunkan kamu berdua dalam kebaikan. (Abu Daud, at-Tirmizi)",
    ref: "Abu Daud · at-Tirmizi",
  },
};

export const WISHES = [
  "Selamat Pengantin Baru",
  "Bahagia hingga ke Jannah",
  "Sakinah, Mawaddah, Warahmah",
  "Barakallahu Lakuma",
];

export const STORY_DESIGNS = [
  { key: "noir", name: "Monogram Noir" },
  { key: "tarikh", name: "Tarikh Minimal" },
  { key: "taman", name: "Taman Ivory" },
  { key: "gerbang", name: "Gerbang Zamrud" },
  { key: "mawar", name: "Mawar Blush" },
  { key: "kad", name: "Ikut Kad" },
] as const;
export type StoryDesign = (typeof STORY_DESIGNS)[number]["key"];

/** Fonts every design uses. Arabic sample text makes the browser fetch Amiri's Arabic subset. */
export async function loadStoryFonts() {
  if (typeof document === "undefined" || !document.fonts) return;
  const want: [string, string][] = [
    ["400 80px 'Playfair Display'", "NA&"],
    ["italic 400 80px 'Playfair Display'", "NA&"],
    ["400 80px 'Cormorant Garamond'", "Ab12"],
    ["italic 400 80px 'Cormorant Garamond'", "Ab12"],
    ["500 80px 'Cinzel'", "AB12"],
    ["400 80px 'Great Vibes'", "Ab&"],
    ["400 80px 'Pinyon Script'", "Ab"],
    ["500 80px 'Montserrat'", "AB"],
    ["400 80px 'Amiri'", "بسم الله"],
  ];
  await Promise.allSettled(want.map(([f, s]) => document.fonts.load(f, s)));
}

/* ───────── date helpers ───────── */
const BULAN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
function dparts(iso: string | null) {
  if (!iso) return null;
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  const p = (n: number) => String(n).padStart(2, "0");
  return { dd: p(d), mm: p(m), yyyy: String(y), yy: String(y).slice(2), long: `${d} ${BULAN[m - 1]} ${y}` };
}
const initial = (s: string) => (s.trim().match(/\p{L}/u)?.[0] ?? "").toUpperCase();

/* ───────── text helpers ───────── */
type C = CanvasRenderingContext2D;
type TOpt = { size: number; family: string; color: string; weight?: number | string; italic?: boolean; align?: CanvasTextAlign; alpha?: number; spacing?: number; rtl?: boolean };

function font(c: C, o: TOpt) {
  c.font = `${o.italic ? "italic " : ""}${o.weight ?? 400} ${o.size}px '${o.family}', serif`;
  c.fillStyle = o.color;
  c.globalAlpha = o.alpha ?? 1;
  c.textBaseline = "alphabetic";
  c.direction = o.rtl ? "rtl" : "ltr";
}

/** Draws one line. Letter spacing is done by hand so it works on every browser. */
function text(c: C, s: string, x: number, y: number, o: TOpt) {
  if (!s) return;
  font(c, o);
  const align = o.align ?? "center";
  if (!o.spacing) {
    c.textAlign = align;
    c.fillText(s, x, y);
  } else {
    c.textAlign = "left";
    const chars = [...s];
    const w = chars.reduce((a, ch) => a + c.measureText(ch).width, 0) + o.spacing * (chars.length - 1);
    let cx = align === "center" ? x - w / 2 : align === "right" || align === "end" ? x - w : x;
    for (const ch of chars) { c.fillText(ch, cx, y); cx += c.measureText(ch).width + o.spacing; }
  }
  c.globalAlpha = 1;
  c.direction = "ltr";
}

/** Same as text(), but shrinks the font until it fits on one line. */
function fitText(c: C, s: string, x: number, y: number, maxW: number, o: TOpt) {
  if (!s) return;
  let size = o.size;
  font(c, { ...o, size });
  const extra = (o.spacing ?? 0) * [...s].length;
  while (size > 18 && c.measureText(s).width + extra > maxW) { size -= 2; font(c, { ...o, size }); }
  text(c, s, x, y, { ...o, size });
}

/** One small Arabic line with a tiny reference under it. */
function ayatLine(c: C, a: Ayat | null, x: number, y: number, maxW: number, color: string, o: { size?: number; align?: CanvasTextAlign; alpha?: number } = {}) {
  if (!a) return;
  const align = o.align ?? "center", alpha = o.alpha ?? 0.85;
  fitText(c, a.ar, x, y, maxW, { size: o.size ?? 38, family: "Amiri", color, align, alpha, rtl: true });
  text(c, a.ref.toUpperCase(), x, y + 44, { size: 16, family: "Montserrat", weight: 500, color, align, alpha: alpha * 0.6, spacing: 3 });
}

function brand(c: C, color: string, y = 1700) {
  text(c, "the.syinfinity", STORY_W / 2, y, { size: 18, family: "Montserrat", weight: 500, color, alpha: 0.3, spacing: 3 });
}

/* ───────── illustration helpers ───────── */
function leaf(c: C, x: number, y: number, len: number, ang: number, fill: string, stroke?: string) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, 0);
  c.bezierCurveTo(len * 0.3, -len * 0.32, len * 0.75, -len * 0.28, len, 0);
  c.bezierCurveTo(len * 0.75, len * 0.28, len * 0.3, len * 0.32, 0, 0);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) {
    c.strokeStyle = stroke; c.lineWidth = 2.2; c.stroke();
    c.beginPath(); c.moveTo(len * 0.05, 0); c.lineTo(len * 0.85, 0); c.lineWidth = 1.4; c.stroke();
  }
  c.restore();
}

/** Curved stem with alternating leaves. */
function sprig(c: C, x: number, y: number, ang: number, len: number, color: string, fill = "", bend = 0.25) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.strokeStyle = color; c.lineWidth = 2.6; c.lineCap = "round";
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * bend, len, 0); c.stroke();
  const n = Math.max(3, Math.round(len / 60));
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const px = len * t, py = -len * bend * 2 * t * (1 - t);
    const side = i % 2 ? -1 : 1;
    leaf(c, px, py, len * 0.22 * (1 - t * 0.45), side * 0.9 - 0.25, fill, color);
  }
  leaf(c, len, 0, len * 0.16, -0.1, fill, color);
  c.restore();
}

function blossom(c: C, x: number, y: number, r: number, petal: string, center: string, n = 5, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  for (let i = 0; i < n; i++) {
    c.save(); c.rotate((i / n) * Math.PI * 2);
    c.beginPath(); c.ellipse(0, -r * 0.58, r * 0.36, r * 0.58, 0, 0, Math.PI * 2);
    c.fillStyle = petal; c.fill(); c.restore();
  }
  c.beginPath(); c.arc(0, 0, r * 0.2, 0, Math.PI * 2); c.fillStyle = center; c.fill();
  c.restore();
}

function rose(c: C, x: number, y: number, r: number, fill: string, line: string) {
  c.save(); c.translate(x, y);
  const g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  g.addColorStop(0, line); g.addColorStop(1, fill);
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = g; c.globalAlpha = 0.9; c.fill(); c.globalAlpha = 1;
  c.strokeStyle = line; c.lineWidth = Math.max(2, r * 0.05); c.lineCap = "round";
  c.beginPath();
  for (let t = 0; t < Math.PI * 6; t += 0.08) {
    const rr = (r * 0.85 * t) / (Math.PI * 6);
    const px = Math.cos(t) * rr, py = Math.sin(t) * rr * 0.9;
    if (t === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.globalAlpha = 0.55; c.stroke(); c.globalAlpha = 1;
  c.restore();
}

function blob(c: C, x: number, y: number, r: number, color: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(255,255,255,0)");
  c.globalAlpha = alpha; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
}

function star4(c: C, x: number, y: number, r: number, color: string) {
  c.save(); c.translate(x, y); c.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 ? r * 0.28 : r;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  c.closePath(); c.fillStyle = color; c.fill(); c.restore();
}

/** Crescent cut with even-odd inside a clip, so no background colour shows. */
function crescent(c: C, x: number, y: number, r: number, color: string) {
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.arc(x + r * 0.42, y - r * 0.18, r * 0.86, 0, Math.PI * 2);
  c.fillStyle = color; c.fill("evenodd");
  c.restore();
}

function rings(c: C, x: number, y: number, r: number, color: string) {
  c.strokeStyle = color; c.lineWidth = 3;
  c.beginPath(); c.arc(x - r * 0.45, y, r, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(x + r * 0.45, y, r, 0, Math.PI * 2); c.stroke();
  star4(c, x - r * 0.45, y - r - 5, r * 0.35, color);
}

function rule(c: C, x: number, y: number, w: number, color: string, alpha = 0.5) {
  c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); c.globalAlpha = 1;
}

/* ───────── designs ───────── */
const CX = STORY_W / 2;
const names = (d: StoryData) => `${d.bride} & ${d.groom}`;

/** Black, a mid-size overlapping monogram up top; date, wish and verse in a quiet bottom band. */
function noir(c: C, d: StoryData) {
  const ink = "#FFFFFF";
  c.fillStyle = "#050505"; c.fillRect(0, 0, STORY_W, STORY_H);
  const a = initial(d.bride), b = initial(d.groom);
  text(c, a, CX + 38, 560, { size: 250, family: "Playfair Display", color: ink, align: "right" });
  text(c, b, CX - 38, 560, { size: 250, family: "Playfair Display", color: ink, align: "left" });
  c.strokeStyle = ink; c.lineWidth = 2; c.lineCap = "round";
  c.beginPath(); c.ellipse(CX + 18, 420, 20, 40, 0.55, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(CX + 1, 447); c.bezierCurveTo(CX - 22, 485, CX - 24, 535, CX - 3, 580); c.stroke();

  fitText(c, d.wish, CX, 1410, 760, { size: 64, family: "Pinyon Script", color: ink });
  const p = dparts(d.date);
  if (p) text(c, `${p.dd} . ${p.mm} . ${p.yyyy}`, CX, 1490, { size: 32, family: "Cinzel", color: ink, spacing: 10, alpha: 0.9 });
  ayatLine(c, d.ayat, CX, 1570, 640, ink, { size: 32, alpha: 0.7 });
  text(c, d.from && `— ${d.from}`, CX, 1665, { size: 26, family: "Cormorant Garamond", italic: true, color: ink, alpha: 0.6 });
  brand(c, ink, 1730);
}

/** Black, offset monogram with a swoosh; vertical date bottom-left, names bottom-right. */
function tarikh(c: C, d: StoryData) {
  const ink = "#F4F1EA";
  c.fillStyle = "#0A0A0A"; c.fillRect(0, 0, STORY_W, STORY_H);
  const a = initial(d.bride), b = initial(d.groom);
  text(c, a, CX - 40, 480, { size: 200, family: "Playfair Display", color: ink });
  text(c, b, CX + 45, 600, { size: 200, family: "Playfair Display", color: ink });
  c.strokeStyle = ink; c.lineWidth = 2.4; c.lineCap = "round";
  c.beginPath();
  c.moveTo(330, 470);
  c.bezierCurveTo(325, 390, 415, 365, 470, 390);
  c.bezierCurveTo(550, 428, 600, 520, 705, 528);
  c.lineTo(760, 525);
  c.stroke();

  const p = dparts(d.date);
  if (p) [p.dd, p.mm, p.yy].forEach((t, i) => text(c, t, 150, 1360 + i * 76, { size: 66, family: "Cormorant Garamond", color: ink, align: "left" }));
  const rx = 930;
  fitText(c, names(d), rx, 1420, 520, { size: 46, family: "Cormorant Garamond", italic: true, color: ink, align: "right" });
  fitText(c, d.wish, rx, 1500, 520, { size: 48, family: "Pinyon Script", color: ink, align: "right", alpha: 0.9 });
  ayatLine(c, d.ayat, rx, 1575, 520, ink, { size: 28, align: "right", alpha: 0.65 });
  text(c, d.from && `— ${d.from}`, rx, 1660, { size: 24, family: "Cormorant Garamond", italic: true, color: ink, align: "right", alpha: 0.55 });
  brand(c, ink, 1730);
}

/** Cream with botanical corners; verse up top, names and date at the bottom. */
function taman(c: C, d: StoryData) {
  const bg = "#F6F0E6", ink = "#4B4535", leafC = "#8A9A76", rose_ = "#7A4A45", petal = "#DDB0AA";
  c.fillStyle = bg; c.fillRect(0, 0, STORY_W, STORY_H);
  blob(c, 120, 220, 380, "#EEDFCD", 0.6);
  blob(c, 960, 1760, 420, "#E6EADB", 0.7);
  sprig(c, -20, 300, -0.55, 360, leafC, "rgba(138,154,118,0.14)");
  blossom(c, 170, 230, 36, petal, "#B5726B", 5, 0.3);
  blossom(c, 265, 165, 22, "#EBCDC6", "#B5726B", 5, 0.9);
  sprig(c, 1100, 1790, Math.PI + 0.4, 330, leafC, "rgba(138,154,118,0.14)");
  blossom(c, 930, 1800, 36, petal, "#B5726B", 5, 0.6);
  blossom(c, 835, 1850, 22, "#EBCDC6", "#B5726B", 5, 0.1);

  ayatLine(c, d.ayat, CX, 420, 620, ink, { size: 36, alpha: 0.75 });
  fitText(c, names(d), CX, 1440, 800, { size: 96, family: "Great Vibes", color: rose_ });
  const p = dparts(d.date);
  if (p) text(c, p.long.toUpperCase(), CX, 1510, { size: 22, family: "Montserrat", weight: 500, color: leafC, spacing: 6 });
  fitText(c, d.wish, CX, 1585, 700, { size: 36, family: "Cormorant Garamond", italic: true, color: ink, alpha: 0.8 });
  text(c, d.from && `— ${d.from}`, CX, 1640, { size: 24, family: "Cormorant Garamond", italic: true, color: ink, alpha: 0.55 });
  brand(c, ink, 1700);
}

/** Pointed (Islamic) arch path. */
function archPath(c: C, x0: number, x1: number, top: number, bottom: number, spring: number) {
  const mx = (x0 + x1) / 2;
  c.beginPath();
  c.moveTo(x0, bottom); c.lineTo(x0, spring);
  c.bezierCurveTo(x0, spring - (spring - top) * 0.55, mx - (mx - x0) * 0.25, top + 40, mx, top);
  c.bezierCurveTo(mx + (x1 - mx) * 0.25, top + 40, x1, spring - (spring - top) * 0.55, x1, spring);
  c.lineTo(x1, bottom);
}

/** Deep green with a thin gold arch as a photo frame; text only above and below it. */
function gerbang(c: C, d: StoryData) {
  const gold = "#D9BC7A", ink = "#F3EBD8";
  const g = c.createLinearGradient(0, 0, 0, STORY_H); g.addColorStop(0, "#0F3D30"); g.addColorStop(1, "#071F18");
  c.fillStyle = g; c.fillRect(0, 0, STORY_W, STORY_H);
  [[130, 330, 10], [950, 300, 13], [110, 1000, 7], [985, 1150, 9], [930, 1700, 7]].forEach(([x, y, r]) => star4(c, x, y, r, gold));
  archPath(c, 190, 890, 380, 1400, 680);
  c.strokeStyle = gold; c.lineWidth = 3; c.stroke();
  archPath(c, 208, 872, 405, 1400, 690);
  c.lineWidth = 1; c.globalAlpha = 0.5; c.stroke(); c.globalAlpha = 1;
  c.strokeStyle = gold; c.lineWidth = 3; c.beginPath(); c.moveTo(170, 1400); c.lineTo(910, 1400); c.stroke();
  crescent(c, CX, 335, 20, gold);

  ayatLine(c, d.ayat, CX, 200, 700, gold, { size: 34, alpha: 0.85 });
  fitText(c, names(d), CX, 1500, 760, { size: 66, family: "Playfair Display", italic: true, color: ink });
  const p = dparts(d.date);
  if (p) text(c, `${p.dd} · ${p.mm} · ${p.yyyy}`, CX, 1565, { size: 26, family: "Cinzel", color: gold, spacing: 8 });
  fitText(c, d.wish, CX, 1645, 700, { size: 48, family: "Great Vibes", color: gold });
  text(c, d.from && `— ${d.from}`, CX, 1700, { size: 24, family: "Cormorant Garamond", italic: true, color: ink, alpha: 0.6 });
  brand(c, ink, 1760);
}

/** Soft blush with roses in two corners; rings + names up top, wish at the bottom. */
function mawar(c: C, d: StoryData) {
  const ink = "#6E3B48", rose1 = "#E8A3AE", rose2 = "#C76F82", sage = "#8FA889";
  c.fillStyle = "#FBEFEC"; c.fillRect(0, 0, STORY_W, STORY_H);
  blob(c, 950, 240, 480, "#F4C9CF", 0.8);
  blob(c, 120, 1720, 500, "#F7DCCB", 0.8);
  sprig(c, 1080, 140, Math.PI - 0.35, 300, sage, "rgba(143,168,137,0.3)");
  rose(c, 930, 250, 74, rose1, rose2);
  rose(c, 1025, 355, 48, "#F2C2C8", rose2);
  blossom(c, 830, 180, 26, "#FFFFFF", "#E7B04F", 5, 0.4);
  sprig(c, 0, 1790, -0.35, 300, sage, "rgba(143,168,137,0.3)");
  rose(c, 150, 1680, 74, rose1, rose2);
  rose(c, 55, 1575, 48, "#F2C2C8", rose2);
  blossom(c, 255, 1760, 26, "#FFFFFF", "#E7B04F", 5, 0.2);

  rings(c, CX, 360, 28, rose2);
  fitText(c, names(d).toUpperCase(), CX, 470, 700, { size: 34, family: "Cinzel", weight: 500, color: rose2, spacing: 5 });
  const p = dparts(d.date);
  if (p) text(c, p.long, CX, 525, { size: 28, family: "Cormorant Garamond", italic: true, color: ink, alpha: 0.8 });
  fitText(c, d.wish, CX, 1440, 760, { size: 84, family: "Great Vibes", color: ink });
  ayatLine(c, d.ayat, CX, 1530, 600, ink, { size: 30, alpha: 0.65 });
  text(c, d.from && `— ${d.from}`, CX, 1620, { size: 24, family: "Cormorant Garamond", italic: true, color: ink, alpha: 0.6 });
  brand(c, ink, 1690);
}

/** The couple's own card colours, with a thin double frame. */
function kad(c: C, d: StoryData) {
  const t = d.theme;
  const bg = t.coverColor || t.card || "#FDF5F2", ink = t.ink || "#4A3539", acc = t.accent || "#9C4D63", soft = t.soft || "#9DB59A";
  c.fillStyle = bg; c.fillRect(0, 0, STORY_W, STORY_H);
  c.strokeStyle = soft; c.lineWidth = 2; c.strokeRect(90, 240, STORY_W - 180, 1440);
  c.lineWidth = 1; c.globalAlpha = 0.6; c.strokeRect(106, 256, STORY_W - 212, 1408); c.globalAlpha = 1;
  sprig(c, 96, 248, 0.45, 220, soft, "");
  sprig(c, STORY_W - 96, 1672, Math.PI + 0.45, 220, soft, "");
  blossom(c, 118, 268, 20, acc, bg, 6, 0.2);
  blossom(c, STORY_W - 118, 1652, 20, acc, bg, 6, 0.5);

  ayatLine(c, d.ayat, CX, 400, 620, acc, { size: 34, alpha: 0.8 });
  fitText(c, names(d), CX, 1420, 760, { size: 92, family: "Great Vibes", color: acc });
  const p = dparts(d.date);
  if (p) text(c, p.long.toUpperCase(), CX, 1490, { size: 22, family: "Montserrat", weight: 500, color: soft, spacing: 6 });
  rule(c, CX, 1530, 120, soft);
  fitText(c, d.wish, CX, 1590, 680, { size: 36, family: "Cormorant Garamond", italic: true, color: ink, alpha: 0.8 });
  text(c, d.from && `— ${d.from}`, CX, 1640, { size: 24, family: "Cormorant Garamond", italic: true, color: ink, alpha: 0.55 });
  brand(c, ink, 1760);
}

const DRAW: Record<StoryDesign, (c: C, d: StoryData) => void> = { noir, tarikh, taman, gerbang, mawar, kad };

export function drawStory(canvas: HTMLCanvasElement, design: StoryDesign, d: StoryData) {
  canvas.width = STORY_W; canvas.height = STORY_H;
  const c = canvas.getContext("2d");
  if (!c) return;
  c.save();
  c.clearRect(0, 0, STORY_W, STORY_H);
  DRAW[design](c, d);
  c.restore();
}
