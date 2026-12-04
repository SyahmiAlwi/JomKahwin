"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { Page, ScreenHeader, inputSty, Ico } from "@/components/ui/jk";
import { BLOG_CATS, BLOG_POSTS } from "@/lib/blog-posts";
import { PostCard, catLabel } from "@/components/features/blog";

/* Blog — 1:1 with the artifact's BlogScreen. */

export default function BlogPage() {
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const list = BLOG_POSTS.filter((p) => (cat === "all" || p.cat === cat) && (!needle || `${p.ms.title} ${p.ms.excerpt} ${p.en.title} ${p.en.excerpt}`.toLowerCase().includes(needle)));
  const [first, ...rest] = list;

  return (
    <Page>
      <div data-screen-label="Blog">
        <ScreenHeader title="Blog" subtitle={L("Panduan kahwin: prosedur nikah, atur cara, bajet dan persiapan", "Wedding guides: marriage procedure, programme, budget and planning")} />
        <div style={{ padding: "0 0 12px", display: "flex", flexDirection: "column", gap: 10 }}>
          <label style={{ position: "relative", display: "block" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", display: "flex" }}><Ico.search size={17} color="#B39CA2" /></span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Cari artikel...", "Search articles...")} aria-label={L("Cari artikel", "Search articles")} style={{ ...inputSty, paddingLeft: 38, fontSize: 16 }} />
          </label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[["all", L("Semua", "All")], ...Object.keys(BLOG_CATS).map((k) => [k, catLabel(k, en)])].map(([k, l]) => (
              <button key={k} onClick={() => setCat(k)} aria-pressed={cat === k} className="tap"
                style={{ minHeight: 36, padding: "0 14px", borderRadius: 999, cursor: "pointer", fontSize: 12.5, fontWeight: 600, border: cat === k ? "1px solid transparent" : "1px solid rgba(156,77,99,0.2)", background: cat === k ? "#9C4D63" : "#fff", color: cat === k ? "#FDF5F2" : "#2E1F24" }}>
                {l}
              </button>
            ))}
          </div>
        </div>
        {list.length === 0 && <div style={{ textAlign: "center", color: "#7A6168", fontSize: 14, padding: 30 }}>{L("Tiada artikel yang sepadan.", "No matching articles.")}</div>}
        {first && <PostCard post={first} featured en={en} />}
        {rest.length > 0 && (
          <div style={{ padding: "14px 0 0", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 12 }}>
            {rest.map((p) => <PostCard key={p.slug} post={p} en={en} />)}
          </div>
        )}
      </div>
    </Page>
  );
}
