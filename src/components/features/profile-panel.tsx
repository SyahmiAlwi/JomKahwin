"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { Section, Panel, Field, JK } from "@/components/ui/jk";
import { ImageCropperDialog } from "@/components/ui/image-cropper-dialog";
import { useUser } from "@/components/providers/user-provider";
import { useWedding } from "@/components/providers/wedding-provider";
import { useToast } from "@/components/ui/use-toast";
import { useMyProfile, useUpdateProfile, type Gender, type Profile } from "@/lib/supabase/queries/profile";

const EMPTY: Profile = { full_name: "", gender: null, phone: "", birth_date: "", bio: "", avatar_url: null };

/** "Profil" tab of /dashboard/settings: photo, name, gender, phone, birth date, bio. */
export function ProfilePanel({ en }: { en: boolean }) {
    const L = (ms: string, e: string) => (en ? e : ms);
    const { user, uploadPhoto, isLoading: uploading } = useUser();
    const { refreshWedding } = useWedding();
    const { toast } = useToast();
    const { data: profile, isLoading } = useMyProfile();
    const update = useUpdateProfile();

    // Unsaved edits layered over the saved profile
    const [edits, setEdits] = useState<Partial<Profile>>({});
    const form: Profile = { ...EMPTY, ...profile, ...edits };
    const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setEdits((e) => ({ ...e, [k]: v }));

    const dirty = !!profile && (["full_name", "gender", "phone", "birth_date", "bio"] as const).some((k) => (form[k] ?? "") !== (profile[k] ?? ""));

    // ── Photo ──
    const fileRef = useRef<HTMLInputElement>(null);
    const [cropSrc, setCropSrc] = useState<string | null>(null);
    const avatar = (user?.user_metadata?.avatar_url as string | undefined) || profile?.avatar_url || null;
    const initial = (form.full_name || user?.email || "?").charAt(0).toUpperCase();

    const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        if (!f.type.startsWith("image/")) {
            toast({ title: L("Fail bukan gambar", "Not an image file"), variant: "error" });
            return;
        }
        setCropSrc(URL.createObjectURL(f));
    };
    const onCropped = async (blob: Blob) => {
        if (cropSrc) URL.revokeObjectURL(cropSrc);
        setCropSrc(null);
        await uploadPhoto(new File([blob], "profile-photo.jpg", { type: "image/jpeg" }));
        refreshWedding();
    };
    const removePhoto = async () => {
        try {
            await update.mutateAsync({ avatar_url: null });
            refreshWedding();
            toast({ title: L("Gambar dibuang", "Photo removed"), variant: "default" });
        } catch (err) {
            toast({ title: L("Gagal buang gambar", "Couldn't remove photo"), description: err instanceof Error ? err.message : undefined, variant: "error" });
        }
    };

    // ── Save ──
    const phoneOk = !form.phone.trim() || /^\+?[0-9\s-]{8,15}$/.test(form.phone.trim());
    const save = async () => {
        if (!form.full_name.trim()) {
            toast({ title: L("Nama tak boleh kosong", "Name can't be empty"), variant: "error" });
            return;
        }
        if (!phoneOk) {
            toast({ title: L("No. telefon tak sah", "Invalid phone number"), variant: "error" });
            return;
        }
        try {
            const { avatar_url: _skip, ...fields } = form;
            void _skip;
            await update.mutateAsync(fields);
            setEdits({});
            refreshWedding();
            toast({ title: L("Profil dikemas kini", "Profile updated"), variant: "success" });
        } catch (err) {
            toast({ title: L("Gagal simpan profil", "Couldn't save profile"), description: err instanceof Error ? err.message : undefined, variant: "error" });
        }
    };

    const today = new Date().toISOString().slice(0, 10);
    const GENDERS: { v: Gender; ms: string; en: string }[] = [
        { v: "perempuan", ms: "Perempuan", en: "Female" },
        { v: "lelaki", ms: "Lelaki", en: "Male" },
    ];

    if (isLoading) return <div className="jk-skel" style={{ height: 320, borderRadius: 18 }} />;

    return (
        <>
            {/* Photo */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "8px 0 4px" }}>
                <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    aria-label={L("Tukar gambar profil", "Change profile photo")}
                    className="tap"
                    style={{ position: "relative", width: 104, height: 104, borderRadius: "50%", border: "3px solid #9DB59A", padding: 0, cursor: "pointer", background: "linear-gradient(135deg, #B4687D, #9C4D63)", boxShadow: "0 6px 18px rgba(156,77,99,0.2)" }}
                >
                    <span className="font-heading" style={{ width: "100%", height: "100%", borderRadius: "50%", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", color: "#FDF5F2", fontSize: 40, fontWeight: 600 }}>
                        {avatar
                            // eslint-disable-next-line @next/next/no-img-element
                            ? <img src={avatar} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            : initial}
                    </span>
                    <span style={{ position: "absolute", right: 0, bottom: 0, width: 32, height: 32, borderRadius: "50%", background: "#fff", border: "1px solid rgba(156,77,99,0.2)", display: "flex", alignItems: "center", justifyContent: "center", color: JK.emerald }}>
                        {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                    </span>
                </button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPick} />
                <div style={{ display: "flex", gap: 8 }}>
                    <button type="button" className="jk-btn jk-btn-ghost jk-btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                        <Camera className="h-3.5 w-3.5" /> {avatar ? L("Tukar Gambar", "Change Photo") : L("Muat Naik Gambar", "Upload Photo")}
                    </button>
                    {avatar && (
                        <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={removePhoto} disabled={uploading || update.isPending}>
                            <Trash2 className="h-3.5 w-3.5" /> {L("Buang", "Remove")}
                        </button>
                    )}
                </div>
            </div>

            <Section title={L("Maklumat Diri", "Personal Details")}>
                <Panel pad>
                    <div className="jk-form">
                        <Field label={L("Nama Penuh", "Full Name")}>
                            <input className="jk-input" value={form.full_name} maxLength={80} placeholder={L("cth. Nur Aisyah", "e.g. Nur Aisyah")} onChange={(e) => set("full_name", e.target.value)} />
                        </Field>
                        <Field label={L("Jantina", "Gender")}>
                            <div role="radiogroup" aria-label={L("Jantina", "Gender")} style={{ display: "flex", gap: 8 }}>
                                {GENDERS.map((g) => {
                                    const on = form.gender === g.v;
                                    return (
                                        <button key={g.v} type="button" role="radio" aria-checked={on} className="tap" onClick={() => set("gender", on ? null : g.v)}
                                            style={{ flex: 1, minHeight: 42, borderRadius: 12, cursor: "pointer", fontSize: 13.5, fontWeight: 600, border: on ? "1px solid transparent" : "1px solid rgba(156,77,99,0.2)", background: on ? "#9C4D63" : "#fff", color: on ? "#FDF5F2" : "#2E1F24" }}>
                                            {en ? g.en : g.ms}
                                        </button>
                                    );
                                })}
                            </div>
                        </Field>
                        <Field label={L("No. Telefon", "Phone Number")}>
                            <input className="jk-input" type="tel" inputMode="tel" value={form.phone} maxLength={16} placeholder="012-345 6789" onChange={(e) => set("phone", e.target.value)}
                                style={phoneOk ? undefined : { borderColor: JK.rose }} />
                        </Field>
                        <Field label={L("Tarikh Lahir", "Date of Birth")}>
                            <input className="jk-input" type="date" value={form.birth_date} max={today} onChange={(e) => set("birth_date", e.target.value)} />
                        </Field>
                        <Field label={L("Tentang Saya", "About Me")}>
                            <textarea className="jk-input" rows={3} maxLength={240} value={form.bio} placeholder={L("Sikit pasal diri anda…", "A little about yourself…")} onChange={(e) => set("bio", e.target.value)} style={{ resize: "vertical", minHeight: 80, paddingTop: 10 }} />
                        </Field>
                        <Field label={L("E-mel", "Email")}>
                            <input className="jk-input" value={user?.email ?? "–"} disabled style={{ opacity: 0.6, cursor: "not-allowed" }} />
                        </Field>
                        <p style={{ fontSize: 11.5, color: JK.ink500, marginTop: -6 }}>{L("E-mel log masuk tak boleh ditukar.", "Your login email can't be changed.")}</p>
                        <button type="button" className="jk-btn jk-btn-primary jk-btn-block" onClick={save} disabled={!dirty || update.isPending}>
                            {update.isPending ? L("Menyimpan…", "Saving…") : L("Simpan Profil", "Save Profile")}
                        </button>
                    </div>
                </Panel>
            </Section>

            <ImageCropperDialog
                open={!!cropSrc}
                onOpenChange={(o) => { if (!o) { if (cropSrc) URL.revokeObjectURL(cropSrc); setCropSrc(null); } }}
                imageSrc={cropSrc}
                onCropComplete={onCropped}
            />
        </>
    );
}
