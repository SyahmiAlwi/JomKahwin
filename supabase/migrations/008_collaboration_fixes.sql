-- ============================================================
-- Migration 008: Collaboration (Pasangan & Kerjasama) fixes
-- Run this in Supabase SQL Editor, then run 009_partner_merge.sql.
-- Safe to re-run on its own, but do NOT re-run it after 009 (009 replaces
-- get_join_requests / join_wedding_by_code with newer versions).
--
-- Fixes:
--  1. Partner could not EDIT rows the other person created (RSVP,
--     checklist status, budget, vendors...). The FOR ALL policies had
--     WITH CHECK (user_id = auth.uid()), which also applies to UPDATE.
--  2. Approval bypass: "wedding_members: self insert" let any signed-in
--     user insert themselves into a wedding straight through the REST API.
--     The wedding_id is visible to the requester via their own
--     wedding_join_requests row, so the owner's approval could be skipped.
--  3. Any member (not just the owner) could DELETE the whole wedding
--     (cascading every guest, budget, task...) because "weddings" used a
--     FOR ALL policy whose USING clause included members.
--  4. get_join_requests() picked an arbitrary wedding (LIMIT 1, no ORDER),
--     while get_or_create_wedding() picks the most recently joined one, so
--     after joining a partner the request list could belong to the wrong
--     wedding.
--  5. regenerate_invite_code() updated every wedding the caller owns, not
--     the one on screen. A partner who joined someone else's wedding saw
--     "success" while the displayed code stayed the same.
--  6. Realtime for wedding_join_requests (live pending requests).
-- ============================================================

-- ── Helper: the wedding the app is currently showing ───────────
CREATE OR REPLACE FUNCTION current_wedding_id()
RETURNS UUID LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public AS $$
  SELECT wm.wedding_id
  FROM wedding_members wm
  WHERE wm.user_id = auth.uid()
  ORDER BY wm.joined_at DESC
  LIMIT 1;
$$;

-- ── 1. Shared tables: any member can read/insert/update/delete ──
DO $$
DECLARE
  t   TEXT;
  pol RECORD;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'events', 'guests', 'checklist_tasks',
    'budget_categories', 'budget_expenses', 'budget_funds',
    'wedding_vendors'
  ] LOOP
    IF to_regclass('public.' || t) IS NULL THEN CONTINUE; END IF;

    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', pol.policyname, t);
    END LOOP;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    EXECUTE format($p$CREATE POLICY "%s: member select" ON public.%I FOR SELECT
      USING (user_id = auth.uid() OR (wedding_id IS NOT NULL AND is_wedding_member(wedding_id)))$p$, t, t);

    -- New rows are always stamped with the creator, inside a wedding they belong to
    EXECUTE format($p$CREATE POLICY "%s: member insert" ON public.%I FOR INSERT
      WITH CHECK (user_id = auth.uid() AND (wedding_id IS NULL OR is_wedding_member(wedding_id)))$p$, t, t);

    -- Either partner can edit; rows cannot be moved into a wedding you are not in
    EXECUTE format($p$CREATE POLICY "%s: member update" ON public.%I FOR UPDATE
      USING      (user_id = auth.uid() OR (wedding_id IS NOT NULL AND is_wedding_member(wedding_id)))
      WITH CHECK ((wedding_id IS NULL AND user_id = auth.uid()) OR (wedding_id IS NOT NULL AND is_wedding_member(wedding_id)))$p$, t, t);

    EXECUTE format($p$CREATE POLICY "%s: member delete" ON public.%I FOR DELETE
      USING (user_id = auth.uid() OR (wedding_id IS NOT NULL AND is_wedding_member(wedding_id)))$p$, t, t);
  END LOOP;
END $$;

-- ── 2. wedding_members: read only; writes go through RPCs ───────
DROP POLICY IF EXISTS "wedding_members: self insert" ON wedding_members;

-- ── 3. weddings: members read, only the owner changes/deletes ───
DROP POLICY IF EXISTS "weddings: member access" ON weddings;
DROP POLICY IF EXISTS "weddings: member select" ON weddings;
DROP POLICY IF EXISTS "weddings: owner update" ON weddings;
DROP POLICY IF EXISTS "weddings: owner delete" ON weddings;
CREATE POLICY "weddings: member select" ON weddings FOR SELECT
  USING (is_wedding_member(id) OR owner_id = auth.uid());
