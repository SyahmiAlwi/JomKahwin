import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";
import { INV_ORDER } from "@/components/features/invitation-art";

/**
 * Serves /sitemap.xml, which was a 404 before this.
 *
 * Only genuinely public, indexable pages belong here. Right now that is the
 * landing page alone, because the blog still lives behind the login at
 * /dashboard/blog/[slug] and Google cannot reach a single article.
 *
 * When the blog moves to a public /blog/[slug], add its entries here; that is
 * what unlocks the organic search plan around the nikah-document guides.
 */
export default function sitemap(): MetadataRoute.Sitemap {
    return [
        {
            url: `${SITE_URL}/`,
            lastModified: new Date(),
            changeFrequency: "weekly",
            priority: 1,
        },
        ...["/rekaan", ...INV_ORDER.map((id: string) => `/rekaan/${id}`)].map((path) => ({
            url: `${SITE_URL}${path}`,
            lastModified: new Date(),
            changeFrequency: "monthly" as const,
            priority: 0.7,
        })),
    ];
}
