-- Which auction migrations are applied? Read-only: paste it into the Supabase
-- SQL editor and run it. Add a line here with every new migration.
select m.migration, m.applied
from (values
  ('010 rooms',             to_regclass('auction.rooms') is not null),
  ('011 staff login limit', to_regclass('auction.staff_login_attempts') is not null),
  ('012 round stats',       exists (select 1 from pg_proc where pronamespace = 'auction'::regnamespace and proname = 'get_round_stats')),
  ('013 step per click',    exists (select 1 from information_schema.columns where table_schema = 'auction' and table_name = 'rooms' and column_name = 'bid_step')),
  ('014 room language',     exists (select 1 from information_schema.columns where table_schema = 'auction' and table_name = 'rooms' and column_name = 'locale')),
  ('015 delete sessions',   exists (select 1 from pg_proc where pronamespace = 'auction'::regnamespace and proname = 'delete_room' and prosrc like '%room_is_live%'))
) as m(migration, applied);
