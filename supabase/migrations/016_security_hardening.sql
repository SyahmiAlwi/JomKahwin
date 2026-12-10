-- Migration 016: security hardening
--
-- Safe to re-run.
--
-- PART A  Pin search_path on SECURITY DEFINER functions.
-- PART B  Invite codes: require sign-in, limit attempts, use longer codes.


-- ════════════════════════════════════════════════════════════════
-- PART A · Pin search_path on SECURITY DEFINER functions
-- ════════════════════════════════════════════════════════════════
--
-- A SECURITY DEFINER function runs with the privileges of its owner. Without
-- "SET search_path", the caller chooses which schema an unqualified name such
-- as "wedding_members" resolves to, so a caller who can create objects can
-- have the function read their table instead of ours, with owner rights. This
-- is the function_search_path_mutable warning in Supabase's own linter.
--
-- Bodies below are unchanged from migrations 002, 005 and 006 except for the
-- added "SET search_path = public" and, in get_my_join_request, the same
-- lower(trim(...)) normalisation that 009 already applies to the same column.

CREATE OR REPLACE FUNCTION is_wedding_member(p_wedding_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER STABLE
SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM wedding_members
    WHERE wedding_id = p_wedding_id AND user_id = auth.uid()
  );
END;
$$;

CREATE OR REPLACE FUNCTION get_wedding_members(p_wedding_id UUID)
RETURNS TABLE(
  user_id    UUID,
  joined_at  TIMESTAMPTZ,
  full_name  TEXT,
  avatar_url TEXT
) LANGUAGE plpgsql SECURITY DEFINER STABLE
SET search_path = public AS $$
BEGIN
  IF NOT is_wedding_member(p_wedding_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT
    wm.user_id,
    wm.joined_at,
    COALESCE((u.raw_user_meta_data->>'full_name')::TEXT, split_part(u.email, '@', 1)) AS full_name,
    (u.raw_user_meta_data->>'avatar_url')::TEXT AS avatar_url
  FROM wedding_members wm
  JOIN auth.users u ON u.id = wm.user_id
  WHERE wm.wedding_id = p_wedding_id
  ORDER BY wm.joined_at ASC;
END;
$$;

CREATE OR REPLACE FUNCTION get_or_create_wedding()
RETURNS TABLE(id UUID, invite_code TEXT, owner_id UUID)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  v_wedding_id  UUID;
  v_invite_code TEXT;
  v_owner_id    UUID;
BEGIN
  -- Most recently joined wedding wins (behaviour from 006).
  SELECT wm.wedding_id INTO v_wedding_id
  FROM wedding_members wm
  WHERE wm.user_id = auth.uid()
  ORDER BY wm.joined_at DESC
  LIMIT 1;

  IF v_wedding_id IS NULL THEN
    INSERT INTO weddings (owner_id)
    VALUES (auth.uid())
    RETURNING weddings.id, weddings.invite_code, weddings.owner_id
    INTO v_wedding_id, v_invite_code, v_owner_id;

    INSERT INTO wedding_members (wedding_id, user_id)
    VALUES (v_wedding_id, auth.uid());
  ELSE
    SELECT w.invite_code, w.owner_id
    INTO v_invite_code, v_owner_id
    FROM weddings w
    WHERE w.id = v_wedding_id;
  END IF;

  RETURN QUERY SELECT v_wedding_id, v_invite_code, v_owner_id;
END;
$$;

CREATE OR REPLACE FUNCTION get_my_join_request(p_invite_code TEXT)
RETURNS TABLE (
  id         UUID,
  status     TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql SECURITY DEFINER STABLE
SET search_path = public AS $$
DECLARE
  v_wedding_id UUID;
BEGIN
  SELECT w.id INTO v_wedding_id
  FROM weddings w
  WHERE w.invite_code = lower(trim(p_invite_code));

  -- Returns no rows for an unknown code and for a code with no request of
  -- mine, so this function does not reveal whether a code exists.
  IF v_wedding_id IS NULL THEN RETURN; END IF;

  RETURN QUERY
  SELECT r.id, r.status, r.created_at
  FROM   wedding_join_requests r
  WHERE  r.wedding_id    = v_wedding_id
    AND  r.requester_id  = auth.uid()
  LIMIT 1;
END;
$$;


-- ════════════════════════════════════════════════════════════════
-- PART B · Invite code: longer, authenticated, rate limited
-- ════════════════════════════════════════════════════════════════

-- ── B1. Bigger key space for new weddings ───────────────────────
-- 6 hex chars -> 16^6  = 16.7 million   (sweepable in hours)
-- 12 hex chars -> 16^12 = 281 trillion  (not sweepable)
ALTER TABLE weddings
  ALTER COLUMN invite_code
  SET DEFAULT substring(replace(gen_random_uuid()::text, '-', ''), 1, 12);

-- Keep rotation consistent with the new length. Same no-argument signature as
-- migration 008, which is what dashboard/settings calls, so this replaces it
-- rather than adding an overload.
CREATE OR REPLACE FUNCTION regenerate_invite_code()
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  v_wedding_id UUID := current_wedding_id();
  new_code     TEXT;
BEGIN
  UPDATE weddings
  SET    invite_code = substring(replace(gen_random_uuid()::text, '-', ''), 1, 12)
  WHERE  id = v_wedding_id AND owner_id = auth.uid()
  RETURNING invite_code INTO new_code;

  IF new_code IS NULL THEN
    RAISE EXCEPTION 'Hanya pemilik perkahwinan boleh menukar kod jemputan.';
  END IF;

  RETURN new_code;
END;
$$;

-- Existing weddings keep their 6-character code, because rotating it would
-- break any code a couple has already sent to their partner. Those codes stay
-- guessable, so rotate them deliberately once the team has decided. Run this
-- by hand when ready, then tell affected owners to re-share:
--
--   UPDATE weddings
--      SET invite_code = substring(replace(gen_random_uuid()::text, '-', ''), 1, 12)
--    WHERE length(invite_code) < 12;


-- ── B2. Per-user attempt limit ──────────────────────────────────
CREATE TABLE IF NOT EXISTS invite_code_attempts (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID        NOT NULL,
  succeeded  BOOLEAN     NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS invite_code_attempts_user_time_idx
  ON invite_code_attempts (user_id, created_at DESC);

-- Nobody reaches this table directly; only the definer functions below write
-- to it. RLS on with no policy means no direct access for any client role.
ALTER TABLE invite_code_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE invite_code_attempts FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE invite_code_attempts_id_seq FROM PUBLIC, anon, authenticated;

-- Raises once a caller has burned through the allowance, otherwise records
-- this attempt. 10 wrong codes per 15 minutes is far above anything a real
-- person typing a code from their partner will ever hit.
CREATE OR REPLACE FUNCTION _note_invite_attempt(p_ok BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  v_uid    UUID := auth.uid();
  v_failed INTEGER;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sila log masuk dahulu.';
  END IF;

  -- One attempt at a time per user, so parallel requests can't all pass the count.
  PERFORM pg_advisory_xact_lock(hashtext(v_uid::text));

  SELECT count(*) INTO v_failed
  FROM   invite_code_attempts
  WHERE  user_id = v_uid
    AND  NOT succeeded
    AND  created_at > now() - interval '15 minutes';

  IF v_failed >= 10 THEN
    RAISE EXCEPTION 'Terlalu banyak cubaan. Sila cuba lagi dalam 15 minit.';
  END IF;

  INSERT INTO invite_code_attempts (user_id, succeeded) VALUES (v_uid, p_ok);

  -- Opportunistic cleanup so the table does not grow without bound.
  DELETE FROM invite_code_attempts WHERE created_at < now() - interval '1 day';
END;
$$;

REVOKE ALL ON FUNCTION _note_invite_attempt(BOOLEAN) FROM PUBLIC, anon, authenticated;


-- ── B3. preview_wedding_by_code: auth + rate limit ──────────────
-- Dropped STABLE: the function now records each attempt, and a STABLE
-- function may not write.
CREATE OR REPLACE FUNCTION preview_wedding_by_code(code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  v_id    UUID;
  v_owner UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sila log masuk dahulu.';
  END IF;

  SELECT w.id, w.owner_id INTO v_id, v_owner
  FROM weddings w WHERE w.invite_code = lower(trim(code));

  -- Counted before the result is revealed, so a sweep burns its own allowance.
  PERFORM _note_invite_attempt(v_id IS NOT NULL);

  -- Return, don't RAISE: an exception would roll back the attempt just recorded.
  IF v_id IS NULL THEN
    RETURN jsonb_build_object('error', 'invalid_code');
  END IF;
  IF EXISTS (SELECT 1 FROM wedding_members WHERE wedding_id = v_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Anda sudah menjadi ahli perkahwinan ini.';
  END IF;

  RETURN jsonb_build_object(
    'owner_name', (
      SELECT COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1))
      FROM auth.users u WHERE u.id = v_owner
    ),
    'member_count', (SELECT count(*) FROM wedding_members WHERE wedding_id = v_id)
  );
END;
$$;


-- ── B4. join_wedding_by_code: auth + rate limit ─────────────────
-- Body unchanged from 009 apart from the auth guard and the attempt counter.
CREATE OR REPLACE FUNCTION join_wedding_by_code(code TEXT, p_merge_plan JSONB DEFAULT '{}'::jsonb)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  v_wedding_id     UUID;
  v_src            UUID := current_wedding_id();
  v_can_merge      BOOLEAN;
  v_plan           JSONB;
  v_requester_name TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sila log masuk dahulu.';
  END IF;

  SELECT id INTO v_wedding_id FROM weddings WHERE invite_code = lower(trim(code));

  PERFORM _note_invite_attempt(v_wedding_id IS NOT NULL);

  -- Return, don't RAISE: an exception would roll back the attempt just recorded.
  IF v_wedding_id IS NULL THEN
    RETURN 'invalid_code';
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

  v_can_merge := v_src IS NOT NULL
    AND (SELECT count(*) = 1 FROM wedding_members WHERE wedding_id = v_src);
  v_plan := CASE WHEN v_can_merge THEN _clean_plan(p_merge_plan) ELSE _clean_plan('{}'::jsonb) END;

  SELECT COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1))
  INTO v_requester_name FROM auth.users WHERE id = auth.uid();

  INSERT INTO wedding_join_requests
    (wedding_id, requester_id, requester_name, source_wedding_id, merge_plan, source_counts)
  VALUES
    (v_wedding_id, auth.uid(), v_requester_name,
     CASE WHEN v_can_merge THEN v_src END, v_plan,
     CASE WHEN v_can_merge THEN _wedding_data_counts(v_src) ELSE '{}'::jsonb END)
  ON CONFLICT (wedding_id, requester_id) DO UPDATE SET
    status            = 'pending',
    created_at        = now(),
    responded_at      = NULL,
    applied_plan      = NULL,
    requester_name    = EXCLUDED.requester_name,
    source_wedding_id = EXCLUDED.source_wedding_id,
    merge_plan        = EXCLUDED.merge_plan,
    source_counts     = EXCLUDED.source_counts;

  RETURN 'requested';
END;
$$;


-- ── B5. Grants: signed-in callers only ──────────────────────────
-- Both functions were reachable with the anon key alone, because PostgreSQL
-- grants EXECUTE to PUBLIC on a new function by default.
REVOKE ALL ON FUNCTION preview_wedding_by_code(TEXT)        FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION join_wedding_by_code(TEXT, JSONB)    FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION get_my_join_request(TEXT)            FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION regenerate_invite_code()             FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION get_wedding_members(UUID)            FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION get_or_create_wedding()              FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION is_wedding_member(UUID)              FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION preview_wedding_by_code(TEXT)     TO authenticated;
GRANT EXECUTE ON FUNCTION join_wedding_by_code(TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION get_my_join_request(TEXT)         TO authenticated;
GRANT EXECUTE ON FUNCTION regenerate_invite_code()          TO authenticated;
GRANT EXECUTE ON FUNCTION get_wedding_members(UUID)         TO authenticated;
GRANT EXECUTE ON FUNCTION get_or_create_wedding()           TO authenticated;
GRANT EXECUTE ON FUNCTION is_wedding_member(UUID)           TO authenticated;

-- get_rsvp_invite and submit_rsvp keep their anon grant on purpose: wedding
-- guests are not signed in, and those two are the only doors they use.
