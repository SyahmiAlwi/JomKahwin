"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MiniOrnament } from "@/components/ui/songket-strip";

/* Compact page kit shared by every dashboard screen (see `.jk-*` in globals.css). */

export const JK = {
  emerald: "#9C4D63",
  emeraldSoft: "rgba(156,77,99,0.08)",
  gold: "#9DB59A",
  goldDeep: "#6F8A6C",
  rose: "#A8566C",
  roseSoft: "rgba(168,86,108,0.08)",
  ink: "#2E1F24",
  ink500: "#7A6168",
  ink300: "#B39CA2",
  cream: "#FDF5F2",
} as const;

export function fmtMyr(n: number) {
  return "RM" + Number(n || 0).toLocaleString("en-MY", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("jk-page", className)}>{children}</div>;
}

/**
 * Screen header. Without an action it is the centred ornament + italic serif
 * title; with an action (e.g. AddButton) the title sits left and the action right.
 */
export function PageHeader({ title, meta, action, back }: { title: ReactNode; meta?: ReactNode; action?: ReactNode; back?: string }) {
  const backBtn = back && (
    <Link href={back} className="jk-icon-btn" aria-label="Kembali" style={{ marginLeft: -8, flexShrink: 0 }}>
      <Ico.back />
    </Link>
  );
  if (action) {
    return (
      <header style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, padding: "8px 4px 14px" }}>
        {backBtn}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 className="jk-title" style={{ fontSize: 30, lineHeight: 1 }}>{title}</h1>
          {meta && <div className="jk-meta" style={{ marginTop: 6, letterSpacing: 0.2 }}>{meta}</div>}
        </div>
        {action}
      </header>
    );
  }
  return (
    <header className="jk-head">
      {back && <span className="jk-head-back">{backBtn}</span>}
      <div className="jk-head-orn"><MiniOrnament /></div>
      <h1 className="jk-title">{title}</h1>
      {meta && <div className="jk-meta">{meta}</div>}
    </header>
  );
}

/** Round rose "+" button used in screen headers. */
export function AddButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="tap"
      style={{
        flexShrink: 0, width: 44, height: 44, borderRadius: 22, border: "none",
        background: "#D4738A", color: "#FDF5F2", display: "flex", alignItems: "center", justifyContent: "center",
        boxShadow: "0 4px 12px rgba(212,115,138,0.3)", cursor: "pointer",
      }}
    >
      <Ico.plus size={20} sw={2.5} />
    </button>
  );
}

export function Section({ title, action, href, onAction, children, first }: {
  title: ReactNode; action?: string; href?: string; onAction?: () => void; children?: ReactNode; first?: boolean;
}) {
  return (
    <section>
      <div className="jk-sec" style={first ? { paddingTop: 4 } : undefined}>
        <div className="jk-sec-title">
          <span className="jk-sec-line" />
          <h2 className="jk-sec-label">{title}</h2>
        </div>
        {action && href && <Link href={href} className="jk-sec-action">{action}<Ico.chevron size={14} /></Link>}
        {action && onAction && <button type="button" onClick={onAction} className="jk-sec-action">{action}<Ico.chevron size={14} /></button>}
      </div>
      {children}
    </section>
  );
}

export function Panel({ children, className, pad, style, ornate }: { children: ReactNode; className?: string; pad?: boolean; style?: React.CSSProperties; ornate?: boolean }) {
  return <div className={cn("jk-panel", pad && "jk-panel-pad", ornate && "is-ornate", className)} style={style}>{children}</div>;
}

export function Meter({ pct, color = JK.emerald, className }: { pct: number; color?: string; className?: string }) {
  return (
    <div className={cn("jk-meter", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} />
    </div>
  );
}

export function Stats({ items }: { items: { label: string; value: ReactNode; color?: string }[] }) {
  return (
    <div className="jk-stats">
      {items.map((s) => (
        <div key={s.label}>
          <div className="jk-stat-label">{s.label}</div>
          <div className="jk-stat-value" style={s.color ? { color: s.color } : undefined}>{s.value}</div>
        </div>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="jk-field">
      <span className="jk-label">{label}</span>
      {children}
    </label>
  );
}

export function Empty({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="jk-empty">
      <div className="jk-empty-title">{title}</div>
      {body && <div className="jk-empty-body">{body}</div>}
      {children && <div className="jk-empty-actions">{children}</div>}
    </div>
  );
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="jk-page" aria-busy="true">
      <div className="jk-skel" style={{ height: 30, width: "45%", marginBottom: 14 }} />
      <div className="jk-skel" style={{ height: 76, marginBottom: 16 }} />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="jk-skel" style={{ height: 44, marginBottom: 6 }} />
      ))}
    </div>
  );
}

