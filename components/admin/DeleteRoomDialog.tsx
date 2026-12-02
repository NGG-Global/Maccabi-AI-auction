'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ErrorText, FIELD, btnClass } from '@/components/game/ui'
import { useDir, useLocale, useT } from '@/lib/i18n/client'
import { localeHeaders } from '@/lib/i18n/locale'
import { staffDict } from '@/lib/i18n/dict/staff'

export interface DeletableRoom {
  id: string
  title: string
  participantCount: number
  roundCount: number
}

interface Props {
  room: DeletableRoom
  onClose: () => void
  /** Called after the server deleted the session. */
  onDeleted: () => void
}

/**
 * Confirms a permanent deletion (delete_room, migration 015). A session
 * that holds play data (participants or rounds) needs its name typed
 * first; an unused one needs only the button. Whatever the screen shows,
 * the server refuses a session that is live right now.
 */
export default function DeleteRoomDialog({ room, onClose, onDeleted }: Props) {
  const locale = useLocale()
  const dir = useDir()
  const s = useT(staffDict)
  const t = s.deleteDialog
  const titleId = useId()
  const inputId = useId()
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const hasPlayData = room.participantCount > 0 || room.roundCount > 0
  const confirmed = !hasPlayData || typed.trim() === room.title.trim()

  // Focus the name field (or Cancel, the safe choice) when the dialog opens.
  useEffect(() => {
    ;(inputRef.current ?? cancelRef.current)?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  async function remove() {
    if (!confirmed || busy) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/rooms/${room.id}`, { method: 'DELETE', headers: localeHeaders(locale) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error ?? s.list.error)
        setBusy(false)
        return
      }
      onDeleted()
    } catch {
      setError(s.networkError)
      setBusy(false)
    }
  }

  return (
    <div
      className="gm-fade fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-4"
      dir={dir}
      onClick={() => { if (!busy) onClose() }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="gm-rise w-full max-w-[460px] rounded-[24px] border-[3px] border-ink bg-card p-6 text-start shadow-piece-md"
        onClick={e => e.stopPropagation()}
      >
        <h2 id={titleId} className="m-0 text-[24px] font-bold leading-tight text-ink [overflow-wrap:anywhere]">{t.title(room.title)}</h2>
        <p className="mb-0 mt-3 text-[15px] leading-relaxed text-ink-2">
          {t.body}
          {hasPlayData && <> {t.playData(room.participantCount, room.roundCount)}</>}
          {' '}<strong className="text-error">{t.noUndo}</strong>
        </p>

        {hasPlayData && (
          <div className="mt-4 flex flex-col gap-2">
            <label htmlFor={inputId} className="text-[14px] font-semibold text-ink-2">
              {t.typeName} <span dir="auto" className="text-ink">{room.title}</span>
            </label>
            <input
              id={inputId}
              ref={inputRef}
              value={typed}
              onChange={e => setTyped(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') remove() }}
              disabled={busy}
              autoComplete="off"
              spellCheck={false}
              dir="auto"
              className={`${FIELD} w-full`}
            />
          </div>
        )}

        {error && <ErrorText className="mt-3">{error}</ErrorText>}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onClose} disabled={busy} className={btnClass('secondary', 'md')}>
            {t.cancel}
          </button>
          <button type="button" onClick={remove} disabled={!confirmed || busy} className={btnClass('danger', 'md')}>
            {busy ? t.deleting : t.confirm}
          </button>
        </div>
      </div>
    </div>
  )
}
