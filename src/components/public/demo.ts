import type { RsvpInvite } from "@/lib/supabase/queries/rsvp";

/** Sample card content for the public previews. No real couple. */
export const DEMO = { bride: "Aisyah", groom: "Ali", date: "6 Mac 2027", venue: "Dewan Seri Melati" };

export const demoInvite = (design: string): RsvpInvite => ({
  title: "Walimatul Urus", host: "Aisyah & Ali", bride: "Nur Aisyah binti Hassan", groom: "Muhammad Ali bin Ahmad",
  date: "2027-03-06", time: "11 pagi – 4 petang", venue: "Dewan Seri Melati, Shah Alam", map_url: null, note: null,
  deadline: null, closed: false, theme: design, parents: "Encik Hassan & Puan Aminah", greeting: null,
  schedule: [{ time: "11:00 pagi", label: "Ketibaan tetamu" }, { time: "12:30 tgh", label: "Ketibaan pengantin" }, { time: "4:00 petang", label: "Majlis bersurai" }],
  contacts: [], cover_url: null, style: null, wishes: null, guest: null,
});
