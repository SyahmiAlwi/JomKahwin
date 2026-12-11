import type { Metadata } from "next";
import { Site, MainAction } from "@/components/public/site";
import { Cover, DesignCard } from "@/components/public/design-card";
import { INV_ORDER } from "@/components/features/invitation-art";
import "./landing.css";

export const metadata: Metadata = {
  title: "the.syinfinity: kad kahwin digital dengan RSVP",
  description: "Pilih rekaan kad kahwin, kongsi satu pautan dan lihat siapa yang hadir. Percuma, siap dengan perancang majlis.",
  alternates: { canonical: "/" },
};

const GUESTS = [
  ["Keluarga Pak Long", "Hadir", "5 orang"],
  ["Farah Nadia", "Hadir", "2 orang"],
  ["Hafiz & isteri", "Belum jawab", "–"],
  ["Kak Ros pejabat", "Tidak hadir", "–"],
  ["Jiran sebelah", "Hadir", "4 orang"],
  ["Kawan sekolah", "Belum jawab", "–"],
  ["Mak Teh sekeluarga", "Hadir", "6 orang"],
];

const FAQ = [
  ["Berapa harganya?", "Percuma. Kad jemputan, RSVP dan perancang majlis semuanya boleh digunakan tanpa bayaran."],
  ["Tetamu perlu pasang app?", "Tidak. Tetamu buka pautan dalam telefon, baca kad dan jawab RSVP di situ juga."],
  ["Boleh ubah kad selepas dikongsi?", "Boleh. Tukar tarikh, tempat atau rekaan, dan pautan yang sama akan tunjuk maklumat baharu."],
  ["Boleh urus berdua dengan pasangan?", "Boleh. Hantar kod jemputan kepada pasangan, dan anda berdua kongsi senarai tetamu serta bajet."],
  ["Boleh guna di telefon?", "Boleh. Buka dalam pelayar, atau pasang ke skrin utama seperti app biasa."],
];

