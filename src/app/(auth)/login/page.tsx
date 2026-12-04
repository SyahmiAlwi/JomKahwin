"use client";

import { motion, useReducedMotion } from "framer-motion";
import { AuthForm } from "@/components/features/auth-form";
import { useT } from "@/lib/i18n/language-context";
import { SongketStrip } from "@/components/ui/songket-strip";
import { Ico } from "@/components/ui/jk";
import { LogoMark, Wordmark } from "@/components/ui/logo-mark";

export default function LoginPage() {
    const t = useT();
    const reduce = useReducedMotion();
    const features = [
        { icon: <Ico.wallet size={17} />, text: t("auth.features.budget") },
        { icon: <Ico.users size={17} />, text: t("auth.features.guests") },
        { icon: <Ico.check size={17} />, text: t("auth.features.checklist") },
        { icon: <Ico.calendar size={17} />, text: t("auth.features.countdown") },
    ];

    return (
        <main className="min-h-screen flex" style={{ background: "#FDF5F2" }}>
            {/* Brand panel (desktop) */}
            <aside
                className="hidden lg:flex lg:w-[42%] relative flex-col justify-between overflow-hidden"
                style={{ background: "linear-gradient(160deg, #9C4D63 0%, #9C4D63 50%, #6E3349 100%)", color: "#FDF5F2" }}
            >
                <SongketStrip height={12} color="#C3D3BE" accent="#6F8A6C" />
                <div className="px-12 max-w-md">
                    <div className="mb-6"><LogoMark size={96} color="#FDF5F2" dot="#C3D3BE" /></div>
                    <h1><Wordmark size={46} /></h1>
                    <p className="mt-3" style={{ fontSize: 16, lineHeight: 1.5, color: "rgba(250,228,233,0.85)" }}>{t("brand.tagline")}</p>
                    <ul className="mt-8 space-y-2.5">
                        {features.map((f) => (
                            <li key={f.text} className="flex items-center gap-3" style={{ fontSize: 14, color: "rgba(253,245,242,0.85)" }}>
                                <span className="flex items-center justify-center rounded-lg" style={{ width: 30, height: 30, background: "rgba(157,181,154,0.18)", color: "#C3D3BE" }}>{f.icon}</span>
                                {f.text}
                            </li>
                        ))}
                    </ul>
                </div>
                <p className="px-12 pb-8" style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(250,228,233,0.5)" }}>
                    {t("auth.footerTagline")}
                </p>
            </aside>

            {/* Form */}
            <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 overflow-y-auto">
                <div className="lg:hidden text-center mb-5">
                    <div className="inline-flex items-center gap-2.5">
                        <LogoMark size={44} />
                        <Wordmark size={26} color="#9C4D63" accent="#88A385" />
                    </div>
                    <p style={{ fontSize: 13, color: "#7A6168", marginTop: 2 }}>{t("brand.taglineShort")}</p>
                </div>

                <motion.div
                    className="w-full max-w-sm"
                    initial={reduce ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                    <div className="jk-panel" style={{ padding: 20 }}>
                        <AuthForm />
                    </div>
                    <p className="text-center mt-4" style={{ fontSize: 11.5, color: "#7A6168" }}>
                        {t("auth.terms")}{" "}
                        <span style={{ color: "#9C4D63", fontWeight: 600 }}>{t("auth.termsOfService")}</span>{" "}
                        {t("auth.termsSuffix")}
                    </p>
                </motion.div>
            </div>
        </main>
    );
}
