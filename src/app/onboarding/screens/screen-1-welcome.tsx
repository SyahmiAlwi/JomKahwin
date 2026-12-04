"use client";

import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import { useOnboarding } from "@/lib/contexts/onboarding-context";
import { useT } from "@/lib/i18n/language-context";
import { SongketStrip } from "@/components/ui/songket-strip";
import { Ico } from "@/components/ui/jk";

export default function Screen1Welcome() {
  const router = useRouter();
  const t = useT();
  const reduce = useReducedMotion();
  const { nextScreen, skipOnboarding } = useOnboarding();

  const handleSkip = () => {
    skipOnboarding();
    router.push("/dashboard");
  };

  const features = [
    { icon: <Ico.wallet size={18} />, title: t("onb.s1.feat1.title"), desc: t("onb.s1.feat1.desc") },
    { icon: <Ico.users size={18} />, title: t("onb.s1.feat2.title"), desc: t("onb.s1.feat2.desc") },
    { icon: <Ico.check size={18} />, title: t("onb.s1.feat3.title"), desc: t("onb.s1.feat3.desc") },
    { icon: <Ico.calendar size={18} />, title: t("onb.s1.feat4.title"), desc: t("onb.s1.feat4.desc") },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Hero */}
      <div
        className="relative flex-shrink-0 text-center"
        style={{ background: "linear-gradient(160deg, #9C4D63 0%, #9C4D63 50%, #6E3349 100%)", color: "#FDF5F2" }}
      >
        <SongketStrip height={10} color="#C3D3BE" accent="#6F8A6C" />
        <button
          onClick={handleSkip}
          className="absolute top-4 right-3 h-9 px-3 rounded-lg text-sm font-medium transition-colors hover:bg-white/10"
          style={{ color: "rgba(250,228,233,0.75)" }}
        >
          {t("onb.skip")}
        </button>

        <motion.div
          className="px-6 pt-10 pb-8"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex justify-center mb-4" style={{ color: "#C3D3BE" }}>
            <Ico.heart size={28} />
          </div>
          <h1 className="font-heading italic font-semibold leading-[1.05]" style={{ fontSize: 34 }}>
            {t("onb.s1.title1")}<br />
            <span style={{ color: "#C3D3BE" }}>{t("onb.s1.title2")}</span>
          </h1>
          <p className="max-w-xs mx-auto mt-2" style={{ fontSize: 14.5, lineHeight: 1.5, color: "rgba(250,228,233,0.85)" }}>
            {t("onb.s1.subtitle")}
          </p>
        </motion.div>
      </div>

      {/* Features: one grouped list */}
      <div className="flex-1 px-4 pt-4 w-full max-w-md mx-auto">
        <div className="jk-panel">
          {features.map((f) => (
            <div key={f.title} className="jk-row" style={{ minHeight: 56 }}>
              <span className="jk-glyph" style={{ background: "rgba(156,77,99,0.08)", color: "#9C4D63" }}>{f.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="jk-row-title" style={{ fontWeight: 600, whiteSpace: "normal" }}>{f.title}</div>
                <div className="jk-row-sub" style={{ whiteSpace: "normal" }}>{f.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="px-4 pt-4 w-full max-w-md mx-auto" style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}>
        <Button size="lg" className="w-full" onClick={nextScreen}>
          {t("onb.s1.cta")}
          <ChevronRight className="h-5 w-5" />
        </Button>
        <p className="text-center text-xs text-muted-foreground mt-2">{t("onb.s1.footer")}</p>
      </div>
    </div>
  );
}
