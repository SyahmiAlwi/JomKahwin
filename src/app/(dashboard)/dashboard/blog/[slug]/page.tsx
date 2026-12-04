"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLanguage } from "@/lib/i18n/language-context";
import { Page, Ico } from "@/components/ui/jk";
import { LogoMark } from "@/components/ui/logo-mark";
import { chipBtn } from "@/lib/tentatif";
import { BLOG_CATS, BLOG_POSTS } from "@/lib/blog-posts";
import { BlogCover, BlogBody, PostCard, catLabel, postText, fmtPostDate, blogHref } from "@/components/features/blog";

/* Blog article — 1:1 with the artifact's BlogArticle. */

export default function BlogArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang } = useLanguage();
  const en = lang === "en";
  const L = (ms: string, e: string) => (en ? e : ms);
  const post = BLOG_POSTS.find((p) => p.slug === slug) ?? BLOG_POSTS[0];
  const t = postText(post, en);
  const c = BLOG_CATS[post.cat] ?? BLOG_CATS.persiapan;
  const [copied, setCopied] = useState(false);
  const link = typeof window !== "undefined" ? window.location.origin + blogHref(post.slug) : blogHref(post.slug);
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* blocked */ } };
  const related = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 2);
  const wa = `https://wa.me/?text=${encodeURIComponent(t.title + "\n" + link)}`;

  return (
    <Page>
      <article data-screen-label="Blog artikel">
        <div style={{ padding: "6px 0 12px" }}>
          <Link href="/dashboard/blog" className="tap" style={{ ...chipBtn(false), minHeight: 36 }}><Ico.back size={14} /> {L("Semua artikel", "All articles")}</Link>
        </div>
        <div style={{ borderRadius: 20, overflow: "hidden", border: "1px solid rgba(156,77,99,0.1)" }}><BlogCover post={post} tall /></div>
        <div style={{ maxWidth: 680, margin: "0 auto" }}>
          <div style={{ fontSize: 12, letterSpacing: 1, textTransform: "uppercase", fontWeight: 700, color: c.color, marginTop: 18 }}>{catLabel(post.cat, en)}</div>
          <h1 className="font-heading" style={{ fontSize: "clamp(26px, 5vw, 36px)", fontWeight: 600, color: "#2E1F24", lineHeight: 1.12, margin: "8px 0 10px" }}>{t.title}</h1>
          <div style={{ fontSize: 13, color: "#7A6168", display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <span>the.syinfinity</span><span>·</span><span>{fmtPostDate(post.date, en, true)}</span><span>·</span><span>{post.mins} {L("minit bacaan", "min read")}</span>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
            <button onClick={copy} className="tap" style={chipBtn(false)}>{copied ? L("Disalin ✓", "Copied ✓") : L("Salin pautan", "Copy link")}</button>
            <a href={wa} target="_blank" rel="noopener noreferrer" style={chipBtn(true)}>{L("Kongsi di WhatsApp", "Share on WhatsApp")}</a>
          </div>
          <div style={{ marginTop: 10 }}><BlogBody blocks={t.body} color={c.color} /></div>

          <div style={{ marginTop: 26, borderRadius: 18, padding: "16px 18px", backgroundColor: "#9C4D63", backgroundImage: "linear-gradient(135deg, #9C4D63 0%, #86405A 100%)", color: "#FDF5F2", display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <LogoMark size={46} color="#FDF5F2" dot="#C3D3BE" />
            <div style={{ flex: "1 1 200px" }}>
              <div className="font-heading" style={{ fontSize: 19, fontStyle: "italic" }}>{L("Rancang majlis anda dengan the.syinfinity", "Plan your wedding with the.syinfinity")}</div>
              <div style={{ fontSize: 13, color: "#F3DED8", marginTop: 4 }}>{L("Kad jemputan digital, planner perkahwinan dan emcee.", "Digital invitations, a wedding planner and an emcee.")}</div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link href="/dashboard/ekad" className="tap" style={{ ...chipBtn(false), background: "#FDF5F2" }}>{L("Kad Jemputan", "Invitation")}</Link>
              <Link href="/dashboard/servis" className="tap" style={{ ...chipBtn(false), background: "transparent", color: "#FDF5F2", borderColor: "rgba(253,245,242,0.5)" }}>Emcee</Link>
            </div>
          </div>

          <div style={{ fontSize: 11, letterSpacing: 0.8, textTransform: "uppercase", color: "#6F8A6C", fontWeight: 600, marginBottom: 4, marginTop: 28 }}>{L("Artikel berkaitan", "Related articles")}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            {related.map((p) => <PostCard key={p.slug} post={p} en={en} />)}
          </div>
        </div>
      </article>
    </Page>
  );
}
