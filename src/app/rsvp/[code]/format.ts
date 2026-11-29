const BULAN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];

/** "2026-12-12" → "Sabtu, 12 Disember 2026". Parsed as a calendar date, so server timezone never shifts it. */
export function formatDateMY(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${HARI[day]}, ${d} ${BULAN[m - 1]} ${y}`;
}
