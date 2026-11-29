/** E-Kad colour themes. Shared by the public card and the editor's picker. */

export type EkadThemeId = "zamrud" | "mawar" | "malam" | "putih";

export type EkadTheme = {
  id: EkadThemeId;
  name: string;
  /** Page background behind the card. */
  bg: string;
  /** Card surface. */
  card: string;
  /** Cover / hero block. */
  hero: string;
  heroText: string;
  /** Headings, buttons, links. */
  primary: string;
  /** Text on primary buttons. */
  onPrimary: string;
  /** Ornaments, small caps, dividers. */
  accent: string;
  ink: string;
  muted: string;
  line: string;
  /** Input surface on this card. */
  field: string;
  decline: string;
};

export const EKAD_THEMES: Record<EkadThemeId, EkadTheme> = {
  zamrud: {
    id: "zamrud",
    name: "Zamrud",
    bg: "#EFE5CC",
    card: "#FFFDF8",
    hero: "#0F4C3A",
    heroText: "#FBF5E7",
    primary: "#0F4C3A",
    onPrimary: "#FBF5E7",
    accent: "#C9A961",
    ink: "#1F1A12",
    muted: "#6B6045",
    line: "rgba(15,76,58,0.14)",
    field: "#FFFDF8",
    decline: "#7A1F1F",
  },
  mawar: {
    id: "mawar",
    name: "Mawar",
    bg: "#F3E3E1",
    card: "#FFFBFA",
    hero: "#7A2E45",
    heroText: "#FFF4F2",
    primary: "#7A2E45",
    onPrimary: "#FFF4F2",
    accent: "#D7A49A",
    ink: "#2B1A1E",
    muted: "#7C5F64",
    line: "rgba(122,46,69,0.14)",
    field: "#FFFBFA",
    decline: "#6B4A1F",
  },
  malam: {
    id: "malam",
    name: "Malam",
    bg: "#0B1624",
    card: "#13233A",
    hero: "#0E1C2F",
    heroText: "#F3EBD8",
    primary: "#E2C989",
    onPrimary: "#14223A",
    accent: "#C9A961",
    ink: "#F3EBD8",
    muted: "#A9B4C2",
    line: "rgba(226,201,137,0.18)",
    field: "#1A2D48",
    decline: "#E39A9A",
  },
  putih: {
    id: "putih",
    name: "Putih",
    bg: "#F2F0EA",
    card: "#FFFFFF",
    hero: "#FFFFFF",
    heroText: "#222222",
    primary: "#2A2A2A",
    onPrimary: "#FFFFFF",
    accent: "#B59A5B",
    ink: "#222222",
    muted: "#6E6A60",
    line: "rgba(0,0,0,0.10)",
    field: "#FFFFFF",
    decline: "#8A2B2B",
  },
};

export function getTheme(id: string | null | undefined): EkadTheme {
  return EKAD_THEMES[(id as EkadThemeId) ?? "zamrud"] ?? EKAD_THEMES.zamrud;
}

export const DEFAULT_GREETING =
  "Dengan penuh kesyukuran ke hadrat Ilahi, kami dengan segala hormatnya menjemput Dato' | Datin | Tuan | Puan | Encik | Cik seisi keluarga hadir ke majlis perkahwinan putera dan puteri kami.";
