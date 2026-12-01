import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import RoomForm from '@/components/admin/RoomForm'
import { getRoomDetail } from '@/lib/rooms/service'
import StatusPill from '@/components/game/StatusPill'
import { getStaffLocale } from '@/lib/i18n/server'
import { staffDict } from '@/lib/i18n/dict/staff'

interface Props { params: Promise<{ id: string }> }

function hhmm(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export default async function EditRoomPage({ params }: Props) {
  await connection()
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const detail = await getRoomDetail(id)
  if (!detail) notFound()
  const { room } = detail
  const t = staffDict[await getStaffLocale()]

  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin" className="inline-flex items-center gap-1.5 self-start text-[15px] font-semibold text-ink-2 hover:text-ink">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="ltr:rotate-180"><path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {t.pages.backToSessions}
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-[14px]">
          <h1 className="m-0 text-[46px] font-bold leading-[1.05] text-ink">{room.title}</h1>
          {detail.is_live && room.active_until ? (
            <StatusPill kind="live">{t.status.live(hhmm(room.active_until))}</StatusPill>
          ) : room.status === 'ended' ? (
            <StatusPill kind="ended">{t.status.ended(new Date(room.updated_at ?? room.created_at).toLocaleDateString(t.dateLocale, { day: '2-digit', month: '2-digit' }))}</StatusPill>
          ) : room.status === 'archived' ? (
            <StatusPill kind="archived">{t.status.archived}</StatusPill>
          ) : room.status === 'active' ? (
            <StatusPill kind="expired">{t.status.expired}</StatusPill>
          ) : (
            <StatusPill kind="draft">{t.status.draft}</StatusPill>
          )}
        </div>
        <p className="m-0 text-[14px] text-ink-3">
          {room.client_name ? `${room.client_name} · ` : ''}
          {t.pages.created(new Date(room.created_at).toLocaleDateString(t.dateLocale))}
          {room.created_by_email ? t.pages.createdBy(room.created_by_email) : ''}
        </p>
      </div>
      <RoomForm
        key={room.updated_at ?? room.id}
        room={room}
        traits={detail.traits}
        locked={detail.locked}
        isLive={detail.is_live}
        participantCount={detail.participant_count}
        roundCount={detail.round_count}
      />
    </div>
  )
}
