'use client'

import { useRef, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { TRAIT_CATEGORIES, type GameMode, type Room, type Trait, type TraitCategory } from '@/lib/types'
import { isValidSlug, slugify, suggestSlug } from '@/lib/rooms/slug'
import TraitsEditor, { newTraitDraft, type TraitDraft } from './TraitsEditor'
import LogoUploader from './LogoUploader'
import CoinIcon from '@/components/game/CoinIcon'
import WalletBar from '@/components/game/WalletBar'
import { Button, Card, CardTitle, ErrorText, FIELD, FIELD_BAD, Hint, LinkButton, Notice, Toast } from '@/components/game/ui'
import { defaultBidStep, fmt, lotNo } from '@/components/game/units'
import { I18nProvider, useLocale, useT } from '@/lib/i18n/client'
import { LOCALES, dirOf, localeHeaders, type Locale } from '@/lib/i18n/locale'
import { commonDict } from '@/lib/i18n/dict/common'
import { staffDict } from '@/lib/i18n/dict/staff'
import DeleteRoomDialog from './DeleteRoomDialog'

interface Props {
  /** null when creating a new room */
  room: Room | null
  traits: Trait[]
  /** true while the room holds play data: game-shaping settings cannot change */
  locked: boolean
  isLive: boolean
  participantCount: number
  roundCount: number
}

const [LEADERSHIP, RELATIONSHIPS, JUDGEMENT] = TRAIT_CATEGORIES

/** Categories of the sample statements in staffDict.form.defaultTraits, by position. */
const DEFAULT_TRAIT_CATEGORIES: TraitCategory[] = [LEADERSHIP, RELATIONSHIPS, RELATIONSHIPS, LEADERSHIP, JUDGEMENT, JUDGEMENT, JUDGEMENT]

const STEP_OPTIONS = [1, 5, 10, 20, 25, 50, 100, 250, 500, 1000]

/** Round timer choices in seconds (0 = no countdown); labels in staffDict.form.timer. */
const TIMER_VALUES = [0, 30, 45, 60, 90, 120, 180] as const

function toDrafts(traits: Trait[], sampleTitles: string[]): TraitDraft[] {
  if (traits.length > 0) {
    return traits.map(t => ({ key: t.id, id: t.id, title: t.title, description: t.description ?? '', category: t.category }))
  }
  return sampleTitles.map((title, i) => ({ ...newTraitDraft(), title, category: DEFAULT_TRAIT_CATEGORIES[i], description: '' }))
}

type FieldKey = 'title' | 'slug' | 'coins' | 'step' | 'timer' | 'traits'

function Field({ label, htmlFor, hint, error, errorId, children, className = '' }: {
  label: string; htmlFor: string; hint?: string; error?: string; errorId?: string; children: React.ReactNode; className?: string
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-[7px] ${className}`}>
      <label htmlFor={htmlFor} className="text-[14px] font-semibold text-ink-2">{label}</label>
      {children}
      {hint && <Hint>{hint}</Hint>}
      {error && <ErrorText id={errorId}>{error}</ErrorText>}
    </div>
  )
}

/** The projected screen as the room will show it, in the room's language (the provider around it). */
function ScreenPreview({ gameMode, title, clientName, firstTitle, filledCount, coins }: {
  gameMode: GameMode; title: string; clientName: string; firstTitle: string; filledCount: number; coins: number
}) {
  const locale = useLocale()
  const t = useT(staffDict).preview
  const unit = useT(commonDict).unit
  return (
    <div dir={dirOf(locale)} lang={locale} className="bg-dots-fine relative flex aspect-video flex-col justify-between overflow-hidden rounded-[14px] border-[2.5px] border-ink px-[6%] py-[5%] shadow-piece-md" aria-hidden="true">
      <div className="flex justify-between gap-3 text-[13px] text-ink-2">
        <b className="truncate font-bold text-ink">{title || t.sessionName}</b>
        <span className="shrink-0">{gameMode === 'auction' ? t.lotOf(lotNo(Math.max(filledCount, 1))) : clientName || ''}</span>
      </div>
      <p className={`m-0 text-[30px] font-semibold leading-[1.05] [text-wrap:balance] ${gameMode === 'auction' && !firstTitle ? 'text-ink-3' : 'text-ink'}`}>
        {gameMode === 'auction' ? (firstTitle || t.firstItem) : t.saleOpen}
      </p>
      <div className="flex items-end justify-between gap-3">
        {gameMode === 'auction' ? (
          <>
            <span className="num flex h-[72px] w-[72px] items-center justify-center rounded-full border-[3px] border-ink bg-sun text-[32px] text-ink shadow-piece-sm">0</span>
            <span className="text-[13px] text-ink-2">{t.highestBid(unit)}</span>
          </>
        ) : (
          <>
            <span className="text-[13px] text-ink-2">{t.perPerson(<span className="num">{fmt(coins)}</span>, unit, filledCount)}</span>
            <span className="num text-[44px] leading-[.85] text-tomato">0</span>
          </>
        )}
      </div>
    </div>
  )
}

/** A participant's phone, in the room's language (the provider around it). */
function PhonePreview({ gameMode, coins }: { gameMode: GameMode; coins: number }) {
  const locale = useLocale()
  const t = useT(staffDict).preview
  const unit = useT(commonDict).unit
  return (
    <div dir={dirOf(locale)} lang={locale} className="bg-dots-fine mx-auto max-w-[360px] rounded-[30px] border-[7px] border-ink px-2 pb-[14px] pt-1" aria-hidden="true">
      <WalletBar remaining={coins} total={coins} unitLabel={unit} label={gameMode === 'auction' ? t.walletAuction : t.walletAllocation} name={t.sampleName} className="mt-3" />
    </div>
  )
}

/** The page origin never changes while the form is open. */
function subscribeNothing(): () => void {
  return () => {}
}

export default function RoomForm({ room, traits, locked, isLive, participantCount, roundCount }: Props) {
  const router = useRouter()
  const staffLocale = useLocale()
  const s = useT(staffDict)
  const f = s.form
  const common = useT(commonDict)
  const isNew = room === null
  const readOnly = room?.status === 'archived'

  // The room's language. A new room starts in the staff language.
  const [formLocale, setFormLocale] = useState<Locale>(room?.locale ?? staffLocale)
  const [title, setTitle] = useState(room?.title ?? '')
  const [clientName, setClientName] = useState(room?.client_name ?? '')
  const [slug, setSlug] = useState(room?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [gameMode, setGameMode] = useState<GameMode>(room?.game_mode ?? 'auction')
  const [startingCoins, setStartingCoins] = useState(fmt(room?.starting_coins ?? 1000))
  const [roundSeconds, setRoundSeconds] = useState(room?.default_round_seconds ? String(room.default_round_seconds) : '')
  // The step per click. Until the facilitator picks one, a new room follows the mode's default.
  const [stepInput, setStepInput] = useState(room ? String(room.bid_step ?? defaultBidStep(room.game_mode, room.starting_coins)) : '')
  const [stepTouched, setStepTouched] = useState(room !== null)
  // A new room gets sample statements in its starting language.
  const [traitDrafts, setTraitDrafts] = useState<TraitDraft[]>(() => toDrafts(traits, staffDict[formLocale].form.defaultTraits))
  const [logoPath, setLogoPath] = useState<string | null>(room?.logo_path ?? null)

  const [saving, setSaving] = useState<'draft' | 'live' | null>(null)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({})
  const [badTraitKeys, setBadTraitKeys] = useState<Set<string>>(new Set())
  const [barMessage, setBarMessage] = useState<string | null>(null)
  const [toast, setToast] = useState<{ tone: 'neutral' | 'error'; text: string } | null>(null)
  const [confirmArchive, setConfirmArchive] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  // Suggest a slug from the title until the facilitator edits the slug field.
  function handleTitleChange(next: string) {
    setTitle(next)
    clearError('title')
    if (!slugTouched) setSlug(suggestSlug(next))
  }

  const gameLocked = locked || readOnly
  const coins = Number(startingCoins.replace(/[^\d]/g, '')) || 0
  const filledCount = traitDrafts.filter(t => t.title.trim().length >= 2).length
  // The origin is known only in the browser. useSyncExternalStore renders the
  // server's value ('') during hydration and the real origin right after, so
  // the server HTML and the first client render match (no hydration error).
  const origin = useSyncExternalStore(subscribeNothing, () => window.location.origin, () => '')
  const joinUrl = `${origin}/join?room=${slug}`
  const timerValue = roundSeconds.trim() === '' ? 0 : Number(roundSeconds)
  const step = stepTouched && stepInput.trim() !== '' ? Number(stepInput.replace(/[^\d]/g, '')) || 0 : defaultBidStep(gameMode, coins)
  const stepOptions = STEP_OPTIONS.includes(step) ? STEP_OPTIONS : [...STEP_OPTIONS, step].sort((a, b) => a - b)
  const baseTimerOptions: Array<[number, string]> = TIMER_VALUES.map(v => [v, f.timer[v]])
  const timerOptions = baseTimerOptions.some(([v]) => v === timerValue) ? baseTimerOptions : [...baseTimerOptions, [timerValue, f.timerSeconds(timerValue)] as [number, string]]

  function clearError(key: FieldKey) {
    setErrors(prev => (prev[key] ? { ...prev, [key]: undefined } : prev))
    setBarMessage(null)
  }

  function say(tone: 'neutral' | 'error', text: string) {
    setToast({ tone, text })
    setTimeout(() => setToast(null), 3200)
  }

  /** Validates on save: marks the fields, counts them, scrolls and focuses the first. */
  function validate(): boolean {
    const next: Partial<Record<FieldKey, string>> = {}
    const order: FieldKey[] = []
    const e = f.errors
    const t = title.trim()
    if (!t) { next.title = e.titleMissing; order.push('title') }
    else if (t.length < 2 || t.length > 120) { next.title = e.titleLength; order.push('title') }
    if (!slug) { next.slug = e.slugMissing; order.push('slug') }
    else if (!isValidSlug(slug)) { next.slug = e.slugInvalid; order.push('slug') }
    if (!Number.isInteger(coins) || coins < 1 || coins > 1_000_000) { next.coins = e.coins; order.push('coins') }
    if (!Number.isInteger(step) || step < 1 || step * 2 > coins) { next.step = e.step; order.push('step') }
    if (gameMode === 'auction' && timerValue !== 0 && (timerValue < 10 || timerValue > 3600)) { next.timer = e.timer; order.push('timer') }
    const bad = new Set<string>()
    if (!gameLocked) {
      for (const d of traitDrafts) if (d.title.trim().length < 2 || !d.category) bad.add(d.key)
      if (filledCount < 2) { next.traits = e.traitsFew; order.push('traits') }
      else if (bad.size > 0) { next.traits = e.traitsIncomplete; order.push('traits') }
    }
    setErrors(next)
    setBadTraitKeys(bad)
    const count = order.length
    if (count === 0) { setBarMessage(null); return true }
    setBarMessage(f.fieldsToFix(count))
    const first = formRef.current?.querySelector<HTMLElement>(`[data-field="${order[0]}"]`)
    first?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    first?.querySelector<HTMLElement>('input:not([disabled]), select:not([disabled])')?.focus({ preventScroll: true })
    return false
  }

  function payload() {
    return {
      title: title.trim(),
      client_name: clientName.trim(),
      slug,
      game_mode: gameMode,
      starting_coins: coins,
      default_round_seconds: gameMode === 'auction' && timerValue > 0 ? timerValue : null,
      bid_step: step,
      // Presentation only: the server saves it even while the game settings are locked.
      locale: formLocale,
      // Statements are sent only while they may change; the server refuses them otherwise.
      traits: gameLocked
        ? null
        : traitDrafts
            .filter(t => t.title.trim().length > 0)
            .map((t, i) => ({ id: t.id, title: t.title.trim(), description: t.description.trim(), category: t.category, sort_order: i + 1 })),
    }
  }

  const jsonHeaders = { 'Content-Type': 'application/json', ...localeHeaders(staffLocale) }

  /** Saves the room; with `live` it then opens the 12-hour window and goes to the projected screen. */
  async function save(mode: 'draft' | 'live') {
    if (readOnly || saving) return
    if (!validate()) return
    setSaving(mode)
    try {
      const res = await fetch(isNew ? '/api/admin/rooms' : `/api/admin/rooms/${room!.id}`, {
        method: isNew ? 'POST' : 'PATCH',
        headers: jsonHeaders,
        body: JSON.stringify(payload()),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { say('error', data.error ?? f.saveFailed); return }
      const id: string = isNew ? data.roomId : room!.id
      if (mode === 'live' && !isLive) {
        const st = await fetch(`/api/admin/rooms/${id}/status`, {
          method: 'POST',
          headers: jsonHeaders,
          body: JSON.stringify({ status: 'active' }),
        })
        const sd = await st.json().catch(() => ({}))
        if (!st.ok) { say('error', sd.error ?? f.savedButActivationFailed); router.refresh(); return }
        router.push(`/admin/rooms/${id}/live`)
        return
      }
      if (isNew) {
        router.push(`/admin/rooms/${id}`)
      } else {
        say('neutral', isLive ? f.changesSaved : f.draftSaved)
        router.refresh()
      }
    } catch { say('error', s.networkError) }
    finally { setSaving(null) }
  }

  async function setStatus(status: 'active' | 'ended' | 'archived') {
    if (!room) return
    setBusyAction(status)
    try {
      const res = await fetch(`/api/admin/rooms/${room.id}/status`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({ status }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { say('error', data.error ?? f.error); return }
      if (status === 'active') router.push(`/admin/rooms/${room.id}/live`)
      else router.refresh()
    } catch { say('error', s.networkError) }
    finally { setBusyAction(null) }
  }

  async function duplicate() {
    if (!room) return
    setBusyAction('duplicate')
    try {
      const res = await fetch(`/api/admin/rooms/${room.id}/duplicate`, { method: 'POST', headers: jsonHeaders, body: '{}' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { say('error', data.error ?? f.duplicateFailed); return }
      router.push(`/admin/rooms/${data.roomId}`)
    } catch { say('error', s.networkError) }
    finally { setBusyAction(null) }
  }

  const ruleLine = gameMode === 'auction'
    ? f.ruleAuction(fmt(coins), common.unit, fmt(step))
    : f.ruleAllocation(fmt(coins), common.unit, filledCount, fmt(step))
  const firstTitle = traitDrafts.find(t => t.title.trim())?.title.trim() ?? ''

  return (
    <form ref={formRef} onSubmit={e => { e.preventDefault(); save(isLive ? 'live' : 'draft') }} noValidate className="grid grid-cols-1 items-start gap-7 min-[1100px]:grid-cols-[minmax(0,1fr)_420px]">
      {/* ── The form ── */}
      <div className="flex min-w-0 flex-col gap-[18px]">
        {readOnly && <Notice>{f.archivedNotice}</Notice>}

        <Card>
          <CardTitle>{f.detailsTitle}</CardTitle>
          <div data-field="title">
            <Field label={f.titleLabel} htmlFor="f-title" hint={f.titleHint} error={errors.title} errorId="e-title">
              <input id="f-title" value={title} onChange={e => handleTitleChange(e.target.value)} maxLength={120} disabled={readOnly} autoComplete="off" placeholder={f.titlePlaceholder} aria-invalid={!!errors.title || undefined} aria-describedby={errors.title ? 'e-title' : undefined} className={`${FIELD} ${errors.title ? FIELD_BAD : ''}`} />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 min-[700px]:grid-cols-2">
            <Field label={f.clientLabel} htmlFor="f-client">
              <input id="f-client" value={clientName} onChange={e => setClientName(e.target.value)} maxLength={120} disabled={readOnly} autoComplete="off" placeholder={f.clientPlaceholder} className={FIELD} />
            </Field>
            <div data-field="slug">
              <Field label={f.slugLabel} htmlFor="f-slug" hint={slug ? joinUrl : f.slugHint} error={errors.slug} errorId="e-slug">
                <input
                  id="f-slug"
                  value={slug}
                  onChange={e => { setSlugTouched(true); clearError('slug'); setSlug(slugify(e.target.value.toLowerCase()) || e.target.value.toLowerCase()) }}
                  dir="ltr"
                  disabled={gameLocked}
                  autoComplete="off"
                  placeholder="team-name"
                  aria-invalid={!!errors.slug || undefined}
                  aria-describedby={errors.slug ? 'e-slug' : undefined}
                  className={`${FIELD} text-start ${errors.slug ? FIELD_BAD : ''}`}
                />
              </Field>
            </div>
          </div>
          {/* The room's language: presentation only, so it stays editable while the game settings are locked. */}
          <div className="flex min-w-0 flex-col gap-[7px]">
            <span id="f-locale-label" className="text-[14px] font-semibold text-ink-2">{f.localeLabel}</span>
            <div className="flex w-fit gap-[3px] rounded-[12px] border-[2.5px] border-ink bg-card p-[3px] shadow-piece-sm" role="radiogroup" aria-labelledby="f-locale-label">
              {LOCALES.map(l => {
                const selected = formLocale === l
                return (
                  <label
                    key={l}
                    lang={l}
                    className={`flex h-[38px] cursor-pointer items-center whitespace-nowrap rounded-[9px] px-[18px] text-[15px] font-semibold transition-colors has-[input:disabled]:cursor-default has-[input:disabled]:opacity-50 has-[input:focus-visible]:outline has-[input:focus-visible]:outline-[3px] has-[input:focus-visible]:outline-offset-[2px] has-[input:focus-visible]:outline-ink ${
                      selected ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    <input type="radio" name="locale" value={l} checked={selected} onChange={() => setFormLocale(l)} disabled={readOnly} className="sr-only" />
                    {common.languages[l]}
                  </label>
                )
              })}
            </div>
            <Hint>{f.localeHint}</Hint>
          </div>
          <LogoUploader roomId={room?.id ?? null} logoPath={logoPath} disabled={readOnly} onChange={setLogoPath} />
        </Card>

        <Card>
          <CardTitle>{f.modeTitle}</CardTitle>
          <div className="grid grid-cols-1 gap-[14px] min-[700px]:grid-cols-2" role="radiogroup" aria-label={f.modeTitle}>
            {(['auction', 'allocation'] as const).map(mode => {
              const selected = gameMode === mode
              return (
                <label
                  key={mode}
                  className={`relative flex cursor-pointer flex-col gap-1.5 rounded-[16px] border-[2.5px] px-5 py-[18px] transition-[border-color,background,box-shadow] has-[input:disabled]:cursor-default has-[input:disabled]:opacity-50 has-[input:focus-visible]:outline has-[input:focus-visible]:outline-[3px] has-[input:focus-visible]:outline-offset-[3px] has-[input:focus-visible]:outline-ink ${
                    selected ? 'border-ink bg-sun-tint text-ink-2 shadow-piece' : 'border-muted-outline bg-card text-ink-3'
                  }`}
                >
                  <input type="radio" name="game_mode" value={mode} checked={selected} onChange={() => setGameMode(mode)} disabled={gameLocked} className="sr-only" />
                  {mode === 'auction' ? (
                    <svg className="mb-1.5 h-16 w-[120px]" viewBox="0 0 120 64" aria-hidden="true"><rect x="38" y="8" width="44" height="34" rx="6" fill="currentColor" opacity=".9" /><rect x="8" y="14" width="22" height="22" rx="4" fill="currentColor" opacity=".25" /><rect x="90" y="14" width="22" height="22" rx="4" fill="currentColor" opacity=".25" /><rect x="46" y="50" width="28" height="6" rx="3" fill="var(--color-tomato)" /></svg>
                  ) : (
                    <svg className="mb-1.5 h-16 w-[120px]" viewBox="0 0 120 64" aria-hidden="true"><rect x="8" y="30" width="16" height="26" rx="3" fill="currentColor" opacity=".35" /><rect x="30" y="16" width="16" height="40" rx="3" fill="var(--color-tomato)" /><rect x="52" y="38" width="16" height="18" rx="3" fill="currentColor" opacity=".35" /><rect x="74" y="24" width="16" height="32" rx="3" fill="currentColor" opacity=".6" /><rect x="96" y="44" width="16" height="12" rx="3" fill="currentColor" opacity=".35" /></svg>
                  )}
                  <span className="text-[24px] font-bold text-ink">{common.gameModes[mode]}</span>
                  <span className="text-[15px] leading-[1.5] text-ink-2">{f.modeDesc[mode]}</span>
                </label>
              )
            })}
          </div>
        </Card>

        <Card>
          <CardTitle>{f.budgetTitle}</CardTitle>
          <div className="grid grid-cols-1 gap-4 min-[700px]:grid-cols-3">
            <div data-field="coins">
              <Field label={f.coinsLabel} htmlFor="f-coins" hint={f.coinsHint(common.unit)} error={errors.coins} errorId="e-coins">
                {/* The amount is always written left to right, so the coin sits on its left in both languages. */}
                <div className="relative" dir="ltr">
                  <CoinIcon size={22} className="pointer-events-none absolute start-3 top-1/2 -mt-[11px]" />
                  <input
                    id="f-coins"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={startingCoins}
                    onChange={e => { setStartingCoins(e.target.value.replace(/[^\d,]/g, '')); clearError('coins') }}
                    onBlur={() => setStartingCoins(coins > 0 ? fmt(coins) : '')}
                    disabled={gameLocked}
                    aria-invalid={!!errors.coins || undefined}
                    className={`${FIELD} num ps-11 text-[20px] ${errors.coins ? FIELD_BAD : ''}`}
                  />
                </div>
              </Field>
            </div>
            <div data-field="step">
              <Field label={f.stepLabel} htmlFor="f-step" hint={f.stepHint} error={errors.step} errorId="e-step">
                <select
                  id="f-step"
                  value={String(step)}
                  onChange={e => { setStepTouched(true); setStepInput(e.target.value); clearError('step') }}
                  disabled={gameLocked}
                  aria-invalid={!!errors.step || undefined}
                  className={`${FIELD} ${errors.step ? FIELD_BAD : ''}`}
                >
                  {stepOptions.map(v => <option key={v} value={String(v)}>{fmt(v)}</option>)}
                </select>
              </Field>
            </div>
            {gameMode === 'auction' && (
              <div data-field="timer">
                <Field label={f.timerLabel} htmlFor="f-timer" hint={f.timerHint} error={errors.timer} errorId="e-timer">
                  <select id="f-timer" value={String(timerValue)} onChange={e => { setRoundSeconds(e.target.value === '0' ? '' : e.target.value); clearError('timer') }} disabled={gameLocked} className={FIELD}>
                    {timerOptions.map(([v, label]) => <option key={v} value={String(v)}>{label}</option>)}
                  </select>
                </Field>
              </div>
            )}
          </div>
          <p className="m-0 rounded-[12px] border-2 border-dashed border-[#b9cfc3] bg-zebra px-[14px] py-3 text-[15px] leading-[1.5] text-ink-2">{ruleLine}</p>
        </Card>

        <Card>
          <div className="flex items-baseline justify-between gap-3">
            <CardTitle>{f.itemsTitle}</CardTitle>
            <Hint>{f.itemsCount(filledCount)}</Hint>
          </div>
          <Hint className="-mt-1">{f.itemsHint}</Hint>
          <div data-field="traits" className="flex flex-col gap-3">
            <TraitsEditor traits={traitDrafts} disabled={gameLocked} invalidKeys={badTraitKeys} onChange={next => { setTraitDrafts(next); clearError('traits'); setBadTraitKeys(new Set()) }} />
            {errors.traits && <ErrorText id="e-traits">{errors.traits}</ErrorText>}
          </div>
        </Card>

        {/* ── Sticky action bar ── */}
        {!readOnly && (
          <div className="sticky bottom-3 z-[4] flex flex-wrap items-center justify-end gap-[10px] rounded-[18px] border-[2.5px] border-ink bg-white/92 px-4 py-[14px] shadow-piece-md">
            <span role="status" className={`me-auto text-[14px] font-semibold ${barMessage ? 'text-error' : 'text-ink-2'}`}>
              {barMessage ?? (locked ? f.lockedBar(isLive, participantCount, roundCount) : '')}
            </span>
            {!isLive && (
              <Button onClick={() => save('draft')} disabled={saving !== null}>
                {saving === 'draft' ? f.saving : f.saveDraft}
              </Button>
            )}
            <Button variant="primary" onClick={() => save('live')} disabled={saving !== null}>
              {saving === 'live' ? f.saving : isLive ? f.saveChanges : f.saveAndActivate}
            </Button>
          </div>
        )}
      </div>

      {/* ── Preview (in the room's language) + more actions ── */}
      <aside className="flex flex-col gap-[18px] min-[1100px]:sticky min-[1100px]:top-[18px] min-[1100px]:order-none max-[1099px]:order-first" aria-label={f.previewLabel}>
        <div>
          <p className="m-0 mb-2 text-[13px] font-semibold text-ink-3">{f.previewScreen}</p>
          <I18nProvider locale={formLocale} mirror={false}>
            <ScreenPreview gameMode={gameMode} title={title.trim()} clientName={clientName} firstTitle={firstTitle} filledCount={filledCount} coins={coins} />
          </I18nProvider>
        </div>
        <div>
          <p className="m-0 mb-2 text-[13px] font-semibold text-ink-3">{f.previewPhone}</p>
          <I18nProvider locale={formLocale} mirror={false}>
            <PhonePreview gameMode={gameMode} coins={coins} />
          </I18nProvider>
          <Hint className="mt-[14px] block">{f.joinLinkHint}</Hint>
        </div>

        {room && (
          <div className="flex flex-col gap-2 rounded-[20px] border-[2.5px] border-ink bg-card p-4 shadow-piece">
            <p className="m-0 text-[13px] font-semibold text-ink-3">{f.moreActions}</p>
            {isLive && (
              <LinkButton href={`/admin/rooms/${room.id}/live`} size="sm">{f.toProjectedScreen}</LinkButton>
            )}
            {!readOnly && !isLive && !isNew && (
              <Button size="sm" onClick={() => setStatus('active')} disabled={busyAction !== null}>{f.activateWithoutSaving}</Button>
            )}
            <Button size="sm" onClick={duplicate} disabled={busyAction !== null}>{f.duplicate}</Button>
            {isLive && !readOnly && (
              confirmEnd
                ? <Button size="sm" variant="primary" onClick={() => setStatus('ended')} disabled={busyAction !== null}>{f.confirmEnd}</Button>
                : <Button size="sm" variant="danger" onClick={() => setConfirmEnd(true)}>{f.end}</Button>
            )}
            {(room.status === 'draft' || room.status === 'ended') && (
              confirmArchive
                ? <Button size="sm" variant="primary" onClick={() => setStatus('archived')} disabled={busyAction !== null}>{f.confirmArchive}</Button>
                : <Button size="sm" onClick={() => setConfirmArchive(true)}>{f.archive}</Button>
            )}
            {/* Any session that is not live can be deleted (migration 015); the dialog confirms. */}
            {!isLive && (
              <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)} disabled={busyAction !== null}>{f.delete}</Button>
            )}
          </div>
        )}
        {room && confirmDelete && (
          <DeleteRoomDialog
            room={{ id: room.id, title: room.title, participantCount, roundCount }}
            onClose={() => setConfirmDelete(false)}
            onDeleted={() => { router.push('/admin'); router.refresh() }}
          />
        )}
      </aside>
      {toast && <Toast tone={toast.tone}>{toast.text}</Toast>}
    </form>
  )
}
