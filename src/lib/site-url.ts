/**
 * Public origin of the app, without a trailing slash. Used for links that leave
 * the app (e-kad / RSVP), robots.txt, sitemap.xml and link previews, so they
 * always point at the real domain, whichever URL the app was opened from.
 *
 * NEXT_PUBLIC_SITE_URL overrides it, e.g. when a custom domain is attached.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://syinfinity.vercel.app").replace(/\/+$/, "");
