-- Migration 017: RSVP replies, wishes wall default, e-kad upload limits. Safe to re-run.

-- 1. Open-link RSVP can no longer change an existing reply.
--    Personal links (?g=token) can still update their own.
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

    -- A phone number is not proof of identity: on the open link it may fill in
    -- a pending reply, but never change one that was already given.
    IF v_guest IS NOT NULL
       AND (SELECT rsvp_status FROM guests WHERE id = v_guest) <> 'pending' THEN
      RAISE EXCEPTION 'Nombor ini sudah menghantar RSVP. Untuk tukar jawapan, sila hubungi tuan rumah.';
    END IF;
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

-- 2. Guest wishes are shown publicly only if the couple turns it on.
--    Existing weddings keep their current setting.
ALTER TABLE weddings ALTER COLUMN ekad_show_wishes SET DEFAULT false;

-- 3. The e-kad bucket accepts photos only (no SVG or HTML), up to 5MB.
UPDATE storage.buckets
   SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif', 'image/avif'],
       file_size_limit    = 5242880
 WHERE id = 'ekad';
