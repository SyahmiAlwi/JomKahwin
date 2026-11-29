"use client";

import { useMemo, useState } from "react";
import { Dialog } from "@/components/ui/custom-dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  useGuests,
  useAddGuest,
  useAddGuestsBulk,
  useUpdateGuest,
  useDeleteGuest,
  type DbGuest,
} from "@/lib/supabase/queries/guests";
import { useWedding } from "@/components/providers/wedding-provider";
import { useUser } from "@/components/providers/user-provider";
import { createClient } from "@/lib/supabase/client";
import { logActivity } from "@/lib/activity-log";
import { Page, PageHeader, AddButton, Panel, Stats, Field, Empty, Skeleton, Ico, JK } from "@/components/ui/jk";
import { RsvpShareDialog, WaIcon } from "@/components/features/rsvp-share-dialog";
import { formatDateMY } from "@/lib/supabase/queries/events";
import { useRsvpSettings, rsvpUrl, waLink, inviteMessage, type RsvpSettings } from "@/lib/supabase/queries/rsvp";

// ── Constants ─────────────────────────────────────────────────

type GroupId = "Keluarga Lelaki" | "Keluarga Perempuan" | "Kawan" | "Rakan Kerja" | "RSVP Online";

const GROUP_CONFIG: Record<GroupId, { label: string; tone: string }> = {
  "Keluarga Lelaki":    { label: "Keluarga L",  tone: "#0F4C3A" },
  "Keluarga Perempuan": { label: "Keluarga P",  tone: "#7A1F1F" },
  "Kawan":              { label: "Kawan",       tone: "#1A6650" },
  "Rakan Kerja":        { label: "Rakan Kerja", tone: "#9A7B2A" },
  "RSVP Online":        { label: "RSVP Online", tone: "#5B6B8C" },
};

/** Groups a couple can pick when adding a guest by hand. */
const GROUPS: GroupId[] = ["Keluarga Lelaki", "Keluarga Perempuan", "Kawan", "Rakan Kerja"];
/** Groups shown in the list; "RSVP Online" is filled by guests replying via the open link. */
const LIST_GROUPS: GroupId[] = [...GROUPS, "RSVP Online"];

