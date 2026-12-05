import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

/**
 * Serves /robots.txt, which was a 404 before this.
 *
 * /rsvp is disallowed on purpose: those are real people's wedding invitations
 * and must never be indexed. The page already sets `robots: { index: false }`
 * in its metadata; this is the belt to that pair of braces.
 */
export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                userAgent: "*",
                allow: "/",
                disallow: [
                    "/dashboard",
                    "/rsvp",
                    "/ekad-studio",
                    "/onboarding",
                    "/login",
                    "/auth",
                ],
            },
        ],
        sitemap: `${SITE_URL}/sitemap.xml`,
        host: SITE_URL,
    };
}
