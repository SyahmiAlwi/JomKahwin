"use client";

import { useEffect, useState } from "react";
import { isDemo, resetDemo } from "@/lib/demo/client";

/** A thin bar over the dashboard while it runs on sample data (demo mode). */
export function DemoBanner() {
  const [state, setState] = useState<{ demo: boolean; framed: boolean }>({ demo: false, framed: false });
  useEffect(() => {
    // Read after mount: the cookie and the frame are only known in the browser.
    const t = setTimeout(() => setState({ demo: isDemo(), framed: window.self !== window.top }), 0);
    return () => clearTimeout(t);
  }, []);
  if (!state.demo) return null;

  const bar: React.CSSProperties = {
    position: "sticky", top: 0, zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap",
    padding: state.framed ? "6px 10px" : "8px 16px", background: "#2E1F24", color: "#FDF5F2", fontSize: state.framed ? 12 : 13,
  };
  const link: React.CSSProperties = { color: "#F6CFD8", fontWeight: 600, textDecoration: "underline", background: "none", border: 0, padding: 0, cursor: "pointer", font: "inherit" };

  return (
    <div style={bar} role="status">
      <span>{state.framed ? "Demo · data contoh" : "Mod demo: data contoh Syahira & Syahmi, disimpan dalam pelayar ini sahaja."}</span>
      <button type="button" style={link} onClick={() => { resetDemo(); window.location.reload(); }}>Set semula</button>
      <a href="/login" target="_top" style={link}>Daftar percuma</a>
    </div>
  );
}