export default function LandingPage() {
  return (
    <Site home>
      <section className="hero hero--centred" data-enter="" aria-labelledby="hero-h">
        <div className="wrap"><div className="hero-text">
          <div className="hero__c">
            <h1 id="hero-h">Kad kahwin digital dengan RSVP</h1>
            <p className="hero__lead">Pilih daripada {INV_ORDER.length} rekaan, kongsi satu pautan di WhatsApp, dan lihat siapa yang hadir. Percuma.</p>
            <div className="btn-row">
              <MainAction />
              <a className="btn btn--secondary" href="/rekaan">Lihat semua rekaan</a>
            </div>
          </div>
          <div className="hero__window lp-hero" data-moment="cursor-spotlight" data-moment-opts='{"rest": [0.74, 0.26], "radius": 420}' role="img" aria-label="Tiga rekaan kad jemputan: Taman Sage, Blush dan Songket Malam">
            <div className="ly-piece lp-fan" aria-hidden="true">
              <Cover id="sage" />
              <Cover id="blush" />
              <Cover id="songket" />
            </div>
          </div>
        </div></div>
      </section>

      <section className="section" id="rekaan" aria-labelledby="rekaan-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="rekaan-h">Rekaan kad jemputan. <span className="muted">Buka mana-mana tanpa daftar.</span></h2>
          </div>
          <div className="grid">
            {["ivory", "mihrab", "bunga", "terakota"].map((id) => <DesignCard key={id} id={id} className="span-3" />)}
          </div>
          <p className="lp-more"><a className="link" href="/rekaan">Lihat kesemua {INV_ORDER.length} rekaan</a></p>
        </div>
      </section>

      <section className="section ground-surface" id="rsvp" aria-labelledby="rsvp-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="rsvp-h">Senarai tetamu dengan RSVP</h2>
          </div>
          <div className="grid">
            <div className="span-5">
              <dl className="lp-points">
                <div><dt>Satu pautan untuk semua</dt><dd>Hantar di WhatsApp. Tetamu jawab hadir atau tidak, dengan bilangan orang.</dd></div>
                <div><dt>Pautan peribadi</dt><dd>Setiap tetamu boleh dapat pautan dengan nama mereka sendiri.</dd></div>
                <div><dt>Peta dan kalendar</dt><dd>Kad ada butang Google Maps, Waze dan simpan tarikh.</dd></div>
              </dl>
            </div>
            <div className="span-6 start-7">
              <div className="lp-list" role="img" aria-label="Senarai tetamu dengan jawapan RSVP">
                <div className="lp-list__head"><b>Senarai tetamu</b><span>17 orang hadir</span></div>
                {GUESTS.map(([name, status, pax]) => (
                  <div className="lp-list__row" key={name}>
                    <span>{name}</span>
                    <span className={`lp-tag lp-tag--${status === "Hadir" ? "yes" : status === "Tidak hadir" ? "no" : "wait"}`}>{status}</span>
                    <span className="lp-list__pax">{pax}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="planner" aria-labelledby="planner-h" style={{ "--hm": 2 } as React.CSSProperties}>
        <div className="wrap">
          <div className="section-head">
            <h2 id="planner-h">Perancang majlis kahwin</h2>
          </div>
          <div className="grid">
            <article className="card span-6">
              <h3>Tanda senarai semak</h3>
              <p>Tugasan disusun ikut fasa, termasuk dokumen nikah.</p>
              <div className="panel lp-panel" role="img" aria-label="Senarai semak: dua tugasan siap, satu belum">
                <ul className="lp-mini">
                  <li className="is-done">Hantar borang nikah</li>
                  <li className="is-done">Tempah dewan</li>
                  <li>Cuba baju pengantin</li>
                </ul>
              </div>
            </article>
            <article className="card span-6">
              <h3>Jaga bajet majlis</h3>
              <p>Rekod deposit dan baki setiap vendor, dengan tarikh perlu bayar.</p>
              <div className="panel lp-panel" role="img" aria-label="Bajet dibayar untuk katering, pelamin dan jurugambar">
                <div className="lp-bars">
                  {[["Katering", 72], ["Pelamin", 45], ["Jurugambar", 30]].map(([l, v]) => (
                    <div key={l as string}><span>{l}</span><i><b style={{ width: `${v}%` }} /></i></div>
                  ))}
                </div>
              </div>
            </article>
            <article className="card span-6">
              <h3>Banding pakej vendor</h3>
              <p>Letak dua pakej sebelah-menyebelah dan nampak apa yang termasuk.</p>
              <div className="panel lp-panel" role="img" aria-label="Perbandingan dua pakej vendor">
                <table className="lp-table"><tbody>
                  <tr><th /><th>Pakej A</th><th>Pakej B</th></tr>
                  <tr><td>Pelamin</td><td>✓</td><td>✓</td></tr>
                  <tr><td>Jurugambar</td><td>✓</td><td>–</td></tr>
                </tbody></table>
              </div>
            </article>
            <article className="card span-6">
              <h3>Agih tugas hari majlis</h3>
              <p>Tetapkan siapa jaga salam kaut, sambut tetamu dan urus lagu.</p>
              <div className="panel lp-panel" role="img" aria-label="Agihan tugas hari majlis">
                <ul className="lp-mini lp-mini--who">
                  <li><span>Penyambut tetamu</span><b>Mak Ngah</b></li>
                  <li><span>Meja salam kaut</span><b>Along</b></li>
                  <li><span>Lagu masuk pengantin</span><b>Adik</b></li>
                </ul>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section" id="faq" aria-labelledby="soalan-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="soalan-h">Soalan lazim tentang kad</h2>
          </div>
          <div className="faq lp-faq">
            {FAQ.map(([q, a]) => <div className="faq__item" key={q}><h3>{q}</h3><p>{a}</p></div>)}
          </div>
        </div>
      </section>
    </Site>
  );
}
