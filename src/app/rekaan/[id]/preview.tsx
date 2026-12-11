"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { InvitationView } from "@/components/features/invitation-view";
import { demoInvite } from "@/components/public/demo";

const bar: React.CSSProperties = { position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 10, display: "flex", justifyContent: "center", gap: 10, padding: "12px 16px calc(12px + env(safe-area-inset-bottom, 0px))", background: "#FDF5F2", borderTop: "1px solid rgba(46,31,36,0.12)" };
const btn: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "center", minHeight: 48, padding: "0 20px", borderRadius: 12, fontSize: 16, fontWeight: 500, textDecoration: "none", flex: "0 1 220px" };

/** The full invitation with sample details. RSVP is not sent (`demo`). */
export function Preview({ id }: { id: string }) {
  // The countdown depends on the current time, so the card renders in the browser only.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  return (
    <div style={{ paddingBottom: 88, minHeight: "100dvh" }}>
      {ready && <InvitationView invite={demoInvite(id)} code="demo" token={null} design={id} demo />}
      <nav style={bar} aria-label="Tindakan">
        {/* Plain links: the public pages load their own stylesheets. */}
        <a href="/rekaan" style={{ ...btn, border: "1px solid rgba(46,31,36,0.25)", color: "#2E1F24" }}>Semua rekaan</a>
        <Link href="/login" style={{ ...btn, background: "#9C4D63", color: "#FDF5F2" }}>Guna rekaan ini</Link>
      </nav>
    </div>
  );
}
