/**
 * The room language (rooms.locale, migration 014), against a real Postgres.
 * Run like room-isolation.test.ts: DATABASE_URL=<local database> npm run test:integration
 * Never point DATABASE_URL at the shared NGG project. Without it the suite is skipped.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Client } from 'pg'

const url = process.env.DATABASE_URL
const describeDb = url ? describe : describe.skip
const suffix = Math.random().toString(36).slice(2, 8)

async function expectError(promise: Promise<unknown>, code: string) {
  let message = ''
  try { await promise } catch (err) { message = (err as Error).message }
  expect(message, `expected error "${code}"`).toContain(code)
}

describeDb('room language (database)', () => {
  const db = new Client({ connectionString: url })
  const created: string[] = []
  let roomId = ''

  beforeAll(async () => {
    await db.connect()
    await db.query('set search_path to auction')
    const traits = JSON.stringify([{ title: 'Statement 1', category: 'מנהיגות', sort_order: 1 }])
    const res = await db.query(
      `select create_room($1, 'English room', 'Client', 'allocation', 1000, null, 'test@nggconsult.com', $2::jsonb) as id`,
      [`it-lang-${suffix}`, traits],
    )
    roomId = res.rows[0].id
    created.push(roomId)
  })

  afterAll(async () => {
    for (const id of created) {
      await db.query('select reset_room($1)', [id]).catch(() => {})
      await db.query('delete from traits where room_id = $1', [id]).catch(() => {})
      await db.query('delete from rooms where id = $1', [id]).catch(() => {})
    }
    await db.end()
  })

  it('starts in Hebrew and switches to English', async () => {
    expect((await db.query('select locale from rooms where id = $1', [roomId])).rows[0].locale).toBe('he')
    await db.query(`select set_room_locale($1, 'en')`, [roomId])
    expect((await db.query('select locale from rooms where id = $1', [roomId])).rows[0].locale).toBe('en')
  })

  it('refuses an unknown language and an unknown room', async () => {
    await expectError(db.query(`select set_room_locale($1, 'fr')`, [roomId]), 'invalid_locale')
    await expectError(db.query(`select set_room_locale($1, 'en')`, ['00000000-0000-0000-0000-00000000dead']), 'room_not_found')
  })

  it('changes while the room holds play data, since it is presentation only', async () => {
    await db.query(`select * from set_room_status($1, 'active')`, [roomId])
    await db.query(`select * from register_participant($1, 'Dana', $2)`, [roomId, `tok-lang-${suffix}-00000000`])
    await db.query(`select set_room_locale($1, 'he')`, [roomId])
    await db.query(`select set_room_locale($1, 'en')`, [roomId])
    expect((await db.query('select locale from rooms where id = $1', [roomId])).rows[0].locale).toBe('en')
  })

  it('copies the language when a room is duplicated', async () => {
    const res = await db.query(
      `select duplicate_room($1, $2, 'English room (copy)', 'test@nggconsult.com', null) as id`,
      [roomId, `it-lang-copy-${suffix}`],
    )
    created.push(res.rows[0].id)
    expect((await db.query('select locale from rooms where id = $1', [res.rows[0].id])).rows[0].locale).toBe('en')
  })

  it('lets the browser roles read the language, not the staff-only columns', async () => {
    const grants = await db.query(
      `select column_name from information_schema.column_privileges
       where table_schema = 'auction' and table_name = 'rooms' and grantee = 'anon' and privilege_type = 'SELECT'`,
    )
    const columns = grants.rows.map(r => r.column_name)
    expect(columns).toContain('locale')
    expect(columns).not.toContain('created_by_email')
  })

  it('refuses a change in the archive', async () => {
    // A live room is ended first, then archived (set_room_status, migration 010).
    await db.query(`select * from set_room_status($1, 'ended')`, [roomId])
    await db.query(`select * from set_room_status($1, 'archived')`, [roomId])
    await expectError(db.query(`select set_room_locale($1, 'he')`, [roomId]), 'room_archived')
    expect((await db.query('select locale from rooms where id = $1', [roomId])).rows[0].locale).toBe('en')
  })
})
