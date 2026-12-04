"use client";

import Link from "next/link";
import { LogoMark } from "@/components/ui/logo-mark";
import { SongketStrip } from "@/components/ui/songket-strip";
import { Ico } from "@/components/ui/jk";
import { BLOG_CATS, BLOG_POSTS, type Block, type Post } from "@/lib/blog-posts";

/* Blog pieces — 1:1 with the artifact's BlogCover / PostCard / BlogBody / BlogStrip. */

const BULAN = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogos", "Sep", "Okt", "Nov", "Dis"];
const BULAN_L = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_L = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const fmtPostDate = (iso: string, en: boolean, long = false) => {
  const d = new Date(iso + "T00:00:00");
  return `${d.getDate()} ${(long ? (en ? MONTHS_L : BULAN_L) : en ? MONTHS : BULAN)[d.getMonth()]} ${d.getFullYear()}`;
};
export const catLabel = (k: string, en: boolean) => (BLOG_CATS[k] ? (en ? BLOG_CATS[k].en : BLOG_CATS[k].ms) : k);
export const postText = (p: Post, en: boolean) => (en ? p.en : p.ms);
export const blogHref = (slug: string) => `/dashboard/blog/${slug}`;

const Svg = ({ size, color, children }: { size: number; color: string; children: React.ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);

export function BlogCatIcon({ k, size = 22, color }: { k: string; size?: number; color?: string }) {
  const c = BLOG_CATS[k] ?? BLOG_CATS.persiapan;
  const s = color ?? c.color;
  if (c.icon === "list") return <Svg size={size} color={s}><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></Svg>;
  if (c.icon === "check") return <Ico.check size={size} color={s} />;
  if (c.icon === "wallet") return <Ico.wallet size={size} color={s} />;
  if (c.icon === "mic") return <Svg size={size} color={s}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" /></Svg>;
  return <Svg size={size} color={s}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z" /><path d="M4 19a2 2 0 0 1 2-2h13" /><path d="M9 7h6" /></Svg>;
}

export function BlogCover({ post, tall }: { post: Post; tall?: boolean }) {
  const c = BLOG_CATS[post.cat] ?? BLOG_CATS.persiapan;
  return (
    <div aria-hidden style={{ position: "relative", height: tall ? 200 : 120, overflow: "hidden", backgroundColor: c.soft, backgroundImage: `radial-gradient(circle at 85% 20%, ${c.color}22 0, transparent 45%), radial-gradient(circle at 10% 110%, ${c.color}18 0, transparent 50%)` }}>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}><SongketStrip height={10} color={c.color} accent="#C3D3BE" /></div>
      <div style={{ position: "absolute", left: 18, top: 16, width: tall ? 56 : 44, height: tall ? 56 : 44, borderRadius: 14, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 6px 16px ${c.color}22` }}>
        <BlogCatIcon k={post.cat} size={tall ? 28 : 22} />
      </div>
      <div style={{ position: "absolute", right: 14, bottom: 14, opacity: 0.9 }}><LogoMark size={tall ? 70 : 48} color={c.color} dot="#88A385" /></div>
    </div>
  );
}

export function PostCard({ post, featured, en }: { post: Post; featured?: boolean; en: boolean }) {
  const t = postText(post, en);
  const c = BLOG_CATS[post.cat] ?? BLOG_CATS.persiapan;
  return (
    <Link href={blogHref(post.slug)} className="tap no-underline" style={{ textAlign: "left", padding: 0, cursor: "pointer", borderRadius: 18, overflow: "hidden", background: "#fff", border: "1px solid rgba(156,77,99,0.1)", boxShadow: "0 6px 18px rgba(156,77,99,0.07)", display: "flex", flexDirection: "column", width: "100%" }}>
      <BlogCover post={post} tall={featured} />
      <div style={{ padding: featured ? "16px 18px 18px" : "12px 14px 14px", display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontSize: 11, letterSpacing: 1, textTransform: "uppercase", fontWeight: 700, color: c.color }}>{catLabel(post.cat, en)}</div>
        <div className="font-heading" style={{ fontSize: featured ? 24 : 17, fontWeight: 600, color: "#2E1F24", lineHeight: 1.2 }}>{t.title}</div>
        {featured && <div style={{ fontSize: 13.5, color: "#7A6168", lineHeight: 1.5 }}>{t.excerpt}</div>}
        <div style={{ fontSize: 11.5, color: "#B39CA2" }}>{fmtPostDate(post.date, en)} · {post.mins} {en ? "min read" : "minit bacaan"}</div>
      </div>
    </Link>
  );
}

export function BlogBody({ blocks, color }: { blocks: Block[]; color: string }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.h) return <h2 key={i} className="font-heading" style={{ fontSize: 21, fontWeight: 600, color: "#2E1F24", margin: "22px 0 6px", lineHeight: 1.25 }}>{b.h}</h2>;
        if (b.p) return <p key={i} style={{ fontSize: 15.5, lineHeight: 1.7, color: "#4A3539", margin: "8px 0" }}>{b.p}</p>;
        if (b.ul) return <ul key={i} style={{ margin: "8px 0", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6, listStyle: "disc" }}>{b.ul.map((x, j) => <li key={j} style={{ fontSize: 15, lineHeight: 1.6, color: "#4A3539" }}>{x}</li>)}</ul>;
        if (b.ol) return <ol key={i} style={{ margin: "8px 0", paddingLeft: 22, display: "flex", flexDirection: "column", gap: 6, listStyle: "decimal" }}>{b.ol.map((x, j) => <li key={j} style={{ fontSize: 15, lineHeight: 1.6, color: "#4A3539" }}>{x}</li>)}</ol>;
        if (b.tip) return (
          <div key={i} style={{ margin: "18px 0 8px", padding: "12px 14px", borderRadius: 12, background: "#E6EEE3", color: "#33403A", fontSize: 14, lineHeight: 1.55, display: "flex", gap: 10 }}>
            <span style={{ flexShrink: 0 }}><Svg size={18} color="#566F53"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></Svg></span>
            <span>{b.tip}</span>
          </div>
        );
        if (b.note) return <div key={i} style={{ margin: "10px 0", padding: "10px 14px", borderRadius: 12, background: "#F8E9E4", color: "#7A6168", fontSize: 13, lineHeight: 1.55 }}>{b.note}</div>;
        if (b.link) return <p key={i} style={{ margin: "4px 0 10px", fontSize: 13 }}><a href={b.link.url} target="_blank" rel="noopener noreferrer" style={{ color, textDecoration: "underline" }}>{b.link.text}</a></p>;
        return null;
      })}
    </>
  );
}

/** Dashboard strip: latest two posts. */
export function BlogStrip({ en }: { en: boolean }) {
  return (
    <div>
      <div className="jk-sec">
        <span className="jk-sec-line" />
        <h2 className="jk-sec-label">{en ? "From the Blog" : "Dari Blog"}</h2>
        <Link href="/dashboard/blog" className="jk-sec-action no-underline">{en ? "See all" : "Lihat semua"} <Ico.chevron size={12} /></Link>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {BLOG_POSTS.slice(0, 2).map((p) => (
          <Link key={p.slug} href={blogHref(p.slug)} className="tap no-underline" style={{ textAlign: "left", cursor: "pointer", display: "flex", gap: 12, alignItems: "center", padding: 10, borderRadius: 14, border: "1px solid rgba(156,77,99,0.1)", background: "#fff" }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: BLOG_CATS[p.cat]?.soft, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><BlogCatIcon k={p.cat} size={20} /></div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: "#2E1F24", lineHeight: 1.3 }}>{postText(p, en).title}</div>
              <div style={{ fontSize: 11.5, color: "#B39CA2", marginTop: 2 }}>{catLabel(p.cat, en)} · {p.mins} {en ? "min read" : "minit bacaan"}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
