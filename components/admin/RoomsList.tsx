'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { RoomListItem } from '@/lib/types'
import { logoPublicUrl } from '@/lib/storage/logo'
import StatusPill from '@/components/game/StatusPill'
import CoinIcon from '@/components/game/CoinIcon'
import { Button, LinkButton, Notice, Toast } from '@/components/game/ui'
import { fmt } from '@/components/game/units'
import { useLocale, useT } from '@/lib/i18n/client'
import { localeHeaders } from '@/lib/i18n/locale'
import { commonDict } from '@/lib/i18n/dict/common'
import { staffDict } from '@/lib/i18n/dict/staff'
import DeleteRoomDialog from './DeleteRoomDialog'

type Filter = 'all' | 'live' | 'draft' | 'ended' | 'archived'

const FILTERS: Filter[] = ['all', 'live', 'draft', 'ended', 'archived']

function hhmm(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
function ddmm(iso: string, dateLocale: string): string {
  return new Date(iso).toLocaleDateString(dateLocale, { day: '2-digit', month: '2-digit' })
}

function matches(room: RoomListItem, filter: Filter): boolean {
  switch (filter) {
    case 'all': return room.status !== 'archived'
    case 'live': return room.is_live
    case 'draft': return room.status === 'draft'
    case 'ended': return room.status === 'ended' || (room.status === 'active' && !room.is_live)
    case 'archived': return room.status === 'archived'
  }
}

function Status({ room }: { room: RoomListItem }) {
  const t = useT(staffDict)
  if (room.is_live && room.active_until) return <StatusPill kind="live">{t.status.live(hhmm(room.active_until))}</StatusPill>
  if (room.status === 'ended') return <StatusPill kind="ended">{t.status.ended(ddmm(room.updated_at ?? room.created_at, t.dateLocale))}</StatusPill>
  if (room.status === 'archived') return <StatusPill kind="archived">{t.status.archived}</StatusPill>
  if (room.status === 'active') return <StatusPill kind="expired">{t.status.expired}</StatusPill>
  return <StatusPill kind="draft">{t.status.draft}</StatusPill>
}

export default function RoomsList({ rooms }: { rooms: RoomListItem[] }) {
  const router = useRouter()
  const locale = useLocale()
  const s = useT(staffDict)
  const t = s.list
  const common = useT(commonDict)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<RoomListItem | null>(null)

  // Escape closes an open row menu, like a click outside it.
  useEffect(() => {
    if (!menuFor) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuFor(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuFor])

  // Case-insensitive, for English titles (Hebrew has no case).
  const q = query.trim().toLowerCase()
  const visible = rooms.filter(r => matches(r, filter) && (!q || `${r.title} ${r.client_name ?? ''} ${r.slug}`.toLowerCase().includes(q)))

  function say(text: string) {
    setToast(text)
    setTimeout(() => setToast(null), 2600)
  }

  async function call(id: string, path: string, init: RequestInit, onOk?: (data: Record<string, unknown>) => void) {
    setBusyId(id)
    setError(null)
    setMenuFor(null)
    try {
      const res = await fetch(path, { headers: { 'Content-Type': 'application/json', ...localeHeaders(locale) }, ...init })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error ?? t.error); return }
      onOk?.(data)
      router.refresh()
    } catch { setError(s.networkError) }
    finally { setBusyId(null) }
  }

  const duplicate = (id: string) =>
    call(id, `/api/admin/rooms/${id}/duplicate`, { method: 'POST', body: '{}' }, data => {
      say(t.duplicated)
      if (typeof data.roomId === 'string') router.push(`/admin/rooms/${data.roomId}`)
    })
  const activate = (id: string) =>
    call(id, `/api/admin/rooms/${id}/status`, { method: 'POST', body: JSON.stringify({ status: 'active' }) }, () => {
      router.push(`/admin/rooms/${id}/live`)
    })
  const archive = (id: string) =>
    call(id, `/api/admin/rooms/${id}/status`, { method: 'POST', body: JSON.stringify({ status: 'archived' }) }, () => {
      say(t.archived)
    })

  return (
    <div className="flex flex-col gap-[22px]" onClick={() => { if (menuFor) setMenuFor(null) }}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-[46px] font-bold leading-[1.05] text-ink">{t.title}</h1>
          <p className="m-0 mt-2 max-w-[62ch] text-[16px] leading-[1.5] text-ink-2">
            {t.intro}
          </p>
        </div>
        <LinkButton href="/admin/rooms/new" variant="primary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M12 5v14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          {t.newSession}
        </LinkButton>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full gap-[3px] overflow-x-auto rounded-[12px] border-[2.5px] border-ink bg-card p-[3px] shadow-piece-sm" role="radiogroup" aria-label={t.filterLabel}>
          {FILTERS.map(key => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={filter === key}
              onClick={() => setFilter(key)}
              className={`h-[38px] whitespace-nowrap rounded-[9px] px-[14px] text-[14px] font-semibold transition-colors ${
                filter === key ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink'
              }`}
            >
              {t.filters[key]}
            </button>
          ))}
        </div>
        <label className="relative flex w-[min(320px,100%)] items-center">
          <span className="sr-only">{t.searchLabel}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="pointer-events-none absolute start-[14px] text-ink-3">
            <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" /><path d="M16 16l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="h-11 w-full rounded-[12px] border-[2.5px] border-ink bg-card pe-[14px] ps-[42px] text-[15px] text-ink placeholder:text-ink-3 focus:shadow-[0_0_0_4px_var(--color-sun)] focus:outline-none"
          />
        </label>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      {visible.length === 0 ? (
        <p className="m-0 rounded-[16px] border-[2.5px] border-dashed border-muted-outline bg-card p-10 text-center text-[15px] text-ink-3">
          {rooms.filter(r => r.status !== 'archived').length === 0 && filter === 'all'
            ? t.emptyNone
            : filter === 'archived' && !q
            ? t.emptyArchive
            : t.emptySearch}
        </p>
      ) : (
        <div className="flex flex-col gap-[10px]" role="table" aria-label={t.tableLabel}>
          <div className="hidden grid-cols-[minmax(0,2.6fr)_120px_150px_70px_90px_170px_250px] items-center gap-4 px-5 text-[13px] font-semibold text-ink-3 min-[1100px]:grid" role="row">
            <span role="columnheader">{t.columns.session}</span>
            <span role="columnheader">{t.columns.mode}</span>
            <span role="columnheader">{t.columns.budget}</span>
            <span role="columnheader">{t.columns.items}</span>
            <span role="columnheader">{t.columns.participants}</span>
            <span role="columnheader">{t.columns.status}</span>
            <span role="columnheader"><span className="sr-only">{t.columns.actions}</span></span>
          </div>
          {visible.map(room => {
            const busy = busyId === room.id
            const logo = logoPublicUrl(room.logo_path)
            const archived = room.status === 'archived'
            return (
              <div
                key={room.id}
                role="row"
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-[20px] border-[2.5px] border-ink px-5 py-4 shadow-piece [grid-template-areas:'name_stat'_'meta_meta'_'act_act'] min-[1100px]:grid-cols-[minmax(0,2.6fr)_120px_150px_70px_90px_170px_250px] min-[1100px]:[grid-template-areas:none] ${
                  room.is_live ? 'bg-[#fffaf0]' : 'bg-card'
                }`}
              >
                <div className="flex min-w-0 items-center gap-[14px] [grid-area:name] min-[1100px]:[grid-area:auto]" role="cell">
                  <span aria-hidden="true" className="hidden h-10 w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border-[1.5px] border-dashed border-muted-outline text-[10px] text-ink-3 min-[1100px]:flex">
                    {logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logo} alt="" className="h-full w-full bg-card object-contain p-0.5" />
                    ) : t.logo}
                  </span>
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <Link href={`/admin/rooms/${room.id}`} className="block truncate text-[21px] font-semibold leading-[1.2] text-ink hover:text-tomato-text">{room.title}</Link>
                      {room.locale === 'en' && (
                        <span title={t.englishMarker} className="shrink-0 rounded-[6px] border-[1.5px] border-muted-outline px-1.5 text-[11px] font-semibold leading-[18px] text-ink-3">
                          <span aria-hidden="true" lang="en">EN</span>
                          <span className="sr-only">{t.englishMarker}</span>
                        </span>
                      )}
                    </div>
                    <span className="mt-0.5 block truncate text-[14px] text-ink-3">{room.client_name || t.noClient}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-[18px] gap-y-1.5 [grid-area:meta] min-[1100px]:contents" role="presentation">
                  <span className="text-[15px] text-ink-2" role="cell">{common.gameModes[room.game_mode]}</span>
                  <span className="inline-flex items-center gap-1.5 text-[19px] font-bold text-ink" role="cell">
                    <CoinIcon size={20} /><span className="num">{fmt(room.starting_coins)}</span><small className="text-[13px] font-medium text-ink-3">{common.unit}</small>
                  </span>
                  <span className="text-[15px] text-ink-2" role="cell"><span className="text-[13px] min-[1100px]:hidden">{t.itemsInline}</span><span className="num text-[20px] text-ink">{room.trait_count}</span></span>
                  <span className="text-[15px] text-ink-2" role="cell"><span className="text-[13px] min-[1100px]:hidden">{t.participantsInline}</span><span className="num text-[20px] text-ink">{room.participant_count}</span></span>
                </div>
                <div className="[grid-area:stat] min-[1100px]:[grid-area:auto]" role="cell"><Status room={room} /></div>
                <div className="relative flex items-center gap-2 [grid-area:act] min-[1100px]:justify-end min-[1100px]:[grid-area:auto]" role="cell" onClick={e => e.stopPropagation()}>
                  {archived ? (
                    <LinkButton size="sm" href={`/admin/rooms/${room.id}`}>{t.view}</LinkButton>
                  ) : room.is_live ? (
                    <>
                      <LinkButton size="sm" variant="primary" href={`/admin/rooms/${room.id}/live`}>{t.projectedScreen}</LinkButton>
                      <LinkButton size="sm" href={`/admin/rooms/${room.id}`}>{t.edit}</LinkButton>
                    </>
                  ) : room.status === 'ended' ? (
                    <>
                      <LinkButton size="sm" href={`/admin/rooms/${room.id}/live`}>{t.results}</LinkButton>
                      <LinkButton size="sm" href={`/admin/rooms/${room.id}`}>{t.edit}</LinkButton>
                    </>
                  ) : room.status === 'active' ? (
                    <>
                      <Button size="sm" variant="primary" onClick={() => activate(room.id)} disabled={busy}>{t.reactivate}</Button>
                      <LinkButton size="sm" href={`/admin/rooms/${room.id}`}>{t.edit}</LinkButton>
                    </>
                  ) : (
                    <LinkButton size="sm" variant="primary" href={`/admin/rooms/${room.id}`}>{t.completeAndActivate}</LinkButton>
                  )}
                  <>
                    <button
                      type="button"
                      aria-label={t.moreActions}
                      aria-haspopup="menu"
                      aria-expanded={menuFor === room.id}
                      onClick={() => setMenuFor(menuFor === room.id ? null : room.id)}
                      disabled={busy}
                      className={`press-sm flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border-[2.5px] border-ink bg-card text-ink shadow-piece-sm transition-colors ${menuFor === room.id ? 'bg-sun-tint' : 'hover:bg-sun-tint'}`}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
                    </button>
                    {menuFor === room.id && (
                      <div role="menu" className="gm-rise absolute end-0 top-11 z-10 min-w-[190px] rounded-[12px] border-[2.5px] border-ink bg-card p-1.5 shadow-piece">
                        <button type="button" role="menuitem" onClick={() => duplicate(room.id)} className="block w-full rounded-[8px] px-3 py-2.5 text-start text-[14px] text-ink hover:bg-sun-tint">{t.duplicate}</button>
                        {(room.status === 'draft' || room.status === 'ended') && (
                          <button type="button" role="menuitem" onClick={() => archive(room.id)} className="block w-full rounded-[8px] px-3 py-2.5 text-start text-[14px] text-ink hover:bg-sun-tint">{t.archive}</button>
                        )}
                        {room.status === 'active' && (
                          <span className="block px-3 py-2 text-[12px] text-ink-3">{room.is_live ? t.liveNote : t.archiveAfterEnd}</span>
                        )}
                        {/* Any session that is not live can be deleted (migration 015); the dialog confirms. */}
                        {!room.is_live && (
                          <button type="button" role="menuitem" onClick={() => { setMenuFor(null); setDeleting(room) }} className="block w-full rounded-[8px] px-3 py-2.5 text-start text-[14px] font-semibold text-error hover:bg-error-tint">{t.delete}</button>
                        )}
                      </div>
                    )}
                  </>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {deleting && (
        <DeleteRoomDialog
          room={{ id: deleting.id, title: deleting.title, participantCount: deleting.participant_count, roundCount: deleting.round_count }}
          onClose={() => setDeleting(null)}
          onDeleted={() => { setDeleting(null); say(t.deleted); router.refresh() }}
        />
      )}
      {toast && <Toast>{toast}</Toast>}
    </div>
  )
}
