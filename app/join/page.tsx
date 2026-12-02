import { getRoomBySlug, isRoomLive } from '@/lib/rooms/service'
import RoomBrand from '@/components/shared/RoomBrand'
import { Notice } from '@/components/game/ui'
import { I18nProvider } from '@/lib/i18n/client'
import { LOCALES, dirOf, resolveLocale } from '@/lib/i18n/locale'
import { playDict, type PlayDict } from '@/lib/i18n/dict/play'
import JoinWrapper from './JoinWrapper'

interface Props {
  searchParams: Promise<{ room?: string; event?: string }>
}

export default async function JoinPage({ searchParams }: Props) {
  const params = await searchParams
  // `event` is the parameter printed on older QR codes; both still work.
  const slug = params.room ?? params.event

  // Without a room the language is unknown: these screens print both.
  if (!slug) return <ErrorScreen message={t => t.join.missingSlug} />
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return <ErrorScreen message={t => t.join.serverConfig} />

  const room = await getRoomBySlug(slug)
  if (!room) return <ErrorScreen message={t => t.join.roomNotFound} />

  const locale = resolveLocale(room.locale)
  const t = playDict[locale]

  if (!isRoomLive(room)) {
    return (
      <I18nProvider locale={locale}>
        <main className="bg-dots flex min-h-screen items-center justify-center px-4" dir={dirOf(locale)} lang={locale}>
          <div className="gm-rise flex w-full max-w-sm flex-col items-center gap-5 rounded-[24px] border-[3px] border-ink bg-card p-6 text-center shadow-piece-md">
            <RoomBrand title={room.title} clientName={room.client_name} logoPath={room.logo_path} size="lg" align="center" />
            <Notice>{t.join.notLive[room.status]}</Notice>
          </div>
        </main>
      </I18nProvider>
    )
  }

  return (
    <I18nProvider locale={locale}>
      <main className="bg-dots flex min-h-screen flex-col items-center justify-center px-[14px] py-8" dir={dirOf(locale)} lang={locale}>
        <div className="gm-rise flex w-full max-w-[430px] flex-col gap-5">
          <RoomBrand title={room.title} clientName={room.client_name} logoPath={room.logo_path} size="lg" align="center" />

          <div className="rounded-[24px] border-[3px] border-ink bg-card px-5 py-6 shadow-piece-md">
            <JoinWrapper roomId={room.id} roomSlug={room.slug} />
          </div>
        </div>
      </main>
    </I18nProvider>
  )
}

/** An error before any room is known: the message in Hebrew, then in English, each in its own direction. */
function ErrorScreen({ message }: { message: (t: PlayDict) => string }) {
  return (
    <main className="bg-dots flex min-h-screen items-center justify-center px-4">
      <div className="gm-rise w-full max-w-sm rounded-[24px] border-[3px] border-ink bg-card p-6 text-center shadow-piece-md">
        <Notice tone="error">
          <span className="flex flex-col gap-2">
            {LOCALES.map(l => (
              <span key={l} lang={l} dir={dirOf(l)}>{message(playDict[l])}</span>
            ))}
          </span>
        </Notice>
      </div>
    </main>
  )
}