const RSVP: { key: DbGuest["rsvp_status"]; label: string; color: string; icon: React.ReactNode }[] = [
  { key: "hadir", label: "Hadir", color: "#0F4C3A", icon: <path d="M5 12l5 5L20 7" /> },
  { key: "tidak", label: "Tidak hadir", color: "#7A1F1F", icon: <path d="M6 6l12 12M18 6L6 18" /> },
  { key: "pending", label: "Belum jawab", color: "#9A7B2A", icon: <><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4" /><path d="M12 17.5h.01" /></> },
];

// ── RSVP segmented control ───────────────────────────────────

function RsvpToggle({ value, onChange, name }: { value: string; onChange: (v: string) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={`RSVP ${name}`} className="flex flex-shrink-0 overflow-hidden rounded-lg" style={{ border: "1px solid rgba(15,76,58,0.14)" }}>
      {RSVP.map((o, i) => {
        const on = value === o.key;
        return (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.label}
            title={o.label}
            onClick={() => onChange(o.key)}
            className="flex items-center justify-center cursor-pointer transition-colors"
            style={{
              width: 30, height: 28, border: 0,
              borderLeft: i ? "1px solid rgba(15,76,58,0.10)" : 0,
              background: on ? o.color : "transparent",
              color: on ? JK.cream : o.color,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{o.icon}</svg>
          </button>
        );
      })}
    </div>
  );
}

// ── Guest row ────────────────────────────────────────────────

function GuestRow({ guest, tone, rsvp, onRsvpChange, onDelete }: {
  guest: DbGuest;
  tone: string;
  rsvp: RsvpSettings | undefined;
  onRsvpChange: (id: string, v: string) => void;
  onDelete: (id: string) => void;
}) {
  const initials = guest.name.split(" ").map((s: string) => s[0]).slice(0, 2).join("").toUpperCase();
  const inviteHref =
    rsvp?.rsvp_enabled && guest.rsvp_token
      ? waLink(
          inviteMessage({
            settings: rsvp,
            url: rsvpUrl(rsvp.rsvp_code, guest.rsvp_token),
            guestName: guest.name,
            dateLabel: rsvp.rsvp_date ? formatDateMY(rsvp.rsvp_date) : null,
          }),
          guest.phone,
        )
      : null;

  return (
    <div className="jk-row" style={{ paddingRight: 4 }}>
      <span
        className="flex items-center justify-center rounded-full flex-shrink-0"
        style={{ width: 30, height: 30, background: `${tone}18`, color: tone, fontSize: 11.5, fontWeight: 700 }}
        aria-hidden
      >
        {initials}
      </span>
      <div className="flex-1 min-w-0">
        <div className="jk-row-title">{guest.name}</div>
        <div className="jk-row-sub">
          <span className="jk-num" style={{ color: JK.ink500 }}>{guest.pax} pax</span>
          {guest.relation ? ` · ${guest.relation}` : ""}
          {guest.rsvp_responded_at ? <span style={{ color: JK.emerald }}> · jawab online</span> : null}
        </div>
        {guest.rsvp_message && (
          <div className="mt-0.5 truncate text-[12px] italic" style={{ color: JK.ink500 }} title={guest.rsvp_message}>
            “{guest.rsvp_message}”
          </div>
        )}
      </div>
      {inviteHref && (
        <a
          href={inviteHref}
          target="_blank"
          rel="noopener noreferrer"
          className="jk-icon-btn"
          style={{ width: 30, height: 30, color: "#1A6650" }}
          aria-label={`Hantar jemputan RSVP kepada ${guest.name} melalui WhatsApp`}
          title="Hantar jemputan WhatsApp"
        >
          <WaIcon size={14} />
        </a>
      )}
      {guest.phone && (
        <a href={`tel:${guest.phone}`} className="jk-icon-btn hidden sm:inline-flex" style={{ width: 30, height: 30 }} aria-label={`Telefon ${guest.name}`}>
          <Ico.phone size={14} />
        </a>
      )}
      <RsvpToggle name={guest.name} value={guest.rsvp_status} onChange={(v) => onRsvpChange(guest.id, v)} />
      <button type="button" className="jk-icon-btn is-danger" style={{ width: 30, height: 30 }} aria-label={`Padam ${guest.name}`} onClick={() => onDelete(guest.id)}>
        <Ico.trash size={14} />
      </button>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────

export default function GuestsPage() {
  const { weddingId } = useWedding();
  const { user } = useUser();
  const { toast } = useToast();
  const { data: guests = [], isLoading } = useGuests();
  const addGuest = useAddGuest();
  const addBulk = useAddGuestsBulk();
  const updateGuest = useUpdateGuest();
  const deleteGuest = useDeleteGuest();
  const { data: rsvp } = useRsvpSettings();

  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeGroup, setActiveGroup] = useState<GroupId | null>(null);
  const [modal, setModal] = useState(false);
  const [newGuest, setNewGuest] = useState({ name: "", group: GROUPS[0] as GroupId, relation: "", pax: "1", phone: "" });

  const guestList = guests as DbGuest[];

  const filtered = useMemo(() => {
    if (!search.trim()) return guestList;
    const q = search.toLowerCase();
    return guestList.filter((g) => g.name.toLowerCase().includes(q) || g.relation?.toLowerCase().includes(q));
  }, [guestList, search]);

  const byGroup = useMemo(() => {
    const map = Object.fromEntries(LIST_GROUPS.map((g) => [g, [] as DbGuest[]])) as Record<GroupId, DbGuest[]>;
    for (const g of filtered) {
      const key = g.group_name as GroupId;
      if (map[key]) map[key].push(g);
    }
    return map;
  }, [filtered]);

  const allByGroup = useMemo(() => {
    const map = Object.fromEntries(LIST_GROUPS.map((g) => [g, 0])) as Record<GroupId, number>;
    for (const g of guestList) if (g.group_name && g.group_name in map) map[g.group_name as GroupId] += g.pax;
    return map;
  }, [guestList]);

  const totalPax = guestList.reduce((s, g) => s + g.pax, 0);
  const confirmedPax = guestList.filter((g) => g.rsvp_status === "hadir").reduce((s, g) => s + g.pax, 0);
  const declined = guestList.filter((g) => g.rsvp_status === "tidak").length;
  const pending = guestList.filter((g) => g.rsvp_status === "pending").length;

  const handleRsvpChange = async (id: string, value: string) => {
    try {
      await updateGuest.mutateAsync({ id, rsvp_status: value as DbGuest["rsvp_status"] });
    } catch {
      toast({ title: "Ralat", variant: "error" });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Padam tetamu ini?")) return;
    try {
      await deleteGuest.mutateAsync(id);
    } catch {
      toast({ title: "Ralat", variant: "error" });
    }
  };

  const handleAdd = async () => {
    if (!newGuest.name.trim()) {
      toast({ title: "Sila masukkan nama tetamu", variant: "error" });
      return;
    }
    try {
      await addGuest.mutateAsync({
        name: newGuest.name,
        group_name: newGuest.group,
        group_color: "",
        relation: newGuest.relation,
        pax: parseInt(newGuest.pax) || 1,
        phone: newGuest.phone,
      });
      toast({ title: "Tetamu ditambah", variant: "default" });
      setModal(false);
      setNewGuest({ name: "", group: newGuest.group, relation: "", pax: "1", phone: "" });
      if (weddingId && user) {
        const supabase = createClient();
        await logActivity({ supabase, weddingId, userId: user.id, action: "guests.add", entityType: "guest", entityName: newGuest.name });
      }
    } catch (err) {
      toast({ title: "Ralat", description: err instanceof Error ? err.message : "Cuba lagi", variant: "error" });
    }
  };

  /** Contact Picker API (Chrome on Android). Same idea as the app's "Pilih dari kenalan". */
  const canPickContacts = typeof navigator !== "undefined" && "contacts" in navigator && typeof window !== "undefined" && "ContactsManager" in window;
  const pickContacts = async () => {
    type Picked = { name?: string[]; tel?: string[] };
    const nav = navigator as unknown as { contacts: { select: (p: string[], o: { multiple: boolean }) => Promise<Picked[]> } };
    let picked: Picked[];
    try {
      picked = await nav.contacts.select(["name", "tel"], { multiple: true });
    } catch {
      return; // cancelled
    }
    const norm = (p: string) => { const d = p.replace(/\D/g, ""); return d.startsWith("0") ? "6" + d : d; };
    const havePhones = new Set(guestList.map((g) => g.phone).filter(Boolean).map((p) => norm(p!)));
    const haveNames = new Set(guestList.map((g) => g.name.trim().toLowerCase()));
    const people = picked
      .map((c) => ({ name: (c.name?.[0] ?? "").trim(), phone: (c.tel?.[0] ?? "").trim() }))
      .filter((p) => p.name && !haveNames.has(p.name.toLowerCase()) && !(p.phone && havePhones.has(norm(p.phone))));
    const skipped = picked.length - people.length;
    if (people.length === 0) {
      if (picked.length) toast({ title: "Semua kenalan dipilih sudah ada dalam senarai", variant: "default" });
      return;
    }
    try {
      await addBulk.mutateAsync({ people, group_name: newGuest.group });
      toast({
        title: `${people.length} tetamu ditambah`,
        description: `Masuk dalam kumpulan ${GROUP_CONFIG[newGuest.group].label}${skipped ? ` · ${skipped} sudah ada` : ""}`,
        variant: "success",
      });
      setModal(false);
      if (weddingId && user) {
        await logActivity({ supabase: createClient(), weddingId, userId: user.id, action: "guests.add", entityType: "guest", entityName: people.length === 1 ? people[0].name : `${people.length} kenalan` });
      }
    } catch (err) {
      toast({ title: "Ralat", description: err instanceof Error ? err.message : "Cuba lagi", variant: "error" });
    }
  };

  if (isLoading) return <Skeleton rows={6} />;

  const visibleGroups = activeGroup ? [activeGroup] : LIST_GROUPS;
  const chipGroups = LIST_GROUPS.filter((g) => g !== "RSVP Online" || allByGroup[g] > 0);
  const anyVisible = visibleGroups.some((g) => byGroup[g].length > 0);

  return (
    <Page>
      <PageHeader
        title="Tetamu"
        meta={`${guestList.length} jemputan · ${totalPax} pax`}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="jk-btn jk-btn-ghost jk-btn-sm"
              onClick={() => setRsvpOpen(true)}
              aria-label="Kongsi E-Kad dan RSVP"
            >
              <WaIcon size={14} /> E-Kad
            </button>
            <AddButton label="Tetamu" onClick={() => setModal(true)} />
          </div>
        }
      />

      <Panel>
        <Stats
          items={[
            { label: "Pax hadir", value: confirmedPax, color: JK.emerald },
            { label: "Hadir", value: guestList.filter((g) => g.rsvp_status === "hadir").length },
            { label: "Tidak", value: declined, color: declined ? JK.rose : undefined },
            { label: "Belum", value: pending, color: pending ? JK.goldDeep : undefined },
          ]}
        />
      </Panel>

      {guestList.length > 0 && (
        <>
          <div className="relative mt-3 mb-2">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: JK.ink300 }}><Ico.search /></span>
            <input
              className="jk-input"
              style={{ paddingLeft: 36, height: 40 }}
              placeholder="Cari nama atau hubungan"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari tetamu"
            />
          </div>

          <div className="jk-chips" role="group" aria-label="Tapis kumpulan">
            <button type="button" className="jk-chip" aria-pressed={activeGroup === null} onClick={() => setActiveGroup(null)}>
              Semua <span className="jk-chip-count">{totalPax}</span>
            </button>
            {chipGroups.map((g) => (
              <button key={g} type="button" className="jk-chip" aria-pressed={activeGroup === g} onClick={() => setActiveGroup(activeGroup === g ? null : g)}>
                <span className="jk-dot" style={{ background: GROUP_CONFIG[g].tone }} />
                {GROUP_CONFIG[g].label}
                <span className="jk-chip-count">{allByGroup[g]}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {guestList.length === 0 ? (
        <Panel className="mt-3">
          <Empty title="Belum ada tetamu" body="Mula dengan keluarga terdekat, kemudian kawan dan rakan kerja.">
            <button className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => setModal(true)}><Ico.plus size={15} /> Tambah tetamu</button>
          </Empty>
        </Panel>
      ) : !anyVisible ? (
        <Panel className="mt-3"><Empty title="Tiada padanan" body={search ? `Tiada tetamu sepadan dengan "${search}".` : "Kumpulan ini masih kosong."} /></Panel>
      ) : (
        visibleGroups.map((g) => {
          const list = byGroup[g];
          if (list.length === 0) return null;
          const pax = list.reduce((s, x) => s + x.pax, 0);
          return (
            <section key={g}>
              <div className="jk-sec">
                <h2 className="jk-sec-label flex items-center gap-1.5">
                  <span className="jk-dot" style={{ background: GROUP_CONFIG[g].tone }} />
                  {GROUP_CONFIG[g].label}
                </h2>
                <span style={{ fontSize: 11, color: JK.ink500, fontVariantNumeric: "tabular-nums" }}>{list.length} · {pax} pax</span>
              </div>
              <Panel>
                {list.map((guest) => (
                  <GuestRow key={guest.id} guest={guest} tone={GROUP_CONFIG[g].tone} rsvp={rsvp} onRsvpChange={handleRsvpChange} onDelete={handleDelete} />
                ))}
              </Panel>
            </section>
          );
        })
      )}

      <RsvpShareDialog isOpen={rsvpOpen} onClose={() => setRsvpOpen(false)} />

      <Dialog isOpen={modal} onClose={() => setModal(false)} title="Tetamu baharu">
        <div className="jk-form">
          {canPickContacts && (
            <>
              <button type="button" className="jk-btn jk-btn-ghost jk-btn-block" onClick={pickContacts} disabled={addBulk.isPending}>
                <Ico.users size={15} /> {addBulk.isPending ? "Menambah..." : `Pilih dari kenalan → ${GROUP_CONFIG[newGuest.group].label}`}
              </button>
              <p className="text-center text-[11.5px]" style={{ color: JK.ink500 }}>atau isi manual</p>
            </>
          )}
          <Field label="Nama">
            <input className="jk-input" autoFocus placeholder="Nama penuh" value={newGuest.name} onChange={(e) => setNewGuest((d) => ({ ...d, name: e.target.value }))} />
          </Field>
          <div className="jk-form-row">
            <Field label="Kumpulan">
              <select className="jk-input" value={newGuest.group} onChange={(e) => setNewGuest((d) => ({ ...d, group: e.target.value as GroupId }))}>
                {GROUPS.map((g) => <option key={g} value={g}>{GROUP_CONFIG[g].label}</option>)}
              </select>
            </Field>
            <Field label="Pax">
              <input type="number" inputMode="numeric" min="1" className="jk-input" value={newGuest.pax} onChange={(e) => setNewGuest((d) => ({ ...d, pax: e.target.value }))} />
            </Field>
          </div>
          <div className="jk-form-row">
            <Field label="Hubungan">
              <input className="jk-input" placeholder="Sepupu, jiran" value={newGuest.relation} onChange={(e) => setNewGuest((d) => ({ ...d, relation: e.target.value }))} />
            </Field>
            <Field label="Telefon">
              <input type="tel" inputMode="tel" className="jk-input" placeholder="+60" value={newGuest.phone} onChange={(e) => setNewGuest((d) => ({ ...d, phone: e.target.value }))} />
            </Field>
          </div>
          <button className="jk-btn jk-btn-primary jk-btn-block" onClick={handleAdd} disabled={addGuest.isPending}>
            {addGuest.isPending ? "Menyimpan..." : "Simpan tetamu"}
          </button>
        </div>
      </Dialog>
    </Page>
  );
}
