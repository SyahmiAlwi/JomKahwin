/** Outbound links used on the public E-Kad (no React, safe on server and client). */

const isHttp = (u: string | null | undefined): u is string => !!u && /^https?:\/\//i.test(u);

export function mapsLink(venue: string | null, mapUrl: string | null): string | null {
  if (isHttp(mapUrl)) return mapUrl;
  if (!venue) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`;
}

export function wazeLink(venue: string | null): string | null {
  if (!venue) return null;
  return `https://waze.com/ul?q=${encodeURIComponent(venue.replace(/\s+/g, " "))}&navigate=yes`;
}

const ymd = (iso: string) => iso.slice(0, 10).replace(/-/g, "");

function nextDay(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return t.toISOString().slice(0, 10);
}

/** All-day event: the couple's time field is free text, so we don't guess hours. */
export function googleCalendarLink(opts: { title: string; date: string; venue?: string | null; details?: string }): string {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: opts.title,
    dates: `${ymd(opts.date)}/${ymd(nextDay(opts.date))}`,
  });
  if (opts.venue) p.set("location", opts.venue);
  if (opts.details) p.set("details", opts.details);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

const icsEscape = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

export function icsFile(opts: { title: string; date: string; venue?: string | null; details?: string; uid: string }): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//JomKahwin//E-Kad//MS",
    "BEGIN:VEVENT",
    `UID:${opts.uid}@jomkahwin`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(opts.date)}`,
    `DTEND;VALUE=DATE:${ymd(nextDay(opts.date))}`,
    `SUMMARY:${icsEscape(opts.title)}`,
    opts.venue ? `LOCATION:${icsEscape(opts.venue)}` : "",
    opts.details ? `DESCRIPTION:${icsEscape(opts.details)}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}
