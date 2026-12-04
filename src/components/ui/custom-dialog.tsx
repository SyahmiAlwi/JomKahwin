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
                        style={{ background: "rgba(110,51,73,0.5)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)" }}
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
                                "pointer-events-auto relative w-full sm:max-w-[560px] max-h-[85vh] overflow-y-auto",
                                "rounded-t-[24px] sm:rounded-[24px] px-[18px] pt-3 pb-6",
                                className
                            )}
                            style={{
                                background: "#FDF5F2",
                                boxShadow: "0 -10px 40px rgba(0,0,0,0.25)",
                                paddingBottom: wide ? undefined : "calc(16px + env(safe-area-inset-bottom, 0px))",
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="absolute left-1/2 -translate-x-1/2" style={{ top: 6, width: 36, height: 4, borderRadius: 2, background: "rgba(156,77,99,0.18)" }} />

                            <div
                                className="flex items-center justify-between"
                                style={{ margin: "0 -18px 16px", padding: "6px 16px 8px", borderBottom: "0.5px solid rgba(157,181,154,0.3)" }}
                            >
                                <button onClick={onClose} className="tap" style={{ border: 0, background: "transparent", color: "#9C4D63", fontSize: 14, fontWeight: 500, cursor: "pointer", width: 56, textAlign: "left" }}>
                                    Batal
                                </button>
                                <h2 className="flex-1 min-w-0 truncate text-center font-heading" style={{ fontSize: 17, fontWeight: 600, fontStyle: "italic", color: "#9C4D63" }}>
                                    {title}
                                </h2>
                                <button onClick={onClose} className="jk-icon-btn" aria-label="Tutup" style={{ width: 32, height: 32, marginLeft: 24 }}>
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
