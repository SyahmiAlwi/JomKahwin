/** @type {import('next').NextConfig} */

// Image optimisation is only allowed to proxy hosts we actually use.
// Before this, remotePatterns was hostname: "**", which turned
// /_next/image into an open image proxy for the whole internet:
// anyone could resize any image through our domain and burn our bandwidth.
const supabaseHost = (() => {
    try {
        return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
    } catch {
        return null;
    }
})();

const imageHosts = [
    supabaseHost, // Supabase Storage: e-kad covers, avatars
    "lh3.googleusercontent.com", // Google account avatars
].filter(Boolean);

// Content-Security-Policy ships in Report-Only first on purpose.
// A strict CSP on Next.js breaks the inline bootstrap scripts unless every
// one of them carries a nonce. Report-Only lets us collect violations
// without taking the site down; flip the header name to
// "Content-Security-Policy" once the browser console is quiet.
const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    `img-src 'self' data: blob: ${imageHosts.map((h) => `https://${h}`).join(" ")}`,
    `connect-src 'self'${supabaseHost ? ` https://${supabaseHost} wss://${supabaseHost}` : ""}`,
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
].join("; ");

const securityHeaders = [
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
        // Cover photos come from a file input, not getUserMedia, so no camera needed.
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    },
    { key: "Content-Security-Policy-Report-Only", value: csp },
];

const nextConfig = {
    reactStrictMode: true,
    images: {
        remotePatterns: imageHosts.map((hostname) => ({
            protocol: "https",
            hostname,
        })),
    },
    async headers() {
        return [{ source: "/:path*", headers: securityHeaders }];
    },
};

export default nextConfig;
