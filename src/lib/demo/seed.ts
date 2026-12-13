import { CHECKLIST_TEMPLATE } from "@/lib/data/checklist-template";

/* Sample wedding for the demo: Syahmi & Syahira. Plain rows, shaped like the Supabase tables. */

export type Row = Record<string, unknown> & { id: string };
export type Db = Record<string, Row[]>;

export const DEMO_USER_ID = "00000000-0000-4000-8000-00000000d3e0";
export const DEMO_PARTNER_ID = "00000000-0000-4000-8000-00000000d3e1";
export const DEMO_WEDDING_ID = "00000000-0000-4000-8000-00000000d3e2";
export const DEMO_EMAIL = "demo@syinfinity.vercel.app";

let n = 0;
const id = (p: string) => `${p}-${(++n).toString(36).padStart(4, "0")}-demo`;
const at = (days: number) => new Date(Date.UTC(2026, 11, 1) + days * 864e5).toISOString();
const base = (p: string, days = 0) => ({ id: id(p), user_id: DEMO_USER_ID, wedding_id: DEMO_WEDDING_ID, created_at: at(days) });

export function seed(): Db {
  n = 0;
  const events = [
    { ...base("ev"), name: "Majlis tunang", type: "Tunang", date: "2026-11-14", time: "11:00 pagi", venue: "Rumah keluarga Syahira, Bangi", guests: 60, budget: 3000 },
    { ...base("ev", 1), name: "Akad nikah", type: "Nikah", date: "2027-03-05", time: "8:30 pagi", venue: "Masjid Al-Hidayah, Seksyen 7", guests: 80, budget: 2500 },
    { ...base("ev", 2), name: "Majlis resepsi", type: "Resepsi", date: "2027-03-06", time: "11 pagi – 4 petang", venue: "Dewan Seri Melati, Shah Alam", guests: 800, budget: 30000 },
    { ...base("ev", 3), name: "Majlis bertandang", type: "Bertandang", date: "2027-04-17", time: "12 tgh – 4 ptg", venue: "Rumah keluarga Syahmi, Kajang", guests: 400, budget: 15000 },
  ];

  const done = new Set([1, 2, 3, 4, 5, 6, 7, 9, 11, 12]);
  const checklist = CHECKLIST_TEMPLATE.slice(0, 36).map((t, i) => ({
    ...base("task", i),
    event_id: null,
    title: t.title,
    phase: t.phase,
    sort_order: t.sort_order,
    is_important: t.is_important,
    status: done.has(t.sort_order) ? "settle" : i % 7 === 3 ? "in_progress" : "not_yet",
    completed: done.has(t.sort_order),
    assigned_to: [],
    notes: "",
    pic: i % 4 === 0 ? "B" : i % 4 === 1 ? "P" : i % 4 === 2 ? "L" : "K",
    due: null,
  }));

  const cats = [
    ["Dewan & katering", "#9C4D63", 14500],
    ["Pelamin & hiasan", "#B4687D", 4500],
    ["Busana & mak andam", "#6F8A6C", 3800],
    ["Jurugambar & video", "#C9A961", 3200],
    ["Hantaran & door gift", "#A8566C", 2500],
    ["Kad & cenderahati", "#88A385", 1500],
  ].map(([name, color, allocated], i) => ({ ...base("cat", i), event_id: null, name, color, allocated }));
  const expense = (cat: number, description: string, amount: number, date: string) => ({ ...base("exp"), category_id: cats[cat].id, description, amount, date });
  const expenses = [
    expense(0, "Deposit dewan", 3000, "2026-10-02"),
    expense(0, "Deposit katering", 5000, "2026-10-20"),
    expense(1, "Deposit pelamin", 1500, "2026-11-05"),
    expense(2, "Baju akad nikah", 1200, "2026-11-22"),
    expense(2, "Deposit mak andam", 500, "2026-11-22"),
    expense(3, "Deposit jurugambar", 800, "2026-11-28"),
    expense(4, "Bahan hantaran", 650, "2026-12-03"),
  ];
  const funds = [
    { ...base("fund"), event_id: null, description: "Simpanan bersama", amount: 18000, date: "2026-06-01" },
    { ...base("fund", 1), event_id: null, description: "Sumbangan keluarga Syahira", amount: 8000, date: "2026-09-15" },
    { ...base("fund", 2), event_id: null, description: "Bonus tahunan Syahmi", amount: 4000, date: "2026-12-01" },
  ];

  const guest = (name: string, group: string, pax: number, status: "hadir" | "tidak" | "pending", relation: string | null = null, message: string | null = null) => ({
    ...base("guest"),
    event_id: null,
    name,
    relation,
    phone: null,
    group_name: group,
    group_color: null,
    pax,
    rsvp_status: status,
    rsvp_token: id("tok"),
    rsvp_message: message,
    rsvp_responded_at: status === "pending" ? null : at(10),
    rsvp_source: "manual",
  });
  const guests = [
    guest("Keluarga Pak Long", "Keluarga Lelaki", 5, "hadir", "Pak long"),
    guest("Mak Teh sekeluarga", "Keluarga Lelaki", 6, "hadir", "Mak teh"),
    guest("Abang Hafiz & isteri", "Keluarga Lelaki", 2, "pending", "Sepupu"),
    guest("Keluarga Tok Wan", "Keluarga Perempuan", 8, "hadir", "Datuk", "Semoga berkekalan hingga ke jannah."),
    guest("Mak Su & Pak Su", "Keluarga Perempuan", 4, "hadir", "Mak su"),
    guest("Kak Long sekeluarga", "Keluarga Perempuan", 5, "pending", "Kakak"),
    guest("Geng futsal Syahmi", "Kawan", 6, "pending"),
    guest("Kawan sekolah Syahira", "Kawan", 4, "hadir", null, "Tahniah Syahira! Tak sabar nak jumpa."),
    guest("Farah & Nadia", "Kawan", 2, "tidak", null, "Maaf tak dapat hadir, doakan dari jauh."),
    guest("Rakan pejabat Syahmi", "Rakan Kerja", 10, "hadir"),
    guest("Encik Razak (bos)", "Rakan Kerja", 2, "pending"),
    guest("Kak Ros pejabat", "Rakan Kerja", 1, "tidak"),
  ];

  const vendor = (name: string, category: string, estimated: number, paid: number, status: string, cat: number | null, due: string | null) => ({
    ...base("ven"), name, category, phone: "", estimated_price: estimated, amount_paid: paid, status, notes: "", budget_category_id: cat === null ? null : cats[cat].id, due,
  });
  const vendors = [
    vendor("Dewan Seri Melati", "Dewan", 6000, 3000, "booked", 0, "2027-02-06"),
    vendor("Katering Selera Kampung", "Katering", 8500, 5000, "booked", 0, "2027-02-20"),
    vendor("Teratak Pelamin", "Pelamin", 3500, 1500, "booked", 1, "2027-02-27"),
    vendor("Andaman Seri Ayu", "Mak andam", 2200, 500, "booked", 2, "2027-03-01"),
    vendor("Lensa Kasih Studio", "Jurugambar", 3200, 800, "booked", 3, "2027-03-01"),
  ];

  const notes = [
    { ...base("note", 5), title: "Idea tema pelamin", body: "Warna sage dan rose. Bunga segar di tepi pelamin, tak terlalu penuh.\nTanya Teratak Pelamin pasal pakej bunga hidup.", images: [], updated_at: at(9) },
    { ...base("note", 7), title: "Senarai lagu masuk pengantin", body: "1. Selamat Pengantin Baru\n2. Kau Ilhamku\n3. Lagu pilihan Syahira (tanya dia)", images: [], updated_at: at(11) },
  ];

  const weddings = [{
    id: DEMO_WEDDING_ID, owner_id: DEMO_USER_ID, invite_code: "s7h3a1m9i2r4", created_at: at(0),
    rsvp_enabled: true, rsvp_code: "demo-syahmi-syahira", rsvp_title: "Walimatul Urus", rsvp_host: "Syahira & Syahmi",
    rsvp_date: "2027-03-06", rsvp_time: "11 pagi – 4 petang", rsvp_venue: "Dewan Seri Melati, Shah Alam", rsvp_map_url: null,
    rsvp_note: null, rsvp_deadline: "2027-02-20", ekad_theme: "blush", ekad_parents: "Encik Hassan & Puan Aminah",
    ekad_greeting: null, ekad_schedule: [{ time: "11:00 pagi", label: "Ketibaan tetamu" }, { time: "12:30 tgh", label: "Ketibaan pengantin" }, { time: "4:00 petang", label: "Majlis bersurai" }],
    ekad_contacts: [], ekad_cover_url: null, ekad_show_wishes: true, ekad_groom: "Syahmi", ekad_bride: "Syahira",
    ekad_style: { design: "blush", brideShort: "Syahira", groomShort: "Syahmi" },
  }];

  const profiles = [
    { id: DEMO_USER_ID, full_name: "Syahmi", gender: "lelaki", phone: null, birth_date: null, bio: null, avatar_url: null },
    { id: DEMO_PARTNER_ID, full_name: "Syahira", gender: "perempuan", phone: null, birth_date: null, bio: null, avatar_url: null },
  ];
  const wedding_members = [
    { id: "wm-1-demo", wedding_id: DEMO_WEDDING_ID, user_id: DEMO_USER_ID, joined_at: at(0) },
    { id: "wm-2-demo", wedding_id: DEMO_WEDDING_ID, user_id: DEMO_PARTNER_ID, joined_at: at(2) },
  ];
  const activity_log = [
    { ...base("log", 9), action: "guests.rsvpYes", entity_type: "guest", entity_name: "Keluarga Tok Wan" },
    { ...base("log", 10), user_id: DEMO_PARTNER_ID, action: "checklist.completed", entity_type: "task", entity_name: "Booking lokasi majlis perkahwinan" },
  ];

  return {
    weddings, profiles, wedding_members, events, checklist_tasks: checklist, budget_categories: cats, budget_expenses: expenses,
    budget_funds: funds, guests, wedding_vendors: vendors, notes, activity_log,
  } as unknown as Db;
}
