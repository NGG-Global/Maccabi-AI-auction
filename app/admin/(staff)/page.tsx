import { connection } from 'next/server'
import RoomsList from '@/components/admin/RoomsList'
import { listRooms } from '@/lib/rooms/service'
import { Notice } from '@/components/game/ui'
import { getStaffLocale } from '@/lib/i18n/server'
import { staffDict } from '@/lib/i18n/dict/staff'

export default async function AdminRoomsPage() {
  await connection()
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const locale = await getStaffLocale()
    return <Notice tone="error">{staffDict[locale].pages.supabaseMissing}</Notice>
  }
  const rooms = await listRooms()
  return <RoomsList rooms={rooms} />
}
