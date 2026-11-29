-- ============================================================
-- Migration 012: E-Kad studio (edit on the card) + split couple names
-- Run AFTER 011_ekad.sql. Safe to re-run.
--
-- ekad_style holds what the on-card editor changes:
--   { font, text: {labelKey: string}, look: {blockKey: {size, color, align}},
--     order: [sectionKey], hidden: [sectionKey] }
-- ============================================================

ALTER TABLE weddings
  ADD COLUMN IF NOT EXISTS ekad_groom TEXT,                         -- full name, e.g. Muhammad Ali bin Ahmad
  ADD COLUMN IF NOT EXISTS ekad_bride TEXT,                         -- full name, e.g. Nur Aisyah binti Hassan
  ADD COLUMN IF NOT EXISTS ekad_style JSONB NOT NULL DEFAULT '{}';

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
    'groom',     w.ekad_groom,
    'bride',     w.ekad_bride,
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
    'style',     w.ekad_style,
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
