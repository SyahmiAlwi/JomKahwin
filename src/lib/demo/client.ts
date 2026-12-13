"use client";

import { DEMO_EMAIL, DEMO_PARTNER_ID, DEMO_USER_ID, DEMO_WEDDING_ID, seed, type Db, type Row } from "./seed";

/*
 * Demo mode: a stand-in for the Supabase browser client, so the real app pages run on sample
 * data without an account. Data lives in this browser only (localStorage), is shared by every
 * tab and frame of the site (the laptop and the phone on the landing page show the same plan),
 * and never reaches the database. It covers what the app uses: plain table reads and writes
 * with eq/in/match/order/limit/single, a few RPCs, auth and a no-op realtime channel.
 */

export const DEMO_COOKIE = "sy_demo";
const KEY = "sy_demo_db_v1";
export const DEMO_EVENT = "sy-demo-change";

export function isDemo() {
  return typeof document !== "undefined" && document.cookie.split("; ").includes(`${DEMO_COOKIE}=1`);
}

let db: Db | null = null;
function load(): Db {
  if (db) return db;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) db = JSON.parse(raw) as Db;
    else {
      // First visit: store the sample right away, so every frame starts from the same copy.
      db = seed();
      localStorage.setItem(KEY, JSON.stringify(db));
    }
  } catch {
    db = seed();
  }
  return db;
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* storage full: the change lives until the page reloads */
  }
  window.dispatchEvent(new Event(DEMO_EVENT));
}
/** Another tab or frame changed the demo: drop the cached copy so the next read sees it. */
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      db = null;
      window.dispatchEvent(new Event(DEMO_EVENT));
    }
  });
}
export function resetDemo() {
  db = seed();
  save();
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
type Result = { data: unknown; error: { message: string; code?: string } | null; count?: number | null };

const DEFAULTS: Record<string, Record<string, unknown>> = {
  guests: { pax: 1, rsvp_status: "pending", rsvp_source: "manual", rsvp_message: null, rsvp_responded_at: null, relation: null, phone: null, group_name: null, group_color: null, event_id: null },
  checklist_tasks: { status: "not_yet", completed: false, assigned_to: [], notes: "", sort_order: 0, is_important: false, event_id: null, pic: null, due: null },
  events: { time: null, venue: null, guests: null, budget: null },
  notes: { title: null, body: null, images: [] },
  wedding_vendors: { phone: "", estimated_price: 0, amount_paid: 0, status: "", notes: "", budget_category_id: null, due: null },
  budget_categories: { event_id: null, allocated: 0, color: "#9C4D63" },
  budget_funds: { event_id: null },
};

class Query implements PromiseLike<Result> {
  private op: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private filters: ((r: Row) => boolean)[] = [];
  private orders: [string, boolean][] = [];
  private max: number | null = null;
  private mode: "many" | "single" | "maybe" = "many";
  private payload: unknown = null;
  private returning = false;

  constructor(private table: string) {}

  select() { this.returning = true; return this; }
  insert(rows: unknown) { this.op = "insert"; this.payload = rows; return this; }
  upsert(rows: unknown) { this.op = "upsert"; this.payload = rows; return this; }
  update(values: unknown) { this.op = "update"; this.payload = values; return this; }
  delete() { this.op = "delete"; return this; }
  eq(col: string, v: unknown) { this.filters.push((r) => r[col] === v); return this; }
  neq(col: string, v: unknown) { this.filters.push((r) => r[col] !== v); return this; }
  is(col: string, v: unknown) { this.filters.push((r) => (r[col] ?? null) === v); return this; }
  in(col: string, vs: unknown[]) { this.filters.push((r) => vs.includes(r[col])); return this; }
  match(obj: Record<string, unknown>) { Object.entries(obj).forEach(([k, v]) => this.eq(k, v)); return this; }
  gte(col: string, v: string | number) { this.filters.push((r) => (r[col] as string | number) >= v); return this; }
  lte(col: string, v: string | number) { this.filters.push((r) => (r[col] as string | number) <= v); return this; }
  order(col: string, opts?: { ascending?: boolean }) { this.orders.push([col, opts?.ascending !== false]); return this; }
  limit(n: number) { this.max = n; return this; }
  single() { this.mode = "single"; return this; }
  maybeSingle() { this.mode = "maybe"; return this; }

  then<A = Result, B = never>(ok?: ((v: Result) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return Promise.resolve().then(() => this.run()).then(ok, bad);
  }

  private shape(rows: Row[]): Result {
    const out = clone(rows);
    if (this.mode === "many") return { data: out, error: null, count: out.length };
    if (out.length === 1) return { data: out[0], error: null };
    if (this.mode === "maybe" && out.length === 0) return { data: null, error: null };
    return { data: null, error: { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" } };
  }

  private run(): Result {
    const all = load();
    const table = (all[this.table] ??= []);
    const match = (r: Row) => this.filters.every((f) => f(r));

    if (this.op === "select") {
      let rows = table.filter(match);
      if (this.orders.length) {
        rows = [...rows].sort((a, b) => {
          for (const [col, asc] of this.orders) {
            const x = a[col] as string | number | null, y = b[col] as string | number | null;
            if (x === y) continue;
            if (x === null || x === undefined) return 1;
            if (y === null || y === undefined) return -1;
            return (x < y ? -1 : 1) * (asc ? 1 : -1);
          }
          return 0;
        });
      }
      if (this.max !== null) rows = rows.slice(0, this.max);
      return this.shape(rows);
    }

    const now = new Date().toISOString();
    if (this.op === "insert" || this.op === "upsert") {
      const input = (Array.isArray(this.payload) ? this.payload : [this.payload]) as Record<string, unknown>[];
      const written: Row[] = [];
      for (const r of input) {
        const existing = this.op === "upsert" && r.id ? table.find((t) => t.id === r.id) : undefined;
        if (existing) {
          Object.assign(existing, r, { updated_at: now });
          written.push(existing);
          continue;
        }
        const row = {
          ...(DEFAULTS[this.table] ?? {}),
          id: uid(),
          created_at: now,
          updated_at: now,
          user_id: DEMO_USER_ID,
          wedding_id: DEMO_WEDDING_ID,
          ...r,
        } as Row;
        if (this.table === "guests" && !row.rsvp_token) row.rsvp_token = uid().slice(0, 12);
        table.push(row);
        written.push(row);
      }
      save();
      return this.returning ? this.shape(written) : { data: null, error: null };
    }

    if (this.op === "update") {
      const rows = table.filter(match);
      rows.forEach((r) => Object.assign(r, this.payload as object, this.table === "notes" ? { updated_at: now } : {}));
      save();
      return this.returning ? this.shape(rows) : { data: null, error: null };
    }

    // delete
    const gone = table.filter(match);
    all[this.table] = table.filter((r) => !match(r));
    save();
    return this.returning ? this.shape(gone) : { data: null, error: null };
  }
}

const NOT_IN_DEMO = { message: "Tidak tersedia dalam demo. Daftar percuma untuk guna sepenuhnya." };

const demoUser = () => {
  const me = load().profiles?.find((p) => p.id === DEMO_USER_ID) ?? {};
  return {
    id: DEMO_USER_ID,
    aud: "authenticated",
    role: "authenticated",
    email: DEMO_EMAIL,
    app_metadata: { provider: "demo" },
    user_metadata: { full_name: (me as Row).full_name ?? "Syahmi", gender: (me as Row).gender ?? "lelaki" },
    created_at: "2026-12-01T00:00:00Z",
  };
};
const demoSession = () => ({ access_token: "demo", refresh_token: "demo", token_type: "bearer", expires_in: 3600, expires_at: 4102444800, user: demoUser() });

function rpc(name: string, args: Record<string, unknown> = {}): Promise<Result> {
  const all = load();
  const w = all.weddings[0];
  const ok = (data: unknown): Result => ({ data: clone(data), error: null });
  switch (name) {
    case "get_or_create_wedding":
      return Promise.resolve(ok([{ id: w.id, invite_code: w.invite_code, owner_id: w.owner_id }]));
    case "get_wedding_members":
      return Promise.resolve(ok(all.wedding_members.map((m) => {
        const p = all.profiles.find((x) => x.id === m.user_id);
        return { user_id: m.user_id, joined_at: m.joined_at, full_name: p?.full_name ?? null, avatar_url: p?.avatar_url ?? null };
      })));
    case "get_join_requests":
    case "get_my_join_requests":
      return Promise.resolve(ok([]));
    case "get_my_merge_summary":
      return Promise.resolve(ok({ can_merge: false, counts: {} }));
    case "regenerate_invite_code": {
      w.invite_code = uid().replace(/-/g, "").slice(0, 12);
      save();
      return Promise.resolve(ok(w.invite_code));
    }
    case "get_rsvp_invite":
      return Promise.resolve(ok({
        title: w.rsvp_title, host: w.rsvp_host, groom: w.ekad_groom, bride: w.ekad_bride, date: w.rsvp_date, time: w.rsvp_time,
        venue: w.rsvp_venue, map_url: w.rsvp_map_url, note: w.rsvp_note, deadline: w.rsvp_deadline, closed: false, theme: w.ekad_theme,
        parents: w.ekad_parents, greeting: w.ekad_greeting, schedule: w.ekad_schedule, contacts: w.ekad_contacts, cover_url: w.ekad_cover_url,
        style: w.ekad_style, wishes: all.guests.filter((g) => g.rsvp_message).map((g) => ({ name: g.name, message: g.rsvp_message })), guest: null,
      }));
    case "submit_rsvp":
      all.guests.push({
        ...(DEFAULTS.guests as Row), id: uid(), user_id: DEMO_USER_ID, wedding_id: DEMO_WEDDING_ID, created_at: new Date().toISOString(),
        name: args.p_name, pax: args.p_pax, rsvp_status: args.p_status, rsvp_message: args.p_message ?? null, group_name: "RSVP Online",
        rsvp_source: "link", rsvp_responded_at: new Date().toISOString(),
      } as Row);
      save();
      return Promise.resolve(ok("created"));
    default:
      // Joining or merging with another real wedding, cancelling requests: not possible on sample data.
      return Promise.resolve({ data: null, error: NOT_IN_DEMO });
  }
}

const channel = { on: () => channel, subscribe: () => channel, unsubscribe: () => Promise.resolve("ok") };

export function createDemoClient() {
  const listeners = new Set<(event: string, session: unknown) => void>();
  return {
    from: (table: string) => new Query(table),
    rpc,
    channel: () => channel,
    removeChannel: () => Promise.resolve("ok"),
    auth: {
      getUser: async () => ({ data: { user: demoUser() }, error: null }),
      getSession: async () => ({ data: { session: demoSession() }, error: null }),
      onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
        listeners.add(cb);
        setTimeout(() => cb("INITIAL_SESSION", demoSession()), 0);
        return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
      },
      updateUser: async ({ data }: { data?: Record<string, unknown> }) => {
        const me = load().profiles.find((p) => p.id === DEMO_USER_ID);
        if (me && data) Object.assign(me, data);
        save();
        return { data: { user: demoUser() }, error: null };
      },
      signOut: async () => {
        document.cookie = `${DEMO_COOKIE}=; path=/; max-age=0`;
        return { error: null };
      },
      resetPasswordForEmail: async () => ({ data: null, error: NOT_IN_DEMO }),
    },
    storage: {
      from: () => ({
        upload: async () => ({ data: null, error: NOT_IN_DEMO }),
        getPublicUrl: () => ({ data: { publicUrl: "" } }),
        remove: async () => ({ data: null, error: null }),
      }),
    },
  };
}

export { DEMO_PARTNER_ID };
