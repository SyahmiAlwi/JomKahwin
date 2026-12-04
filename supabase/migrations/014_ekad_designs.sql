-- 014: Allow the 8 redesigned E-Kad designs in weddings.ekad_theme.
-- 011 limited it to the old studio themes, so saving 'blush', 'sage', … failed with a 400.
-- Safe to re-run.
ALTER TABLE weddings DROP CONSTRAINT IF EXISTS weddings_ekad_theme_check;
ALTER TABLE weddings ADD CONSTRAINT weddings_ekad_theme_check
  CHECK (ekad_theme IN (
    'zamrud', 'mawar', 'malam', 'putih',                                            -- old studio themes
    'blush', 'sage', 'songket', 'ivory', 'mihrab', 'bunga', 'terakota', 'sampul'    -- redesign
  ));
