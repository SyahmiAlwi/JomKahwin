"use client";

import { Fragment, useRef } from "react";
import Link from "next/link";
import { MotionConfig, motion, useInView } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { LogoMark } from "@/components/ui/logo-mark";
import { Bouquet, Petals } from "./decor";
import { DeviceStage } from "./devices";
import { ToolShowcase } from "./tools";
import { Together } from "./together";
import { TryIt } from "./try";
import { Collection } from "./collection";
import { MusicToggle } from "./music";

const EASE = [0.22, 1, 0.36, 1] as const;
const CTA = "Mula rancang percuma";

/** Headline words rise one after another on the first load. */
function Rise({ text, delay = 0, className }: { text: string; delay?: number; className?: string }) {
  return (
    <span className={className}>
      {text.split(" ").map((w, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span className="lx-rise">
            <motion.span initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: delay + i * 0.08, ease: EASE }}>
              {w}
            </motion.span>
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/** Fades a block up once, the first time it scrolls into view. */
function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

const STEPS = [
  ["Daftar percuma", "Guna e-mel atau akaun Google."],
  ["Jemput pasangan", "Hantar satu kod, dan anda berdua kongsi semua data."],
  ["Rancang bersama", "Tanda senarai semak, catat bajet, urus tetamu."],
  ["Kongsi kad", "Pilih rekaan, hantar pautan, lihat siapa hadir."],
];

function Steps() {
  const ref = useRef<HTMLOListElement>(null);
  const seen = useInView(ref, { once: true, margin: "-120px" });
  return (
    <ol ref={ref} className={`lx-steps${seen ? " is-seen" : ""}`}>
      <svg className="lx-steps__line" viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="1" x2="100" y2="1" pathLength={1} />
      </svg>
      {STEPS.map(([title, line], i) => (
        <li key={title} style={{ transitionDelay: `${0.25 + i * 0.18}s` }}>
          <span className="lx-steps__n">{i + 1}</span>
          <b>{title}</b>
          <span>{line}</span>
        </li>
      ))}
    </ol>
  );
}

export function Landing() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="lx">
        <a className="lx-skip" href="#utama">Terus ke kandungan</a>
        <header className="lx-nav">
          <a className="lx-logo" href="#utama" aria-label="the.syinfinity, ke atas">
            <LogoMark size={30} />
            <span>the.syinfinity</span>
          </a>
          <nav className="lx-nav__links" aria-label="Utama">
            <a href="#cuba">Cuba</a>
            <a href="#alat">Alat</a>
            <a href="#berdua">Berdua</a>
            <a href="#rekaan">Rekaan kad</a>
          </nav>
          <div className="lx-nav__end">
            <Link className="lx-nav__login" href="/login">Log masuk</Link>
            <Link className="lx-btn lx-btn--sm" href="/login">Mula rancang</Link>
          </div>
        </header>

        <main id="utama">
          <section className="lx-hero" aria-labelledby="lx-h1">
            <Petals />
            <Bouquet className="lx-bouquet lx-bouquet--tl" />
            <div className="lx-hero__copy">
              <motion.p className="lx-kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
                Perancang kahwin untuk pasangan di Malaysia
              </motion.p>
              <h1 id="lx-h1" className="lx-h1">
                <Rise text="Rancang kahwin," />
                <Rise text="semua di satu tempat." className="lx-h1__accent" delay={0.2} />
              </h1>
              <motion.p className="lx-lead" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.7, ease: EASE }}>
                Senarai semak, bajet, tetamu dengan RSVP dan kad jemputan. Dikongsi berdua dengan pasangan, dari merisik sampai bersanding.
              </motion.p>
              <motion.div className="lx-actions" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.85, ease: EASE }}>
                <Link className="lx-btn" href="/login">{CTA}<ArrowRight size={18} aria-hidden="true" /></Link>
                <a className="lx-btn lx-btn--ghost" href="#cuba">Cuba tanpa daftar</a>
              </motion.div>
              <motion.p className="lx-note" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 1.1 }}>
                Percuma, tanpa sebarang bayaran.
              </motion.p>
            </div>
            <div className="lx-hero__stage">
              <DeviceStage />
            </div>
          </section>

          <section id="cuba" className="lx-section" aria-labelledby="cuba-h">
            <Reveal className="lx-head">
              <h2 id="cuba-h" className="lx-h2">Cuba sekarang, <em>tanpa daftar.</em></h2>
              <p>Tulis nama anda berdua dan tarikh majlis. Dashboard dan kad jemputan anda terbina di sebelah, di laptop dan di telefon.</p>
            </Reveal>
            <Reveal delay={0.1}><TryIt /></Reveal>
          </section>

          <section id="alat" className="lx-section lx-section--paper" aria-labelledby="alat-h">
            <Reveal className="lx-head">
              <h2 id="alat-h" className="lx-h2">Enam alat, <em>satu tempat.</em></h2>
              <p>Pilih satu alat dan cuba sendiri. Semuanya berfungsi di telefon dan komputer.</p>
            </Reveal>
            <Reveal delay={0.1}><ToolShowcase /></Reveal>
          </section>

          <section id="berdua" className="lx-band" aria-labelledby="berdua-h">
            <Bouquet className="lx-bouquet lx-bouquet--band-l" />
            <Bouquet className="lx-bouquet lx-bouquet--band-r" flip />
            <Reveal className="lx-head lx-head--center">
              <h2 id="berdua-h" className="lx-h2">Rancang berdua, nampak perkara yang sama.</h2>
              <p>Hantar satu kod jemputan kepada pasangan. Apa yang seorang tanda, seorang lagi nampak. Cuba tanda satu tugasan.</p>
            </Reveal>
            <Reveal delay={0.1}><Together /></Reveal>
          </section>

          <section id="rekaan" className="lx-section" aria-labelledby="rekaan-h">
            <Reveal className="lx-head lx-head--center">
              <h2 id="rekaan-h" className="lx-h2">Setiap rekaan, <em>suasananya sendiri.</em></h2>
              <p>Tekan kad untuk lihat ia dibuka. Kemudian pilih mana-mana daripada lapan rekaan, lihat contoh penuh, atau terus guna.</p>
            </Reveal>
            <Collection />
          </section>

          <section id="mula" className="lx-section lx-section--tint" aria-labelledby="mula-h">
            <Reveal className="lx-head lx-head--center">
              <h2 id="mula-h" className="lx-h2">Cara mula</h2>
            </Reveal>
            <Steps />
          </section>

          <section className="lx-close" aria-labelledby="close-h">
            <Bouquet className="lx-bouquet lx-bouquet--close-l" />
            <Bouquet className="lx-bouquet lx-bouquet--close-r" flip />
            <Reveal className="lx-close__inner">
              <h2 id="close-h" className="lx-h2">Hari bahagia, <em>dirancang bersama.</em></h2>
              <p>Percuma. Ajak pasangan, dan mula hari ini.</p>
              <Link className="lx-btn lx-btn--light" href="/login">{CTA}<ArrowRight size={18} aria-hidden="true" /></Link>
            </Reveal>
          </section>
        </main>

        <footer className="lx-footer">
          <span className="lx-logo"><LogoMark size={24} /><span>the.syinfinity</span></span>
          <nav aria-label="Pautan kaki">
            <Link href="/rekaan">Rekaan kad</Link>
            <Link href="/login">Log masuk</Link>
          </nav>
          <span>&copy; 2026 the.syinfinity</span>
        </footer>

        <MusicToggle />
      </div>
    </MotionConfig>
  );
}
