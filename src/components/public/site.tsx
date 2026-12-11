import Script from "next/script";
import { LogoMark } from "@/components/ui/logo-mark";

export const CTA = "Cipta kad percuma";

const arrow = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
);

export function MainAction({ className = "" }: { className?: string }) {
  return <a className={`btn btn--primary ${className}`} href="/login">{CTA}{arrow}</a>;
}

// The kit reads these from <html>, and expects them before its scripts run.
const BOOT = `var d=document.documentElement;d.dataset.type="software";d.dataset.radius="soft";d.dataset.buttons="arrow";d.setAttribute("data-motion","");d.classList.add("m-enter","mo-js");setTimeout(function(){d.classList.add("m-enter-done")},700);setTimeout(function(){d.classList.add("mo-safe")},2500)`;

// Colours go on <html>, where the kit derives its tokens. Fonts go on <body>, where next/font defines them.
const CSS = `
:root {
  --p-bg: #fdf5f2; --p-surface: #f8e9e4; --p-ink: #2e1f24; --p-muted: #7a6168;
  --p-accent: #9c4d63; --p-accent-ink: #fdf5f2; --p-action: #9c4d63; --p-action-ink: #fdf5f2;
  --p-inv-bg: #2e1f24; --p-inv-surface: #3b2b30; --p-inv-ink: #fdf5f2; --p-inv-muted: #c4b4b8;
  --p-inv-accent: #fdf5f2; --p-inv-accent-ink: #2e1f24; --p-inv-action: #fdf5f2; --p-inv-action-ink: #2e1f24;
}
body {
  --font-display: var(--font-heading), Georgia, serif;
  --font-text: var(--font-body), system-ui, sans-serif;
  --display-weight: 500;
  --display-tracking: -0.012em;
  --display-tracking-xl: -0.02em;
}
.inv-root .serif { font-family: var(--serif); }
.lp-cover { height: 100%; overflow: hidden; }
.lp-cover > div { min-height: 100%; display: flex; flex-direction: column; justify-content: center; }
.hero__window .lp-cover > div { justify-content: flex-start; }
footer.closing.footer--statement { background: #f3ded8; }
.hero--centred .hero__lead { color: var(--p-ink); }
.lp-logo { display: inline-flex; align-items: center; gap: 8px; }
`;

/** Shared frame of the public pages: styles, header and footer. */
export function Site({ children, home }: { children: React.ReactNode; home?: boolean }) {
  const at = (hash: string) => (home ? hash : `/${hash}`);
  const logo = (
    <a className="nav__logo lp-logo" href={home ? "#top" : "/"}>
      <LogoMark size={30} />the.syinfinity
    </a>
  );
  return (
    <>
      <meta name="site-kind" content="software" />
      <meta name="page-type" content="software" />
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      {["system.css", "ui/base.css", "ui/cards.css", "motion/motion.css", "backgrounds/backgrounds.css", "layout/layout.css"].map((f) => (
        <link key={f} rel="stylesheet" href={`/kit/${f}`} />
      ))}
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <header className="nav nav--centre">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">Terus ke kandungan</a>
          {logo}
          <nav className="nav__links" aria-label="Utama">
            <div className="nav__item"><a className="nav__link" href="/rekaan">Rekaan</a></div>
            <div className="nav__item"><a className="nav__link" href={at("#rsvp")}>RSVP</a></div>
            <div className="nav__item"><a className="nav__link" href={at("#planner")}>Planner</a></div>
            <div className="nav__item"><a className="nav__link" href={at("#faq")}>Soalan</a></div>
          </nav>
          <div className="nav__actions">
            <a className="nav__link" href="/login">Log masuk</a>
            <MainAction />
          </div>
          <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
      </header>

      <main id="top">{children}</main>

      <footer className="footer closing footer--statement" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Cipta kad kahwin anda</h2>
              <p>Percuma. Pilih rekaan, isi butiran majlis, kemudian kongsi satu pautan.</p>
            </div>
            <MainAction className="btn--xl btn--wide" />
          </div>
          <div className="closing__links">
            <div className="grid">
              <div className="span-6 stack-4">
                {logo}
                <p className="footer__lede">Kad kahwin digital dan perancang majlis untuk pasangan di Malaysia.</p>
              </div>
              <div className="span-3 footer__col"><h3>Kad</h3><ul><li><a href="/rekaan">Semua rekaan</a></li><li><a href={at("#rsvp")}>RSVP tetamu</a></li></ul></div>
              <div className="span-3 footer__col"><h3>Akaun</h3><ul><li><a href="/login">Log masuk</a></li><li><a href={at("#faq")}>Soalan lazim</a></li></ul></div>
            </div>
            <div className="footer__legal"><span>&copy; 2026 the.syinfinity</span></div>
          </div>
        </div>
      </footer>

      <Script src="/kit/system.js" type="module" strategy="afterInteractive" />
      <Script src="/kit/motion/motion.js" type="module" strategy="afterInteractive" />
      <Script src="/kit/layout/layout.js" type="module" strategy="afterInteractive" />
    </>
  );
}
