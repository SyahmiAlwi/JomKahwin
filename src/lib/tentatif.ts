/* Suggested programmes (cadangan tentatif) per event kind — from the design artifact. */

import type { CSSProperties } from "react";

export type Tentatif = { id: string; kinds: string[]; name: string; nameEn: string; note: string; noteEn: string; items: [string, string, string][] };

export const TENTATIF: Tentatif[] = [
  {
    id: "tunang", kinds: ["Tunang"], name: "Majlis tunang", nameEn: "Engagement", note: "Di rumah pihak perempuan, kira-kira 3 jam", noteEn: "At the bride's home, about 3 hours",
    items: [["10:00", "Ketibaan rombongan pihak lelaki", "Keluarga lelaki"], ["10:15", "Kata aluan wakil kedua-dua keluarga", "Wakil keluarga"], ["10:30", "Perbincangan tempoh bertunang & hantaran", "Wakil keluarga"], ["11:00", "Sarung cincin tunang", "Ibu / wakil pihak lelaki"], ["11:15", "Penyerahan dulang hantaran", "Pembawa dulang"], ["11:30", "Jamuan & sesi bergambar", "Jurugambar"], ["13:00", "Majlis bersurai", ""]],
  },
  {
    id: "akad-pagi", kinds: ["Akad"], name: "Akad nikah pagi", nameEn: "Morning akad nikah", note: "Di masjid atau rumah", noteEn: "At a mosque or home",
    items: [["08:30", "Ketibaan tetamu & keluarga pihak perempuan", "Penyambut tetamu"], ["09:00", "Ketibaan rombongan pengantin lelaki & dulang hantaran", "Keluarga lelaki"], ["09:15", "Jurunikah, wali & saksi mengambil tempat", "Ketua majlis"], ["09:30", "Khutbah nikah & lafaz akad", "Jurunikah & wali"], ["10:00", "Doa, sarung cincin & pembatalan air sembahyang", "Pengantin"], ["10:15", "Penyerahan hantaran & bergambar bersama keluarga", "Jurugambar"], ["10:45", "Jamuan ringan", "Katering"], ["12:00", "Majlis bersurai", ""]],
  },
  {
    id: "akad-malam", kinds: ["Akad"], name: "Akad nikah malam", nameEn: "Evening akad nikah", note: "Selepas solat Isyak", noteEn: "After Isyak prayer",
    items: [["20:30", "Ketibaan tetamu selepas Isyak", "Penyambut tetamu"], ["20:45", "Ketibaan rombongan pengantin lelaki", "Keluarga lelaki"], ["21:00", "Khutbah nikah & lafaz akad", "Jurunikah & wali"], ["21:30", "Sarung cincin & pembatalan air sembahyang", "Pengantin"], ["21:45", "Sesi bergambar bersama keluarga", "Jurugambar"], ["22:00", "Jamuan", "Katering"], ["23:00", "Majlis bersurai", ""]],
  },
  {
    id: "akad-sanding", kinds: ["Akad", "Bersanding"], name: "Akad & sanding sehari", nameEn: "Akad & reception in one day", note: "Akad pagi, sanding tengah hari di dewan yang sama", noteEn: "Akad in the morning, reception at noon in the same hall",
    items: [["08:00", "Ketibaan keluarga & tetamu akad", "Penyambut tetamu"], ["08:30", "Akad nikah", "Jurunikah & wali"], ["09:00", "Pembatalan air sembahyang & bergambar keluarga", "Jurugambar"], ["10:00", "Pengantin bersiap untuk persandingan", "Mak andam"], ["11:00", "Ketibaan tetamu & jamuan bermula", "Emcee"], ["12:30", "Ketibaan pengantin & paluan kompang", "Kumpulan kompang"], ["12:45", "Persandingan & merenjis", "Keluarga terdekat"], ["13:15", "Potong kek & makan beradab", "Emcee"], ["13:45", "Sesi photobooth & bergambar bersama tetamu", "Photobooth"], ["14:30", "Ucapan terima kasih keluarga", "Wakil keluarga"], ["16:00", "Majlis bersurai", ""]],
  },
  {
    id: "sanding-dewan", kinds: ["Bersanding", "Bertandang"], name: "Bersanding di dewan", nameEn: "Reception in a hall", note: "11 pagi hingga 4 petang", noteEn: "11 am to 4 pm",
    items: [["11:00", "Ketibaan tetamu & jamuan bermula", "Emcee"], ["12:30", "Ketibaan pengantin & paluan kompang / silat", "Kumpulan kompang"], ["12:45", "Persandingan & upacara merenjis", "Keluarga terdekat"], ["13:15", "Makan beradab", "Pengantin"], ["13:30", "Potong kek", "Emcee"], ["13:45", "Sesi photobooth & bergambar bersama keluarga", "Photobooth"], ["14:30", "Persembahan / cabutan bertuah", "Emcee"], ["15:30", "Ucapan terima kasih", "Wakil keluarga"], ["16:00", "Majlis bersurai", ""]],
  },
  {
    id: "sanding-rumah", kinds: ["Bersanding"], name: "Kenduri di rumah", nameEn: "Kenduri at home", note: "Khemah di halaman, 12 tengah hari hingga 5 petang", noteEn: "Tents in the yard, 12 noon to 5 pm",
    items: [["12:00", "Ketibaan tetamu & jamuan bermula", "Emcee"], ["13:00", "Ketibaan rombongan pengantin lelaki", "Keluarga lelaki"], ["13:15", "Berarak dengan paluan kompang", "Kumpulan kompang"], ["13:30", "Bersanding & merenjis", "Keluarga terdekat"], ["14:00", "Makan beradab", "Pengantin"], ["14:30", "Sesi photobooth & bergambar", "Photobooth"], ["17:00", "Majlis bersurai", ""]],
  },
  {
    id: "tandang", kinds: ["Bertandang"], name: "Majlis bertandang", nameEn: "Groom's reception", note: "Di rumah atau dewan pihak lelaki", noteEn: "At the groom's home or hall",
    items: [["11:00", "Ketibaan tetamu & jamuan bermula", "Emcee"], ["12:00", "Ketibaan rombongan pengantin perempuan", "Keluarga perempuan"], ["12:15", "Berarak dengan paluan kompang", "Kumpulan kompang"], ["12:30", "Bersanding & salam restu", "Keluarga lelaki"], ["13:00", "Makan beradab", "Pengantin"], ["13:30", "Sesi photobooth & bergambar bersama keluarga lelaki", "Photobooth"], ["16:00", "Majlis bersurai", ""]],
  },
];

