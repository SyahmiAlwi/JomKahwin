"use client";

import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: React.ReactNode;
    className?: string;
}

/** Bottom sheet on phones, compact centred panel from `sm` up. */
export function Dialog({ isOpen, onClose, title, children, className }: DialogProps) {
    const reduce = useReducedMotion();
    const [wide, setWide] = React.useState(false);

    React.useEffect(() => {
        const mq = window.matchMedia("(min-width: 640px)");
        const sync = () => setWide(mq.matches);
        sync();
        mq.addEventListener("change", sync);
        return () => mq.removeEventListener("change", sync);
    }, []);

    React.useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        if (isOpen) {
            document.addEventListener("keydown", handleEscape);
            document.body.style.overflow = "hidden";
        }
        return () => {
            document.removeEventListener("keydown", handleEscape);
            document.body.style.overflow = "unset";
        };
    }, [isOpen, onClose]);

    const from = reduce ? { opacity: 0 } : wide ? { opacity: 0, y: 12, scale: 0.98 } : { y: "100%" };
    const to = reduce ? { opacity: 1 } : wide ? { opacity: 1, y: 0, scale: 1 } : { y: 0 };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={onClose}
                        className="fixed inset-0 z-[60]"
                        style={{ background: "rgba(11,30,24,0.45)" }}
                    />

                    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 pointer-events-none">
                        <motion.div
                            role="dialog"
                            aria-modal="true"
                            aria-label={title}
                            initial={from}
                            animate={to}
                            exit={from}
                            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                            className={cn(
                                "pointer-events-auto relative w-full sm:max-w-md max-h-[88vh] overflow-y-auto",
                                "rounded-t-[20px] sm:rounded-2xl px-4 pt-3 pb-4 sm:p-5",
                                className
                            )}
                            style={{
                                background: "#FFFDF8",
                                boxShadow: "0 -8px 40px rgba(11,30,24,0.18)",
                                paddingBottom: wide ? undefined : "calc(16px + env(safe-area-inset-bottom, 0px))",
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="sm:hidden mx-auto mb-2 h-1 w-9 rounded-full" style={{ background: "rgba(15,76,58,0.18)" }} />

                            <div className="flex items-center gap-3 mb-3">
                                {title && (
                                    <h2 className="flex-1 min-w-0 font-heading italic font-semibold text-[21px] leading-tight" style={{ color: "#0F4C3A" }}>
                                        {title}
                                    </h2>
                                )}
                                <button onClick={onClose} className="jk-icon-btn ml-auto" aria-label="Tutup" style={{ width: 32, height: 32 }}>
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            {children}
                        </motion.div>
                    </div>
                </>
            )}
        </AnimatePresence>
    );
}
