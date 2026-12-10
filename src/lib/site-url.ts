/**
 * Canonical absolute origin of the app, without a trailing slash.
 *
 * Needed by robots.ts, sitemap.ts and `metadataBase`. Without `metadataBase`,
 * Next.js cannot turn the relative OG image on the e-kad page into an absolute
 * URL, and WhatsApp then shows the invite link with no preview image.
 *
 * Set NEXT_PUBLIC_SITE_URL in Vercel to the production origin once a real
 * domain is attached. VERCEL_URL is the per-deployment host and is the
 * fallback for preview builds.
 */
export const SITE_URL = (() => {
    const explicit = process.env.NEXT_PUBLIC_SITE_URL;
    if (explicit) return explicit.replace(/\/+$/, "");
    // In production use the stable domain, not the per-deployment host.
    if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
        return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
    }
    if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
    return "http://localhost:7180";
})();
