"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/components/ui/use-toast";
import { useEvents } from "@/lib/supabase/queries/events";
import { useAddExpenseCategory } from "@/lib/supabase/queries/budget";
import { useCoupleNames } from "@/lib/supabase/queries/rsvp";
import { useLanguage } from "@/lib/i18n/language-context";
import { Page, ScreenHeader, Card, inputSty, Ico, fmtMyr } from "@/components/ui/jk";
import { SongketStrip } from "@/components/ui/songket-strip";
import { SY_WA, SY_WA_DISPLAY, SY_PORTFOLIO } from "@/lib/syinfinity";

/* Emcee — 1:1 with the artifact's ServisScreen (SY_BOOTH = false). */

const PAKEJ = [{ k: "emcee", name: "Emcee", price: 800, dur: "3 jam", durEn: "3 hours", tone: "#9C4D63",
  items: [["Emcee dalam BM / BI / dwibahasa", "Emcee in Malay / English / bilingual"], ["Atur cara dirancang bersama anda", "Programme planned with you"], ["Skrip dan pengendalian tetamu VIP", "Script and VIP guest handling"]] }];
const SEBAB: [string, string, string, string][] = [
  ["Atur cara dirancang bersama", "Tentatif disusun bersama anda dalam planner, jadi emcee dan keluarga ikut jadual yang sama.", "Programme planned together", "The programme is set with you in the planner, so the emcee and family follow the same schedule."],
  ["Senarai lagu & VIP terus dari app", "Hantar senarai lagu dan nama VIP dari tab Tugas & Lagu, terus ke WhatsApp kami.", "Songs & VIPs straight from the app", "Send your song list and VIP names from Duties & Songs, straight to our WhatsApp."],
  ["BM, BI atau dwibahasa", "Gaya pengacaraan ikut tetamu anda, dari majlis keluarga hingga majlis korporat.", "Malay, English or bilingual", "Hosting style to suit your guests, from family events to corporate functions."],
];
const lbl: React.CSSProperties = { fontSize: 11, letterSpacing: 0.8, textTransform: "uppercase", color: "#6F8A6C", fontWeight: 600, marginBottom: 4 };

