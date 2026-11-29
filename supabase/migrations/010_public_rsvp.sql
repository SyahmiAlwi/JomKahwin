-- ============================================================
-- Migration 010: Public RSVP links (guests reply without an account)
-- Run AFTER 009_partner_merge.sql. Safe to re-run.
--
-- Two kinds of link, both served at /rsvp/<rsvp_code>:
--   * Open link      /rsvp/<code>            anyone with the link adds
--                                            themselves (deduped by phone).
--   * Personal link  /rsvp/<code>?g=<token>  pre-filled for one guest row.
--
-- Guests never touch tables directly. Two SECURITY DEFINER RPCs are the
-- only anon entry points, and both refuse unless the couple switched
-- RSVP on (weddings.rsvp_enabled).
-- ============================================================

-- ── Columns ───────────────────────────────────────────────────
ALTER TABLE weddings
  ADD COLUMN IF NOT EXISTS rsvp_enabled  BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS rsvp_code     TEXT UNIQUE
                           DEFAULT substring(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  ADD COLUMN IF NOT EXISTS rsvp_title    TEXT,   -- e.g. "Walimatul Urus"
  ADD COLUMN IF NOT EXISTS rsvp_host     TEXT,   -- e.g. "Ali & Aisyah"
  ADD COLUMN IF NOT EXISTS rsvp_date     DATE,
  ADD COLUMN IF NOT EXISTS rsvp_time     TEXT,   -- free text: "11 pagi – 4 petang"
  ADD COLUMN IF NOT EXISTS rsvp_venue    TEXT,
  ADD COLUMN IF NOT EXISTS rsvp_map_url  TEXT,
  ADD COLUMN IF NOT EXISTS rsvp_note     TEXT,
  ADD COLUMN IF NOT EXISTS rsvp_deadline DATE;

UPDATE weddings
SET rsvp_code = substring(replace(gen_random_uuid()::text, '-', ''), 1, 10)
WHERE rsvp_code IS NULL;

ALTER TABLE guests
  ADD COLUMN IF NOT EXISTS rsvp_token        TEXT UNIQUE
                           DEFAULT replace(gen_random_uuid()::text, '-', ''),
  ADD COLUMN IF NOT EXISTS rsvp_message      TEXT,
  ADD COLUMN IF NOT EXISTS rsvp_responded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS rsvp_source       TEXT NOT NULL DEFAULT 'manual'
                           CHECK (rsvp_source IN ('manual', 'link'));

UPDATE guests
SET rsvp_token = replace(gen_random_uuid()::text, '-', '')
WHERE rsvp_token IS NULL;

-- ── Helpers ───────────────────────────────────────────────────
-- Digits only, local Malaysian form ("012..."), so +6012 / 6012 / 012 match.
CREATE OR REPLACE FUNCTION _rsvp_norm_phone(p TEXT)
RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN d = '' THEN NULL
    WHEN d LIKE '60%' THEN '0' || substring(d FROM 3)
    ELSE d
  END
  FROM (SELECT regexp_replace(coalesce(p, ''), '\D', '', 'g') AS d) s;
$$;

-- ── Read: invite details for the public page ─────────────────
CREATE OR REPLACE FUNCTION get_rsvp_invite(p_code TEXT, p_token TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER STABLE
SET search_path = public
AS $$
DECLARE
  w RECORD;
  g RECORD;
BEGIN
  SELECT * INTO w FROM weddings WHERE rsvp_code = p_code AND rsvp_enabled;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF p_token IS NOT NULL AND p_token <> '' THEN
    SELECT name, pax, rsvp_status, rsvp_message, phone
      INTO g
      FROM guests
     WHERE rsvp_token = p_token AND wedding_id = w.id;
  END IF;

  RETURN jsonb_build_object(
    'title',    w.rsvp_title,
    'host',     w.rsvp_host,
    'date',     w.rsvp_date,
    'time',     w.rsvp_time,
    'venue',    w.rsvp_venue,
    'map_url',  w.rsvp_map_url,
    'note',     w.rsvp_note,
    'deadline', w.rsvp_deadline,
    'closed',   (w.rsvp_deadline IS NOT NULL AND w.rsvp_deadline < (now() AT TIME ZONE 'Asia/Kuala_Lumpur')::date),
    'guest',    CASE WHEN g.name IS NULL THEN NULL ELSE jsonb_build_object(
                  'name',    g.name,
                  'pax',     g.pax,
                  'status',  g.rsvp_status,
                  'message', g.rsvp_message,
                  'has_phone', g.phone IS NOT NULL AND g.phone <> ''
                ) END
  );
END;
$$;

-- ── Write: a guest submits their reply ───────────────────────
CREATE OR REPLACE FUNCTION submit_rsvp(
  p_code    TEXT,
  p_token   TEXT,
  p_name    TEXT,
  p_phone   TEXT,
  p_pax     INTEGER,
  p_status  TEXT,
  p_message TEXT
)
RETURNS TEXT   -- 'updated' | 'created'
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  w        RECORD;
  v_guest  UUID;
  v_name   TEXT := btrim(coalesce(p_name, ''));
  v_phone  TEXT := nullif(btrim(coalesce(p_phone, '')), '');
  v_norm   TEXT := _rsvp_norm_phone(p_phone);
  v_msg    TEXT := nullif(btrim(coalesce(p_message, '')), '');
  v_pax    INTEGER;
  v_result TEXT;
BEGIN
  SELECT * INTO w FROM weddings WHERE rsvp_code = p_code AND rsvp_enabled;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pautan RSVP ini tidak aktif.';
  END IF;

  IF w.rsvp_deadline IS NOT NULL
     AND w.rsvp_deadline < (now() AT TIME ZONE 'Asia/Kuala_Lumpur')::date THEN
    RAISE EXCEPTION 'Tarikh akhir RSVP sudah lepas.';
  END IF;

  IF p_status NOT IN ('hadir', 'tidak') THEN
    RAISE EXCEPTION 'Status tidak sah.';
  END IF;

  IF length(v_msg) > 500 THEN
    v_msg := left(v_msg, 500);
  END IF;

  v_pax := greatest(1, least(coalesce(p_pax, 1), 20));

  -- 1. Personal link: update that exact guest.
  IF p_token IS NOT NULL AND p_token <> '' THEN
    SELECT id INTO v_guest FROM guests
     WHERE rsvp_token = p_token AND wedding_id = w.id;
  END IF;

  -- 2. Open link: match an existing guest by phone so nobody is listed twice.
  IF v_guest IS NULL AND v_norm IS NOT NULL THEN
    SELECT id INTO v_guest FROM guests
     WHERE wedding_id = w.id AND _rsvp_norm_phone(phone) = v_norm
     ORDER BY created_at
     LIMIT 1;
  END IF;

  IF v_guest IS NOT NULL THEN
    UPDATE guests SET
      pax               = v_pax,
      rsvp_status       = p_status,
      rsvp_message      = coalesce(v_msg, rsvp_message),
      phone             = coalesce(phone, v_phone),
      rsvp_responded_at = now()
    WHERE id = v_guest;
    v_result := 'updated';
  ELSE
    IF length(v_name) < 2 OR length(v_name) > 80 THEN
      RAISE EXCEPTION 'Sila masukkan nama penuh.';
    END IF;
    IF v_norm IS NULL OR length(v_norm) < 9 OR length(v_norm) > 13 THEN
      RAISE EXCEPTION 'Sila masukkan nombor telefon yang sah.';
    END IF;
    -- Cheap abuse guard for a link that can be forwarded anywhere.
    IF (SELECT count(*) FROM guests WHERE wedding_id = w.id AND rsvp_source = 'link') >= 1500 THEN
      RAISE EXCEPTION 'Senarai RSVP sudah penuh. Sila hubungi tuan rumah.';
    END IF;

    INSERT INTO guests (user_id, wedding_id, name, phone, group_name, group_color, pax,
                        rsvp_status, rsvp_message, rsvp_responded_at, rsvp_source)
    VALUES (w.owner_id, w.id, v_name, v_phone, 'RSVP Online', '', v_pax,
            p_status, v_msg, now(), 'link');
    v_result := 'created';
  END IF;

  INSERT INTO activity_log (wedding_id, user_id, action, entity_type, entity_name)
  VALUES (w.id, w.owner_id,
          CASE WHEN p_status = 'hadir' THEN 'guests.rsvpYes' ELSE 'guests.rsvpNo' END,
          'guest',
          coalesce((SELECT name FROM guests WHERE id = v_guest), v_name));

  RETURN v_result;
END;
$$;

-- ── Grants ────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION _rsvp_norm_phone(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION get_rsvp_invite(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION submit_rsvp(TEXT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION get_rsvp_invite(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION submit_rsvp(TEXT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT) TO anon, authenticated;