/** App event type → artifact event kind. */
export const KIND_OF: Record<string, string> = { Tunang: "Tunang", Nikah: "Akad", Resepsi: "Bersanding", Bertandang: "Bertandang" };

const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const fromMin = (n: number) => { n = ((n % 1440) + 1440) % 1440; return String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0"); };
export const shiftItems = (items: [string, string, string][], start: string): [string, string, string][] => {
  const d = toMin(start) - toMin(items[0][0]);
  return items.map(([t, a, w]) => [fromMin(toMin(t) + d), a, w]);
};

export const fmtTime = (hhmm: string, en: boolean) => {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const suf = h < 12 ? (en ? "am" : "pagi") : en ? "pm" : h < 14 ? "tgh" : h < 19 ? "petang" : "malam";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suf}`;
};

export const chipBtn = (primary: boolean): CSSProperties => ({
  display: "inline-flex", alignItems: "center", gap: 5, minHeight: 32, padding: "0 12px", borderRadius: 999, cursor: "pointer",
  fontSize: 12, fontWeight: 600, textDecoration: "none",
  border: primary ? 0 : "1px solid rgba(156,77,99,0.18)", background: primary ? "#9C4D63" : "#FDF5F2", color: primary ? "#FDF5F2" : "#9C4D63",
});
