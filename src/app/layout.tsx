import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";
import "./globals.css";
import clsx from "clsx";
import { SITE_URL } from "@/lib/site-url";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-heading",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "the.syinfinity · Rancang Kahwin & Emcee",
  description: "Rancang majlis kahwin anda di satu tempat: senarai semak, bajet, senarai tetamu dan kad jemputan online dengan RSVP. Servis emcee majlis di Johor dan Selangor.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  // Without metadataBase, Next.js cannot resolve the relative OG image on
  // /rsvp/[code] into an absolute URL, so a shared invite link shows up in
  // WhatsApp with no preview image.
  metadataBase: new URL(SITE_URL),
};

export const viewport: Viewport = {
  themeColor: "#FDF5F2",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

import QueryProvider from "@/components/providers/query-provider";
import { UserProvider } from "@/components/providers/user-provider";
import { ToastProvider } from "@/components/ui/use-toast";
import { Toaster } from "@/components/ui/toaster";
import { LanguageProvider } from "@/lib/i18n/language-context";
import { ServiceWorkerRegister } from "@/components/providers/sw-register";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ms" suppressHydrationWarning>
      <body className={clsx(bodoni.variable, jost.variable, "antialiased font-body bg-background text-foreground")}>
        <LanguageProvider>
          <QueryProvider>
            <ToastProvider>
              <UserProvider>
                {children}
                <Toaster />
                <ServiceWorkerRegister />
              </UserProvider>
            </ToastProvider>
          </QueryProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
