-- ============================================================
-- Migration 011: E-Kad (digital wedding card) on top of public RSVP
-- Run AFTER 010_public_rsvp.sql. Safe to re-run.
--
-- The card lives at the same URL as RSVP (/rsvp/<code>), so links that
-- were already shared simply turn into the full card.
-- ============================================================

-- ── Columns ───────────────────────────────────────────────────
ALTER TABLE weddings
  ADD COLUMN IF NOT EXISTS ekad_theme       TEXT NOT NULL DEFAULT 'zamrud',
  ADD COLUMN IF NOT EXISTS ekad_parents     TEXT,                          -- one line per family
  ADD COLUMN IF NOT EXISTS ekad_greeting    TEXT,                          -- invitation paragraph
  ADD COLUMN IF NOT EXISTS ekad_schedule    JSONB NOT NULL DEFAULT '[]',   -- [{time, label}]
  ADD COLUMN IF NOT EXISTS ekad_contacts    JSONB NOT NULL DEFAULT '[]',   -- [{name, role, phone}]
  ADD COLUMN IF NOT EXISTS ekad_cover_url   TEXT,
  ADD COLUMN IF NOT EXISTS ekad_show_wishes BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE weddings DROP CONSTRAINT IF EXISTS weddings_ekad_theme_check;
ALTER TABLE weddings ADD CONSTRAINT weddings_ekad_theme_check
  CHECK (ekad_theme IN ('zamrud', 'mawar', 'malam', 'putih'));

-- ── Public read: card + RSVP details ─────────────────────────
CREATE OR REPLACE FUNCTION get_rsvp_invite(p_code TEXT, p_token TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER STABLE
SET search_path = public
AS $$
DECLARE
  w RECORD;
  g RECORD;
  v_wishes JSONB := '[]'::jsonb;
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

  IF w.ekad_show_wishes THEN
    SELECT coalesce(jsonb_agg(jsonb_build_object('name', x.name, 'message', x.rsvp_message)), '[]'::jsonb)
      INTO v_wishes
      FROM (
        SELECT name, rsvp_message
          FROM guests
         WHERE wedding_id = w.id AND rsvp_message IS NOT NULL AND rsvp_message <> ''
         ORDER BY rsvp_responded_at DESC NULLS LAST, created_at DESC
         LIMIT 40
      ) x;
  END IF;

  RETURN jsonb_build_object(
    'title',     w.rsvp_title,
    'host',      w.rsvp_host,
    'date',      w.rsvp_date,
    'time',      w.rsvp_time,
    'venue',     w.rsvp_venue,
    'map_url',   w.rsvp_map_url,
    'note',      w.rsvp_note,
    'deadline',  w.rsvp_deadline,
    'closed',    (w.rsvp_deadline IS NOT NULL AND w.rsvp_deadline < (now() AT TIME ZONE 'Asia/Kuala_Lumpur')::date),
    'theme',     w.ekad_theme,
    'parents',   w.ekad_parents,
    'greeting',  w.ekad_greeting,
    'schedule',  w.ekad_schedule,
    'contacts',  w.ekad_contacts,
    'cover_url', w.ekad_cover_url,
    'wishes',    v_wishes,
    'guest',     CASE WHEN g.name IS NULL THEN NULL ELSE jsonb_build_object(
                   'name',      g.name,
                   'pax',       g.pax,
                   'status',    g.rsvp_status,
                   'message',   g.rsvp_message,
                   'has_phone', g.phone IS NOT NULL AND g.phone <> ''
                 ) END
  );
END;
$$;

REVOKE ALL ON FUNCTION get_rsvp_invite(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_rsvp_invite(TEXT, TEXT) TO anon, authenticated;

-- ── Storage: cover photos at ekad/<wedding_id>/<file> ────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('ekad', 'ekad', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "ekad: members upload" ON storage.objects;
CREATE POLICY "ekad: members upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'ekad'
    AND public.is_wedding_member(((storage.foldername(name))[1])::uuid)
  );

DROP POLICY IF EXISTS "ekad: members update" ON storage.objects;
CREATE POLICY "ekad: members update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'ekad'
    AND public.is_wedding_member(((storage.foldername(name))[1])::uuid)
  );

DROP POLICY IF EXISTS "ekad: members delete" ON storage.objects;
CREATE POLICY "ekad: members delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'ekad'
    AND public.is_wedding_member(((storage.foldername(name))[1])::uuid)
  );
