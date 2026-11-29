/** What the on-card editor (E-Kad studio) can change. Stored in `weddings.ekad_style`. */

export type EkadFont = "klasik" | "elegan" | "skrip" | "moden";

export type SectionKey = "invitation" | "details" | "countdown" | "schedule" | "note" | "rsvp" | "wishes" | "contacts";

export const SECTION_LABELS: Record<SectionKey, string> = {
  invitation: "Jemputan",
  details: "Butiran majlis",
  countdown: "Kiraan detik",
  schedule: "Aturcara",
  note: "Nota",
  rsvp: "RSVP",
  wishes: "Ucapan",
  contacts: "Hubungi",
};

export const DEFAULT_ORDER: SectionKey[] = ["invitation", "details", "countdown", "schedule", "note", "rsvp", "wishes", "contacts"];

/** Fixed wording on the card that couples can retype. */
export const DEFAULT_LABELS = {
  bismillah: "بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
  salam: "Assalamualaikum warahmatullahi wabarakatuh",
  detailsTitle: "Butiran Majlis",
  locationLabel: "Lokasi",
  countdownTitle: "Menghitung Hari",
  scheduleTitle: "Aturcara",
  rsvpTitle: "Sahkan Kehadiran",
  wishesTitle: "Ucapan",
  contactsTitle: "Hubungi",
  toLabel: "Kepada",
  openButton: "Buka kad",
  and: "&",
} as const;

export type LabelKey = keyof typeof DEFAULT_LABELS;

export type Align = "left" | "center" | "right";
export type Look = { size?: number; color?: string; align?: Align };

export type EkadStyle = {
  font?: EkadFont;
  text?: Partial<Record<LabelKey, string>>;
  look?: Record<string, Look>;
  order?: SectionKey[];
  hidden?: SectionKey[];
};

export const FONTS: { id: EkadFont; name: string; css: string }[] = [
  { id: "klasik", name: "Klasik", css: "var(--font-heading), serif" },
  { id: "elegan", name: "Elegan", css: "var(--font-ekad-elegan), serif" },
  { id: "skrip", name: "Skrip", css: "var(--font-ekad-skrip), cursive" },
  { id: "moden", name: "Moden", css: "var(--font-body), sans-serif" },
];

export const fontCss = (f: EkadFont | undefined) => (FONTS.find((x) => x.id === f) ?? FONTS[0]).css;

/** Sanitises whatever came from the DB into a usable order (new sections appended). */
export function sectionOrder(style: EkadStyle | null | undefined): SectionKey[] {
  const saved = (style?.order ?? []).filter((k): k is SectionKey => DEFAULT_ORDER.includes(k as SectionKey));
  return [...new Set([...saved, ...DEFAULT_ORDER])];
}

export const label = (style: EkadStyle | null | undefined, k: LabelKey) => style?.text?.[k]?.trim() || DEFAULT_LABELS[k];