CREATE POLICY "weddings: owner update" ON weddings FOR UPDATE
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "weddings: owner delete" ON weddings FOR DELETE
  USING (owner_id = auth.uid());

-- Activity log: append-only for members
DROP POLICY IF EXISTS "activity_log: member access" ON activity_log;
DROP POLICY IF EXISTS "activity_log: member select" ON activity_log;
DROP POLICY IF EXISTS "activity_log: member insert" ON activity_log;
CREATE POLICY "activity_log: member select" ON activity_log FOR SELECT
  USING (is_wedding_member(wedding_id));
CREATE POLICY "activity_log: member insert" ON activity_log FOR INSERT
  WITH CHECK (is_wedding_member(wedding_id) AND user_id = auth.uid());

-- Join requests: read only from the client; RPCs do all writes
DROP POLICY IF EXISTS "join_requests: access" ON wedding_join_requests;
DROP POLICY IF EXISTS "join_requests: select" ON wedding_join_requests;
CREATE POLICY "join_requests: select" ON wedding_join_requests FOR SELECT
  USING (requester_id = auth.uid() OR is_wedding_member(wedding_id));

-- ── 4. get_join_requests: same wedding as get_or_create_wedding ─
CREATE OR REPLACE FUNCTION get_join_requests()
RETURNS TABLE (
  id             UUID,
  requester_id   UUID,
  requester_name TEXT,
  status         TEXT,
  created_at     TIMESTAMPTZ
)
LANGUAGE plpgsql SECURITY DEFINER STABLE
SET search_path = public AS $$
DECLARE
  v_wedding_id UUID := current_wedding_id();
BEGIN
  IF v_wedding_id IS NULL THEN RETURN; END IF;

  RETURN QUERY
  SELECT r.id, r.requester_id, r.requester_name, r.status, r.created_at
  FROM   wedding_join_requests r
  WHERE  r.wedding_id = v_wedding_id
  ORDER  BY r.created_at DESC;
END;
$$;

-- ── 5. regenerate_invite_code: only the wedding on screen ───────
CREATE OR REPLACE FUNCTION regenerate_invite_code()
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  v_wedding_id UUID := current_wedding_id();
  new_code     TEXT;
BEGIN
  UPDATE weddings
  SET invite_code = substring(gen_random_uuid()::text, 1, 6)
  WHERE id = v_wedding_id AND owner_id = auth.uid()
  RETURNING invite_code INTO new_code;

  IF new_code IS NULL THEN
    RAISE EXCEPTION 'Hanya pemilik perkahwinan boleh menukar kod jemputan.';
  END IF;

  RETURN new_code;
END;
$$;

-- Accept codes with stray spaces / capitals
CREATE OR REPLACE FUNCTION join_wedding_by_code(code TEXT)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  v_wedding_id     UUID;
  v_requester_name TEXT;
BEGIN
  SELECT id INTO v_wedding_id FROM weddings WHERE invite_code = lower(trim(code));

  IF v_wedding_id IS NULL THEN
    RAISE EXCEPTION 'Kod jemputan tidak sah.';
  END IF;

  IF EXISTS (SELECT 1 FROM wedding_members WHERE wedding_id = v_wedding_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Anda sudah menjadi ahli perkahwinan ini.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM wedding_join_requests
    WHERE wedding_id = v_wedding_id AND requester_id = auth.uid() AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'Anda sudah menghantar permintaan. Sila tunggu kelulusan.';
  END IF;

  SELECT COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1))
  INTO   v_requester_name
  FROM   auth.users
  WHERE  id = auth.uid();

  INSERT INTO wedding_join_requests (wedding_id, requester_id, requester_name)
  VALUES (v_wedding_id, auth.uid(), v_requester_name)
  ON CONFLICT (wedding_id, requester_id)
    DO UPDATE SET status = 'pending', created_at = now(), requester_name = EXCLUDED.requester_name;

  RETURN 'requested';
END;
$$;

-- ── 6. Realtime for join requests ───────────────────────────────
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE wedding_join_requests;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
