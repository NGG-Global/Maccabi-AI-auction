-- ============================================================
-- 015 Delete any session that is not live
-- ============================================================
-- Until now delete_room (migration 010) removed only drafts that were
-- never activated; every room that went live, even for a rehearsal, could
-- only be archived. Staff can now delete any room that is not live right
-- now: drafts, ended rooms and archived rooms. The deletion is permanent:
-- participants, bids, results, the ledger and the statements go with it.
--
-- A live room (status 'active' and active_until in the future) is refused
-- with room_is_live: end it first, so a running event can never lose its
-- data by a stray click. The staff screens also ask for the session name
-- before deleting a room that holds play data.
--
-- The play data is cleared by reset_room (010), which already does it in
-- the right order and waits for in-flight bids and closes.

-- Shared NGG Supabase project: this app lives in the `auction` schema (see 000).
set search_path to auction;

-- Error codes: room_not_found, room_is_live
CREATE OR REPLACE FUNCTION delete_room(p_room_id uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = auction
AS $$
DECLARE
  v_room rooms%ROWTYPE;
BEGIN
  SELECT * INTO v_room FROM rooms r WHERE r.id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'room_not_found';
  END IF;
  IF v_room.status = 'active' AND v_room.active_until IS NOT NULL AND v_room.active_until > now() THEN
    RAISE EXCEPTION 'room_is_live';
  END IF;

  PERFORM reset_room(p_room_id);
  DELETE FROM traits WHERE room_id = p_room_id;
  DELETE FROM rooms  WHERE id = p_room_id;
END;
$$;

-- Staff-only, like every room-management RPC (service_role through the
-- API routes; never the browser).
REVOKE EXECUTE ON FUNCTION delete_room(uuid) FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION delete_room(uuid) TO service_role;