/* ── Icons (stroke, 24 grid, consistent weight) ───────────────── */

type IP = { size?: number; color?: string; sw?: number };
const svg = (size: number, color: string, sw: number) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: sw,
  strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});

export const Ico = {
  plus: ({ size = 18, color = "currentColor", sw = 2.2 }: IP) => <svg {...svg(size, color, sw)}><path d="M12 5v14M5 12h14" /></svg>,
  trash: ({ size = 16, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><path d="M3 6h18" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" /></svg>,
  edit: ({ size = 16, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>,
  chevron: ({ size = 16, color = "currentColor", sw = 2 }: IP) => <svg {...svg(size, color, sw)}><path d="m9 18 6-6-6-6" /></svg>,
  down: ({ size = 16, color = "currentColor", sw = 2 }: IP) => <svg {...svg(size, color, sw)}><path d="m6 9 6 6 6-6" /></svg>,
  back: ({ size = 20, color = "currentColor", sw = 2 }: IP) => <svg {...svg(size, color, sw)}><path d="m15 18-6-6 6-6" /></svg>,
  search: ({ size = 16, color = "currentColor", sw = 2 }: IP) => <svg {...svg(size, color, sw)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  phone: ({ size = 16, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" /></svg>,
  wallet: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2" /><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-3" /><path d="M21 9h-5a3 3 0 0 0 0 6h5V9z" /></svg>,
  check: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><rect x="3" y="4" width="18" height="18" rx="3" /><path d="M8 12l3 3 5-6" /></svg>,
  tick: ({ size = 14, color = "currentColor", sw = 2.6 }: IP) => <svg {...svg(size, color, sw)}><path d="M5 12l5 5L20 7" /></svg>,
  users: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.8" /><path d="M15 14.5c2.5.4 5 2 5 4.5" /></svg>,
  calendar: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>,
  heart: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><path d="M12 20s-7-4.5-9-9c-1.4-3 1-7 5-6 1.7.4 3 1.6 4 3 1-1.4 2.3-2.6 4-3 4-1 6.4 3 5 6-2 4.5-9 9-9 9z" /></svg>,
  store: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><path d="M3 9l1.5-5h15L21 9" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /><path d="M5 12v8h14v-8" /></svg>,
  clock: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  coin: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><path d="M12 2v20" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>,
  note: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h5" /></svg>,
  pulse: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>,
  gear: ({ size = 18, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>,
  pin: ({ size = 14, color = "currentColor", sw = 1.8 }: IP) => <svg {...svg(size, color, sw)}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>,
  more: ({ size = 18, color = "currentColor", sw = 2 }: IP) => <svg {...svg(size, color, sw)}><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>,
};

/* ── Artifact primitives (1:1 with the design artifact's jk-shared) ── */

export type PillTone = "gold" | "emerald" | "rose" | "cream" | "muted";
const PILL: Record<PillTone, { bg: string; fg: string; bd: string }> = {
  gold: { bg: "rgba(157,181,154,0.18)", fg: "#6F8A6C", bd: "rgba(157,181,154,0.5)" },
  emerald: { bg: "rgba(156,77,99,0.1)", fg: "#9C4D63", bd: "rgba(156,77,99,0.25)" },
  rose: { bg: "rgba(168,86,108,0.1)", fg: "#A8566C", bd: "rgba(168,86,108,0.25)" },
  cream: { bg: "#F8E9E4", fg: "#4A3539", bd: "rgba(74,53,57,0.15)" },
  muted: { bg: "rgba(0,0,0,0.04)", fg: "#7A6168", bd: "rgba(0,0,0,0.08)" },
};
export function Pill({ children, tone = "gold", style }: { children: ReactNode; tone?: PillTone; style?: React.CSSProperties }) {
  const t = PILL[tone];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 9px", borderRadius: 999, fontSize: 11, fontWeight: 600, letterSpacing: 0.2, background: t.bg, color: t.fg, border: `0.5px solid ${t.bd}`, whiteSpace: "nowrap", ...style }}>
      {children}
    </span>
  );
}

export type BtnKind = "primary" | "gold" | "ghost" | "danger";
const BTN: Record<BtnKind, { bg: string; fg: string; bd: string }> = {
  primary: { bg: "linear-gradient(180deg, #B4687D 0%, #9C4D63 100%)", fg: "#FDF5F2", bd: "rgba(0,0,0,0.1)" },
  gold: { bg: "linear-gradient(180deg, #C3D3BE 0%, #88A385 100%)", fg: "#2E1F24", bd: "rgba(111,138,108,0.5)" },
  ghost: { bg: "transparent", fg: "#9C4D63", bd: "rgba(156,77,99,0.3)" },
  danger: { bg: "#FDF5F2", fg: "#A8566C", bd: "rgba(168,86,108,0.3)" },
};
export function Btn({ children, kind = "primary", icon, onClick, style, full, disabled, type = "button", href }: {
  children?: ReactNode; kind?: BtnKind; icon?: ReactNode; onClick?: () => void; style?: React.CSSProperties; full?: boolean; disabled?: boolean; type?: "button" | "submit"; href?: string;
}) {
  const k = BTN[kind];
  const s: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px 18px", width: full ? "100%" : "auto",
    borderRadius: 12, border: `1px solid ${k.bd}`, background: k.bg, color: k.fg, fontSize: 14, fontWeight: 600, letterSpacing: 0.1,
    cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.6 : 1, textDecoration: "none",
    boxShadow: kind === "primary" || kind === "gold" ? "0 1px 0 rgba(255,255,255,0.25) inset, 0 4px 12px rgba(0,0,0,0.12)" : "none",
    ...style,
  };
  if (href) return <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="tap" style={s}>{icon}{children}</a>;
  return <button type={type} className="tap" onClick={onClick} disabled={disabled} style={s}>{icon}{children}</button>;
}

/** Artifact Card: white, r18, soft rose shadow; `ornate` adds the sage border. */
export function Card({ children, style, ornate, onClick, className }: { children: ReactNode; style?: React.CSSProperties; ornate?: boolean; onClick?: () => void; className?: string }) {
  return (
    <div
      onClick={onClick}
      className={cn(onClick && "tap", className)}
      style={{
        background: "#fff", borderRadius: 18, padding: 16, position: "relative", cursor: onClick ? "pointer" : undefined,
        boxShadow: "0 1px 0 rgba(156,77,99,0.04), 0 8px 24px rgba(156,77,99,0.06)",
        border: ornate ? "1px solid rgba(157,181,154,0.45)" : "1px solid rgba(156,77,99,0.06)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Centred ornament + 30px italic title + small subtitle (artifact ScreenHeader). */
export function ScreenHeader({ title, subtitle, back }: { title: ReactNode; subtitle?: ReactNode; back?: string }) {
  return (
    <div style={{ padding: "8px 20px 18px", textAlign: "center", position: "relative" }}>
      {back && (
        <Link href={back} className="jk-icon-btn" aria-label="Kembali" style={{ position: "absolute", left: 4, top: 4 }}>
          <Ico.back />
        </Link>
      )}
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}><MiniOrnament /></div>
      <h1 className="font-heading" style={{ fontSize: 30, fontWeight: 600, color: "#9C4D63", fontStyle: "italic", lineHeight: 1.1 }}>{title}</h1>
      {subtitle && <div style={{ fontSize: 12, color: "#7A6168", marginTop: 4, letterSpacing: 0.3 }}>{subtitle}</div>}
    </div>
  );
}

/** Dashed "+ Tambah …" button used under lists in the artifact. */
export function DashedAdd({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tap"
      style={{
        appearance: "none", cursor: "pointer", padding: 14, borderRadius: 16, border: "1.5px dashed rgba(156,77,99,0.25)",
        background: "rgba(255,255,255,0.4)", color: "#9C4D63", fontSize: 14, fontWeight: 600,
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%",
      }}
    >
      <Ico.plus size={18} /> {children}
    </button>
  );
}

/** Sage uppercase field label + child (artifact sheet forms). */
export function SheetField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ display: "block" }}>
      <div style={{ fontSize: 11, letterSpacing: 0.8, textTransform: "uppercase", color: "#6F8A6C", fontWeight: 600, marginBottom: 4 }}>{label}</div>
      {children}
    </label>
  );
}

export const inputSty: React.CSSProperties = {
  width: "100%", padding: "12px 14px", border: "1px solid rgba(156,77,99,0.18)", borderRadius: 12, background: "#fff",
  fontSize: 14, color: "#2E1F24", outline: "none",
};

/** Screen body wrapper: 16px side padding and 110px bottom like the artifact. */
export function Screen({ children, label, wide }: { children: ReactNode; label?: string; wide?: boolean }) {
  return <div data-screen-label={label} className={cn("jk-screen", wide && "jk-screen-wide")} style={{ padding: "8px 0 24px" }}>{children}</div>;
}
