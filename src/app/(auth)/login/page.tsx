"use client";

import { motion, useReducedMotion } from "framer-motion";
import { AuthForm } from "@/components/features/auth-form";
import { useT } from "@/lib/i18n/language-context";
import { SongketStrip } from "@/components/ui/songket-strip";
import { Ico } from "@/components/ui/jk";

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
        <main className="min-h-screen flex" style={{ background: "#FBF5E7" }}>
            {/* Brand panel (desktop) */}
            <aside
                className="hidden lg:flex lg:w-[42%] relative flex-col justify-between overflow-hidden"
                style={{ background: "linear-gradient(160deg, #13573F 0%, #0F4C3A 50%, #0A3328 100%)", color: "#FBF5E7" }}
            >
                <SongketStrip height={12} color="#D8BF85" accent="#9A7B2A" />
                <div className="px-12 max-w-md">
                    <div className="flex items-center gap-2 mb-6" style={{ color: "#D8BF85" }}>
                        <Ico.heart size={22} />
                    </div>
                    <h1 className="font-heading italic font-semibold" style={{ fontSize: 52, lineHeight: 1 }}>JomKahwin!</h1>
                    <p className="mt-3" style={{ fontSize: 16, lineHeight: 1.5, color: "rgba(235,221,180,0.85)" }}>{t("brand.tagline")}</p>
                    <ul className="mt-8 space-y-2.5">
                        {features.map((f) => (
                            <li key={f.text} className="flex items-center gap-3" style={{ fontSize: 14, color: "rgba(251,245,231,0.85)" }}>
                                <span className="flex items-center justify-center rounded-lg" style={{ width: 30, height: 30, background: "rgba(201,169,97,0.18)", color: "#D8BF85" }}>{f.icon}</span>
                                {f.text}
                            </li>
                        ))}
                    </ul>
                </div>
                <p className="px-12 pb-8" style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(235,221,180,0.5)" }}>
                    {t("auth.footerTagline")}
                </p>
            </aside>

            {/* Form */}
            <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 overflow-y-auto">
                <div className="lg:hidden text-center mb-5">
                    <div className="inline-flex items-center gap-1.5" style={{ color: "#0F4C3A" }}>
                        <Ico.heart size={20} />
                        <span className="font-heading italic font-semibold" style={{ fontSize: 28 }}>{t("brand.title")}</span>
                    </div>
                    <p style={{ fontSize: 13, color: "#6B6045", marginTop: 2 }}>{t("brand.taglineShort")}</p>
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
                    <p className="text-center mt-4" style={{ fontSize: 11.5, color: "#6B6045" }}>
                        {t("auth.terms")}{" "}
                        <span style={{ color: "#0F4C3A", fontWeight: 600 }}>{t("auth.termsOfService")}</span>{" "}
                        {t("auth.termsSuffix")}
                    </p>
                </motion.div>
            </div>
        </main>
    );
}
