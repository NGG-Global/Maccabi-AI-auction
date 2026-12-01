import Link from 'next/link'
import RoomForm from '@/components/admin/RoomForm'
import StatusPill from '@/components/game/StatusPill'
import { getStaffLocale } from '@/lib/i18n/server'
import { staffDict } from '@/lib/i18n/dict/staff'

export default async function NewRoomPage() {
  const t = staffDict[await getStaffLocale()]
  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin" className="inline-flex items-center gap-1.5 self-start text-[15px] font-semibold text-ink-2 hover:text-ink">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="ltr:rotate-180"><path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {t.pages.backToSessions}
      </Link>
      <div className="flex flex-wrap items-center gap-[14px]">
        <h1 className="m-0 text-[46px] font-bold leading-[1.05] text-ink">{t.pages.newSession}</h1>
        <StatusPill kind="draft">{t.status.draft}</StatusPill>
      </div>
      <RoomForm room={null} traits={[]} locked={false} isLive={false} participantCount={0} roundCount={0} />
    </div>
  )
}
