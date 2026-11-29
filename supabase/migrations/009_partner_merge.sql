-- ============================================================
-- Migration 009: Partner join with data merge (mutual consent)
-- Run AFTER 008_collaboration_fixes.sql. Safe to re-run.
--
-- Flow:
--   1. Requester enters a code → preview_wedding_by_code() shows whose
--      wedding it is, get_my_merge_summary() shows what they have.
--   2. Requester ticks which of their data to bring and sends
--      join_wedding_by_code(code, plan). That is their consent.
--   3. A member of the target wedding reviews the plan (may untick
--      categories, never add) and calls respond_to_join_request(...).
--      Accepting is their consent; membership + merge happen atomically.
--   4. Nothing is deleted. Unticked data and duplicates stay in the
--      requester's old wedding.
-- ============================================================

-- ── Columns ─────────────────────────────────────────────────────
ALTER TABLE wedding_join_requests
  ADD COLUMN IF NOT EXISTS source_wedding_id UUID REFERENCES weddings(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS merge_plan        JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS source_counts     JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS applied_plan      JSONB,
  ADD COLUMN IF NOT EXISTS responded_at      TIMESTAMPTZ;

ALTER TABLE wedding_join_requests DROP CONSTRAINT IF EXISTS wedding_join_requests_status_check;
ALTER TABLE wedding_join_requests ADD CONSTRAINT wedding_join_requests_status_check
  CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled'));

-- ── Internal helpers (not callable from the client) ─────────────
CREATE OR REPLACE FUNCTION _merge_keys() RETURNS TEXT[] LANGUAGE sql IMMUTABLE AS $$
  SELECT ARRAY['events', 'guests', 'budget', 'checklist', 'vendors', 'notes'];
$$;

-- Normalise a plan to exactly the known keys with boolean values
CREATE OR REPLACE FUNCTION _clean_plan(p JSONB) RETURNS JSONB LANGUAGE sql IMMUTABLE AS $$
  SELECT jsonb_object_agg(k, COALESCE((p ->> k)::boolean, false))
  FROM unnest(_merge_keys()) AS k;
$$;

CREATE OR REPLACE FUNCTION _norm_phone(p TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN d = '' THEN NULL
    WHEN d LIKE '0%' THEN '6' || d
    ELSE d
  END
  FROM (SELECT regexp_replace(COALESCE(p, ''), '\D', '', 'g') AS d) x;
$$;

CREATE OR REPLACE FUNCTION _task_rank(s TEXT) RETURNS INT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE s WHEN 'settle' THEN 3 WHEN 'in_progress' THEN 2 WHEN 'kiv' THEN 1 ELSE 0 END;
$$;

CREATE OR REPLACE FUNCTION _wedding_data_counts(p_wedding_id UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'events',            (SELECT count(*) FROM events            WHERE wedding_id = p_wedding_id),
    'guests',            (SELECT count(*) FROM guests            WHERE wedding_id = p_wedding_id),
    'budget_categories', (SELECT count(*) FROM budget_categories WHERE wedding_id = p_wedding_id),
    'budget_expenses',   (SELECT count(*) FROM budget_expenses   WHERE wedding_id = p_wedding_id),
    'budget_funds',      (SELECT count(*) FROM budget_funds      WHERE wedding_id = p_wedding_id),
    'budget',            (SELECT count(*) FROM budget_categories WHERE wedding_id = p_wedding_id)
                       + (SELECT count(*) FROM budget_expenses   WHERE wedding_id = p_wedding_id)
                       + (SELECT count(*) FROM budget_funds      WHERE wedding_id = p_wedding_id),
    'checklist',         (SELECT count(*) FROM checklist_tasks   WHERE wedding_id = p_wedding_id),
    'vendors',           (SELECT count(*) FROM wedding_vendors   WHERE wedding_id = p_wedding_id),
    'notes',             (SELECT count(*) FROM notes             WHERE wedding_id = p_wedding_id)
  );
$$;

-- Move the chosen data from src into tgt. Duplicates are left behind in src.
CREATE OR REPLACE FUNCTION _merge_wedding_data(src UUID, tgt UUID, plan JSONB)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF src IS NULL OR tgt IS NULL OR src = tgt THEN RETURN; END IF;

  -- Majlis: skip same name on the same date
  IF (plan ->> 'events')::boolean THEN
    UPDATE events e SET wedding_id = tgt
    WHERE e.wedding_id = src
      AND NOT EXISTS (
        SELECT 1 FROM events t
        WHERE t.wedding_id = tgt
          AND lower(trim(t.name)) = lower(trim(e.name))
          AND t.date IS NOT DISTINCT FROM e.date
      );
  END IF;

  -- Tetamu: skip same name or same phone number
  IF (plan ->> 'guests')::boolean THEN
    UPDATE guests g SET wedding_id = tgt
    WHERE g.wedding_id = src
      AND NOT EXISTS (
        SELECT 1 FROM guests t
        WHERE t.wedding_id = tgt
          AND (
            lower(trim(t.name)) = lower(trim(g.name))
            OR (_norm_phone(g.phone) IS NOT NULL AND _norm_phone(t.phone) = _norm_phone(g.phone))
          )
      );
  END IF;

  -- Senarai semak: same title → keep partner's task, but take the more
  -- advanced status; other tasks move across
  IF (plan ->> 'checklist')::boolean THEN
    UPDATE checklist_tasks t
    SET status = s.status, completed = (s.status = 'settle')
    FROM checklist_tasks s
    WHERE t.wedding_id = tgt
      AND s.wedding_id = src
      AND lower(trim(t.title)) = lower(trim(s.title))
      AND _task_rank(s.status) > _task_rank(t.status);

    UPDATE checklist_tasks s SET wedding_id = tgt
    WHERE s.wedding_id = src
      AND NOT EXISTS (
        SELECT 1 FROM checklist_tasks t
        WHERE t.wedding_id = tgt AND lower(trim(t.title)) = lower(trim(s.title))
      );
  END IF;

  -- Bajet: categories with the same name are combined (expenses move to
  -- the partner's category; its allocation is kept unless it is 0)
  IF (plan ->> 'budget')::boolean THEN
    UPDATE budget_expenses x
    SET category_id = t.id
    FROM budget_categories s
    JOIN budget_categories t ON t.wedding_id = tgt AND lower(trim(t.name)) = lower(trim(s.name))
    WHERE s.wedding_id = src AND x.category_id = s.id;

    UPDATE budget_categories t
    SET allocated = s.allocated
    FROM budget_categories s
    WHERE t.wedding_id = tgt AND s.wedding_id = src
      AND lower(trim(t.name)) = lower(trim(s.name))
      AND COALESCE(t.allocated, 0) = 0 AND COALESCE(s.allocated, 0) > 0;

    UPDATE budget_categories s SET wedding_id = tgt
    WHERE s.wedding_id = src
      AND NOT EXISTS (
        SELECT 1 FROM budget_categories t
        WHERE t.wedding_id = tgt AND lower(trim(t.name)) = lower(trim(s.name))
      );

    -- Every expense now points at a category in tgt
    UPDATE budget_expenses x SET wedding_id = tgt
    FROM budget_categories c
    WHERE x.category_id = c.id AND c.wedding_id = tgt AND x.wedding_id IS DISTINCT FROM tgt;

    UPDATE budget_funds SET wedding_id = tgt WHERE wedding_id = src;
  END IF;

  -- Vendor: skip same name; re-link budget category by name in tgt
  IF (plan ->> 'vendors')::boolean THEN
    UPDATE wedding_vendors v SET wedding_id = tgt
    WHERE v.wedding_id = src
      AND NOT EXISTS (
        SELECT 1 FROM wedding_vendors t
        WHERE t.wedding_id = tgt AND lower(trim(t.name)) = lower(trim(v.name))
      );

    UPDATE wedding_vendors v
    SET budget_category_id = (
      SELECT t.id FROM budget_categories t
      WHERE t.wedding_id = tgt AND lower(trim(t.name)) = lower(trim(s.name))
      LIMIT 1
    )
    FROM budget_categories s
    WHERE v.wedding_id = tgt AND v.budget_category_id = s.id AND s.wedding_id <> tgt;
  END IF;

  IF (plan ->> 'notes')::boolean THEN
    UPDATE notes SET wedding_id = tgt WHERE wedding_id = src;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION _wedding_data_counts(UUID)            FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION _merge_wedding_data(UUID, UUID, JSONB) FROM PUBLIC, anon, authenticated;

-- ── Client RPCs ─────────────────────────────────────────────────

-- What the caller could bring along, and whether they are allowed to.
-- can_merge is false if their current wedding already has other members
-- (moving shared data out would take it away from those people).
CREATE OR REPLACE FUNCTION get_my_merge_summary()
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_src UUID := current_wedding_id();
BEGIN
  IF v_src IS NULL THEN
    RETURN jsonb_build_object('can_merge', false, 'counts', '{}'::jsonb);
  END IF;
  RETURN jsonb_build_object(
    'can_merge', (SELECT count(*) = 1 FROM wedding_members WHERE wedding_id = v_src),
    'counts',    _wedding_data_counts(v_src)
  );
END;
$$;

-- Whose wedding does this code belong to? (code is the shared secret)
CREATE OR REPLACE FUNCTION preview_wedding_by_code(code TEXT)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id    UUID;
  v_owner UUID;
BEGIN
  SELECT w.id, w.owner_id INTO v_id, v_owner FROM weddings w WHERE w.invite_code = lower(trim(code));
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Kod jemputan tidak sah.';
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

DROP FUNCTION IF EXISTS join_wedding_by_code(text);
DROP FUNCTION IF EXISTS join_wedding_by_code(text, jsonb);

CREATE FUNCTION join_wedding_by_code(code TEXT, p_merge_plan JSONB DEFAULT '{}'::jsonb)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_wedding_id     UUID;
  v_src            UUID := current_wedding_id();
  v_can_merge      BOOLEAN;
  v_plan           JSONB;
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

CREATE OR REPLACE FUNCTION cancel_join_request(p_request_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE wedding_join_requests
  SET status = 'cancelled', responded_at = now()
  WHERE id = p_request_id AND requester_id = auth.uid() AND status = 'pending';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Permintaan tidak dijumpai atau sudah diproses.';
  END IF;
  RETURN TRUE;
END;
$$;

-- Requests the caller has SENT (for the "waiting for approval" card)
CREATE OR REPLACE FUNCTION get_my_join_requests()
RETURNS TABLE (
  id           UUID,
  status       TEXT,
  owner_name   TEXT,
  merge_plan   JSONB,
  applied_plan JSONB,
  created_at   TIMESTAMPTZ,
  responded_at TIMESTAMPTZ
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT r.id, r.status,
         COALESCE(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
         r.merge_plan, r.applied_plan, r.created_at, r.responded_at
  FROM wedding_join_requests r
  JOIN weddings w   ON w.id = r.wedding_id
  JOIN auth.users u ON u.id = w.owner_id
  WHERE r.requester_id = auth.uid()
  ORDER BY r.created_at DESC
  LIMIT 5;
$$;

-- Requests RECEIVED by the caller's current wedding
DROP FUNCTION IF EXISTS get_join_requests();
CREATE FUNCTION get_join_requests()
RETURNS TABLE (
  id             UUID,
  requester_id   UUID,
  requester_name TEXT,
  status         TEXT,
  created_at     TIMESTAMPTZ,
  merge_plan     JSONB,
  source_counts  JSONB
) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_wedding_id UUID := current_wedding_id();
BEGIN
  IF v_wedding_id IS NULL THEN RETURN; END IF;
  RETURN QUERY
  SELECT r.id, r.requester_id, r.requester_name, r.status, r.created_at, r.merge_plan, r.source_counts
  FROM wedding_join_requests r
  WHERE r.wedding_id = v_wedding_id
  ORDER BY r.created_at DESC;
END;
$$;

DROP FUNCTION IF EXISTS respond_to_join_request(uuid, text);
DROP FUNCTION IF EXISTS respond_to_join_request(uuid, text, jsonb);

-- p_merge_plan lets the approver untick categories; it can never add
-- anything the requester did not agree to bring.
CREATE FUNCTION respond_to_join_request(p_request_id UUID, p_action TEXT, p_merge_plan JSONB DEFAULT NULL)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r       wedding_join_requests%ROWTYPE;
  v_plan  JSONB;
  v_any   BOOLEAN;
BEGIN
  SELECT * INTO r FROM wedding_join_requests
  WHERE id = p_request_id AND status = 'pending'
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Permintaan tidak dijumpai atau sudah diproses.';
  END IF;

  IF NOT is_wedding_member(r.wedding_id) THEN
    RAISE EXCEPTION 'Akses ditolak.';
  END IF;

  IF p_action = 'reject' THEN
    UPDATE wedding_join_requests SET status = 'rejected', responded_at = now() WHERE id = r.id;
    RETURN TRUE;
  ELSIF p_action <> 'accept' THEN
    RAISE EXCEPTION 'Tindakan tidak sah. Guna ''accept'' atau ''reject''.';
  END IF;

  -- Final plan = requester's consent AND approver's consent, key by key
  SELECT jsonb_object_agg(
           k,
           COALESCE((r.merge_plan ->> k)::boolean, false)
           AND COALESCE((COALESCE(p_merge_plan, r.merge_plan) ->> k)::boolean, false)
         )
  INTO v_plan
  FROM unnest(_merge_keys()) AS k;

  SELECT bool_or(value::boolean) INTO v_any FROM jsonb_each_text(v_plan);

  IF v_any THEN
    IF r.source_wedding_id IS NULL THEN
      v_plan := _clean_plan('{}'::jsonb);
    ELSIF (SELECT count(*) FROM wedding_members WHERE wedding_id = r.source_wedding_id) <> 1
       OR NOT EXISTS (SELECT 1 FROM wedding_members WHERE wedding_id = r.source_wedding_id AND user_id = r.requester_id) THEN
      RAISE EXCEPTION 'Data peminta telah berubah. Minta dia hantar permintaan semula.';
    ELSE
      PERFORM _merge_wedding_data(r.source_wedding_id, r.wedding_id, v_plan);
    END IF;
  END IF;

  INSERT INTO wedding_members (wedding_id, user_id)
  VALUES (r.wedding_id, r.requester_id)
  ON CONFLICT DO NOTHING;

  UPDATE wedding_join_requests
  SET status = 'accepted', responded_at = now(), applied_plan = v_plan
  WHERE id = r.id;

  INSERT INTO activity_log (wedding_id, user_id, action, entity_type, entity_name)
  VALUES (r.wedding_id, auth.uid(), 'collab.partnerJoined', 'member', r.requester_name);

  RETURN TRUE;
END;
$$;
