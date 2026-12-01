-- ============================================================
-- 014 Room language (rooms.locale)
-- ============================================================
-- A room runs in Hebrew (right to left) or English (left to right). The
-- phones, the join page and the room's projected screen follow it.
--
-- It is presentation only, so unlike the game-shaping settings it is not
-- locked by play data: it can change at any time except in the archive.
-- It is set through its own function, so create_room / update_room keep
-- their signatures: the API calls set_room_locale after either.
--
-- Changes: the column, its constraint, the browser grant, the
-- room_overview view (r.* was expanded at creation time), set_room_locale,
-- and duplicate_room (copies the language).

-- Shared NGG Supabase project: this app lives in the `auction` schema (see 000).
set search_path to auction;

ALTER TABLE rooms ADD COLUMN IF NOT EXISTS locale text NOT NULL DEFAULT 'he';

ALTER TABLE rooms DROP CONSTRAINT IF EXISTS rooms_locale_check;
ALTER TABLE rooms ADD CONSTRAINT rooms_locale_check CHECK (locale IN ('he', 'en'));

-- The phones read the language with the other public room columns.
REVOKE SELECT ON rooms FROM anon, authenticated;
GRANT SELECT (id, slug, title, client_name, logo_path, game_mode, status, starting_coins,
              default_round_seconds, bid_step, locale, current_round_id, created_at)
  ON rooms TO anon, authenticated;

-- r.* in a view is expanded when the view is created: recreate it so the
-- admin list sees the new column.
DROP VIEW IF EXISTS room_overview;
CREATE VIEW room_overview AS
SELECT r.*,
       (SELECT count(*) FROM participants   p WHERE p.room_id = r.id)::integer AS participant_count,
       (SELECT count(*) FROM auction_rounds x WHERE x.room_id = r.id)::integer AS round_count,
       (SELECT count(*) FROM traits         t WHERE t.room_id = r.id)::integer AS trait_count
FROM rooms r;
REVOKE ALL ON room_overview FROM anon, authenticated;
GRANT SELECT ON room_overview TO service_role;

-- Error codes: room_not_found, room_archived, invalid_locale
CREATE OR REPLACE FUNCTION set_room_locale(p_room_id uuid, p_locale text)
RETURNS void
LANGUAGE plpgsql
SET search_path = auction
AS $$
DECLARE
  v_status text;
BEGIN
  IF p_locale IS NULL OR p_locale NOT IN ('he', 'en') THEN
    RAISE EXCEPTION 'invalid_locale';
  END IF;
  SELECT r.status INTO v_status FROM rooms r WHERE r.id = p_room_id FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'room_not_found';
  END IF;
  IF v_status = 'archived' THEN
    RAISE EXCEPTION 'room_archived';
  END IF;
  UPDATE rooms SET locale = p_locale WHERE id = p_room_id AND locale IS DISTINCT FROM p_locale;
END;
$$;

-- duplicate_room keeps its signature; only the copied columns change.
CREATE OR REPLACE FUNCTION duplicate_room(
  p_source_room_id   uuid,
  p_slug             text,
  p_title            text,
  p_created_by_email text,
  p_logo_path        text
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = auction
AS $$
DECLARE
  v_source  rooms%ROWTYPE;
  v_room_id uuid;
BEGIN
  SELECT * INTO v_source FROM rooms r WHERE r.id = p_source_room_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'room_not_found';
  END IF;
  IF p_slug IS NULL OR p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR length(p_slug) NOT BETWEEN 3 AND 60 THEN
    RAISE EXCEPTION 'invalid_slug';
  END IF;
  IF EXISTS (SELECT 1 FROM rooms r WHERE r.slug = p_slug) THEN
    RAISE EXCEPTION 'slug_taken';
  END IF;
  IF p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 2 AND 120 THEN
    RAISE EXCEPTION 'invalid_title';
  END IF;

  INSERT INTO rooms (slug, title, client_name, logo_path, game_mode, starting_coins,
                     default_round_seconds, bid_step, locale, created_by_email, status)
  VALUES (p_slug, btrim(p_title), v_source.client_name, p_logo_path, v_source.game_mode,
          v_source.starting_coins, v_source.default_round_seconds, v_source.bid_step,
          v_source.locale, p_created_by_email, 'draft')
  RETURNING id INTO v_room_id;

  INSERT INTO traits (room_id, title, description, category, sort_order)
  SELECT v_room_id, t.title, t.description, t.category, t.sort_order
  FROM   traits t
  WHERE  t.room_id = p_source_room_id
  ORDER  BY t.sort_order, t.created_at;

  RETURN v_room_id;
END;
$$;

-- Staff-only, like every room-management RPC (service_role through the
-- API routes; never the browser).
REVOKE EXECUTE ON FUNCTION set_room_locale(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION set_room_locale(uuid, text) TO service_role;
REVOKE EXECUTE ON FUNCTION duplicate_room(uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION duplicate_room(uuid, text, text, text, text) TO service_role;