export default function ServisPage() {
  const { toast } = useToast();
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const { data: rawEvents = [] } = useEvents();
  const names = useCoupleNames();
  const addCat = useAddExpenseCategory();
  const events = [...rawEvents].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  const [pakej, setPakej] = useState("emcee");
  const [form, setForm] = useState({ nama: "", majlis: "", tarikh: "", lokasi: "" });
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const [prefilled, setPrefilled] = useState(false);

  useEffect(() => {
    if (prefilled || (!names && !events.length)) return;
    const now = new Date();
    const first = events.find((e) => e.date && new Date(e.date) > now) ?? events[events.length - 1];
    setForm({ nama: names ? `${names.bride} & ${names.groom}` : "", majlis: first?.name ?? "", tarikh: first?.date?.slice(0, 10) ?? "", lokasi: first?.venue ?? "" });
    setPrefilled(true);
  }, [names, events, prefilled]);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const chosen = PAKEJ.find((p) => p.k === pakej) ?? PAKEJ[0];
  const label = L("Emcee sahaja", "Emcee only");
  const msg = en
    ? `Hi the.syinfinity, I'm ${form.nama || "(name)"}.\nEvent: ${form.majlis || "-"}\nDate: ${form.tarikh || "(date)"}\nVenue: ${form.lokasi || "-"}\nPackage: ${label}`
    : `Hai the.syinfinity, saya ${form.nama || "(nama)"}.\nMajlis: ${form.majlis || "-"}\nTarikh: ${form.tarikh || "(tarikh)"}\nLokasi: ${form.lokasi || "-"}\nPakej: ${label}`;
  const waHref = `https://wa.me/${SY_WA}?text=${encodeURIComponent(msg)}`;

  const addToBudget = async (p: (typeof PAKEJ)[number]) => {
    try {
      await addCat.mutateAsync({ name: `the.syinfinity — ${p.name}`, amount: p.price, total: 0 });
      setAdded((a) => ({ ...a, [p.k]: true }));
      toast({ title: L("Ditambah ke Bajet", "Added to Budget"), variant: "success" });
    } catch (err) {
      toast({ title: L("Ralat", "Error"), description: err instanceof Error ? err.message : "", variant: "error" });
    }
  };

  return (
    <Page>
      <div data-screen-label="07 Servis">
        <ScreenHeader title="Emcee" subtitle={L("Servis the.syinfinity untuk majlis anda", "the.syinfinity services for your wedding")} />

        <div style={{ borderRadius: 22, overflow: "hidden", position: "relative", background: "linear-gradient(165deg, #9C4D63 0%, #86405A 60%, #6E3349 100%)", color: "#FDF5F2", boxShadow: "0 10px 24px rgba(110,51,73,0.3)" }}>
          <SongketStrip height={14} color="#C3D3BE" accent="#6F8A6C" />
          <div style={{ padding: "14px 18px 18px", display: "flex", gap: 14, alignItems: "center" }}>
            <div style={{ width: 46, height: 46, borderRadius: 14, background: "rgba(157,181,154,0.18)", border: "0.5px solid rgba(195,211,190,0.5)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <MicIco size={24} color="#C3D3BE" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="font-heading" style={{ fontSize: 24, fontWeight: 600, fontStyle: "italic", lineHeight: 1.1 }}>
                {en ? <>From the <span style={{ color: "#C3D3BE" }}>mic</span> to the memories.</> : <>Dari <span style={{ color: "#C3D3BE" }}>mic</span> hingga kenangan.</>}
              </div>
              <div style={{ fontSize: 12, color: "rgba(250,228,233,0.85)", marginTop: 6, lineHeight: 1.5 }}>{L("Emcee majlis kahwin di Kulai, Bangi dan sekitar Johor & Selangor.", "Wedding emcee in Kulai, Bangi and around Johor & Selangor.")}</div>
            </div>
          </div>
        </div>

        <SecHead title={L("Pilih Pakej", "Choose a Package")} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 10 }}>
          {PAKEJ.map((p) => {
            const active = pakej === p.k;
            return (
              <div key={p.k} onClick={() => setPakej(p.k)} className="tap" style={{ cursor: "pointer", background: "#fff", borderRadius: 18, overflow: "hidden", border: active ? `1.5px solid ${p.tone}` : "1px solid rgba(156,77,99,0.08)", boxShadow: active ? `0 8px 22px ${p.tone}22` : "0 4px 14px rgba(156,77,99,0.05)" }}>
                <div style={{ display: "flex" }}>
                  <div style={{ width: 6, background: p.tone }} />
                  <div style={{ flex: 1, padding: "12px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <span className="font-heading" style={{ fontSize: 22, fontWeight: 600, fontStyle: "italic", color: p.tone }}>{p.name}</span>
                      <div style={{ width: 22, height: 22, borderRadius: "50%", flexShrink: 0, border: `1.5px solid ${active ? p.tone : "rgba(156,77,99,0.25)"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {active && <span style={{ width: 11, height: 11, borderRadius: "50%", background: p.tone }} />}
                      </div>
                    </div>
                    <div style={{ fontSize: 12, color: "#7A6168", marginTop: 2 }}>
                      {L("Dari", "From")} <strong className="font-heading" style={{ fontSize: 16, color: "#2E1F24", whiteSpace: "nowrap" }}>{fmtMyr(p.price)}</strong> · {en ? p.durEn : p.dur}
                    </div>
                    <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 3 }}>
                      {p.items.map(([ms, e]) => <div key={ms} style={{ fontSize: 12.5, color: "#4A3539", display: "flex", gap: 6 }}><span style={{ color: "#9DB59A", fontWeight: 700 }}>+</span>{en ? e : ms}</div>)}
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); if (!added[p.k]) addToBudget(p); }} className="tap"
                      style={{ marginTop: 10, padding: "6px 12px", borderRadius: 999, cursor: added[p.k] ? "default" : "pointer", border: "1px solid rgba(156,77,99,0.18)", background: added[p.k] ? "rgba(126,156,122,0.12)" : "#FDF5F2", color: added[p.k] ? "#1F6B3D" : "#9C4D63", fontSize: 11.5, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 }}>
                      {added[p.k] ? L("✓ Ditambah ke Bajet", "✓ Added to Budget") : <><Ico.plus size={13} sw={2.2} /> {L("Tambah ke Bajet", "Add to Budget")}</>}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          <div style={{ background: "rgba(255,255,255,0.6)", borderRadius: 18, border: "1px dashed rgba(111,138,108,0.5)", padding: "12px 14px", display: "flex", gap: 12, alignItems: "center" }}>
            <BoothIco />
            <div>
              <div className="font-heading" style={{ fontSize: 17, fontWeight: 600, color: "#4F6A4C" }}>Photobooth</div>
              <div style={{ fontSize: 12, color: "#7A6168", marginTop: 2 }}>{L("Akan datang. Tanya kami di WhatsApp untuk dimaklumkan bila dibuka.", "Coming soon. Ask us on WhatsApp to be told when it opens.")}</div>
            </div>
          </div>
          <div style={{ gridColumn: "1 / -1", fontSize: 11, color: "#7A6168", lineHeight: 1.5, padding: "0 4px" }}>{L("* Harga permulaan. Sebut harga akhir bergantung pada tarikh, lokasi dan perjalanan.", "* Starting prices. Final quote depends on date, venue and travel.")}</div>
        </div>

        <SecHead title={L("Semak Tarikh", "Check a Date")} />
        <Card ornate style={{ padding: 16 }}>
          {events.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={lbl}>{L("Isi dari majlis anda", "Fill from your events")}</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {events.map((e) => (
                  <button key={e.id} onClick={() => setForm((f) => ({ ...f, majlis: e.name, tarikh: e.date?.slice(0, 10) ?? "", lokasi: e.venue ?? "" }))} className="tap"
                    style={{ padding: "6px 11px", borderRadius: 999, cursor: "pointer", fontSize: 11.5, fontWeight: 600, border: form.majlis === e.name ? "1.5px solid #9C4D63" : "1px solid rgba(156,77,99,0.18)", background: form.majlis === e.name ? "rgba(156,77,99,0.1)" : "#fff", color: "#9C4D63" }}>
                    {e.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <label><div style={lbl}>{L("Nama", "Name")}</div><input value={form.nama} onChange={(e) => set("nama", e.target.value)} placeholder={L("Nama penuh", "Full name")} style={inputSty} /></label>
            <label><div style={lbl}>{L("Majlis", "Event")}</div><input value={form.majlis} onChange={(e) => set("majlis", e.target.value)} placeholder={L("cth: Majlis Bersanding", "e.g. Wedding reception")} style={inputSty} /></label>
            <label><div style={lbl}>{L("Tarikh majlis", "Event date")}</div><input type="date" value={form.tarikh} onChange={(e) => set("tarikh", e.target.value)} style={inputSty} /></label>
            <label><div style={lbl}>{L("Lokasi", "Venue")}</div><input value={form.lokasi} onChange={(e) => set("lokasi", e.target.value)} placeholder={L("cth: Dewan Seri Melati, Kajang", "e.g. Dewan Seri Melati, Kajang")} style={inputSty} /></label>
            <label><div style={lbl}>{L("Pakej", "Package")}</div>
              <select value={pakej} onChange={(e) => setPakej(e.target.value)} style={inputSty}>{PAKEJ.map((p) => <option key={p.k} value={p.k}>{label}</option>)}</select>
            </label>
          </div>
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="tap"
            style={{ marginTop: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "13px 18px", borderRadius: 12, textDecoration: "none", background: "linear-gradient(180deg, #B4687D 0%, #9C4D63 100%)", color: "#FDF5F2", fontSize: 14, fontWeight: 600, boxShadow: "0 4px 12px rgba(0,0,0,0.12)" }}>
            {L("Hantar melalui WhatsApp", "Send via WhatsApp")}
          </a>
          <div style={{ fontSize: 11, color: "#7A6168", textAlign: "center", marginTop: 8 }}>{chosen.name} · {L("dari", "from")} {fmtMyr(chosen.price)} · WhatsApp {SY_WA_DISPLAY}</div>
        </Card>

        <SecHead title={L("Kenapa emcee kami?", "Why our emcee?")} />
        <Card style={{ padding: "4px 14px" }}>
          {SEBAB.map(([t, d, te, de], i) => (
            <div key={t} style={{ display: "flex", gap: 12, padding: "12px 0", borderBottom: i < SEBAB.length - 1 ? "0.5px solid rgba(156,77,99,0.08)" : "none" }}>
              <span className="font-heading" style={{ fontSize: 20, color: "#9DB59A", fontWeight: 600, width: 16, flexShrink: 0 }}>{i + 1}</span>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#2E1F24" }}>{en ? te : t}</div>
                <div style={{ fontSize: 12, color: "#7A6168", marginTop: 2, lineHeight: 1.45 }}>{en ? de : d}</div>
              </div>
            </div>
          ))}
        </Card>

        <SecHead title={L("Kawasan Liputan", "Coverage Area")} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[["Kulai, Johor", "Kulai, Senai, Skudai, Iskandar Puteri, Johor Bahru"], ["Bangi, Selangor", "Bangi, Kajang, Semenyih, Putrajaya, Cyberjaya"]].map(([h, p]) => (
            <div key={h} style={{ background: "#fff", borderRadius: 16, padding: "12px 14px", border: "1px solid rgba(156,77,99,0.08)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5, color: "#9C4D63" }}>
                <Ico.pin size={14} />
                <span className="font-heading" style={{ fontSize: 16, fontWeight: 600, fontStyle: "italic" }}>{h}</span>
              </div>
              <div style={{ fontSize: 11.5, color: "#7A6168", marginTop: 4, lineHeight: 1.45 }}>{p} {L("dan sekitarnya.", "and surrounding areas.")}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 11, color: "#7A6168", padding: "8px 4px 0" }}>{L("Lokasi lain dialu-alukan, caj perjalanan mungkin dikenakan.", "Other locations welcome; travel charges may apply.")}</div>
        <div style={{ textAlign: "center", padding: "18px 0 0" }}>
          <a href={SY_PORTFOLIO} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, fontWeight: 600, color: "#6F8A6C" }}>{L("Lihat portfolio emcee ›", "See the emcee's portfolio ›")}</a>
        </div>
      </div>
    </Page>
  );
}

function SecHead({ title }: { title: string }) {
  return (
    <div className="jk-sec">
      <span className="jk-sec-line" />
      <h2 className="jk-sec-label">{title}</h2>
    </div>
  );
}

function MicIco({ size = 22, color = "#4F6A4C" }: { size?: number; color?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" /></svg>;
}
function BoothIco() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6F8A6C" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="3" y="7" width="18" height="13" rx="2" /><circle cx="12" cy="13.5" r="3.5" /><path d="M8 7l1.5-3h5L16 7" /></svg>;
}
