'use client'

import { useState } from 'react'
import { Button } from '@/components/game/ui'
import { useLocale, useT } from '@/lib/i18n/client'
import { liveDict } from '@/lib/i18n/dict/live'
import { commonDict } from '@/lib/i18n/dict/common'
import { localeHeaders } from '@/lib/i18n/locale'

interface Props {
  roomId: string
  disabled: boolean
  onReset: () => void | Promise<void>
  onError: (text: string) => void
}

/** Two-step "reset room" control: deletes this room's participants, bids and rounds. Other rooms are untouched. */
export default function ResetControl({ roomId, disabled, onReset, onError }: Props) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const locale = useLocale()
  const t = liveDict[locale]
  const tc = useT(commonDict)

  async function handleReset() {
    setConfirming(false)
    setBusy(true)
    try {
      const res = await fetch('/api/admin/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...localeHeaders(locale) },
        body: JSON.stringify({ roomId }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        onError(data.error ?? t.reset.failed)
        return
      }
      await onReset()
    } catch { onError(t.networkError) }
    finally { setBusy(false) }
  }

  if (!confirming) {
    return (
      <Button variant="danger" size="sm" onClick={() => setConfirming(true)} disabled={disabled || busy} className="w-full">
        {busy ? t.reset.resetting : t.reset.button}
      </Button>
    )
  }

  return (
    <div className="gm-rise flex flex-col gap-2 rounded-[12px] border-2 border-error bg-error-tint p-3">
      <p className="m-0 text-[14px] font-bold text-error">{t.reset.title}</p>
      <p className="m-0 text-[13px] leading-relaxed text-ink-2">
        {t.reset.warning}
      </p>
      <div className="mt-1 flex gap-2">
        <Button size="sm" onClick={() => setConfirming(false)} className="flex-1">{tc.cancel}</Button>
        <Button variant="primary" size="sm" onClick={handleReset} disabled={disabled || busy} className="flex-1">{t.reset.confirm}</Button>
      </div>
    </div>
  )
}
