import type { Room } from '@/lib/types'
import { getRoomBySlug, isRoomLive } from '@/lib/rooms/service'
import RoomBrand from '@/components/shared/RoomBrand'
import { Notice } from '@/components/evening/ui'
import JoinWrapper from './JoinWrapper'

const NOT_LIVE_MESSAGE: Record<Room['status'], string> = {
  draft: 'הסשן עדיין לא הופעל. המתינו שהמנחה יפעיל אותו ונסו שוב.',
  active: 'חלון ההפעלה של הסשן הסתיים. המנחה יכול להפעיל אותו מחדש.',
  ended: 'המכירה בסשן הזה הסתיימה. תודה על ההשתתפות.',
  archived: 'הסשן הועבר לארכיון ואינו פעיל.',
}

interface Props {
  searchParams: Promise<{ room?: string; event?: string }>
}

export default async function JoinPage({ searchParams }: Props) {
  const params = await searchParams
  // `event` is the parameter printed on older QR codes; both still work.
  const slug = params.room ?? params.event

  if (!slug) return <ErrorScreen message="קוד הסשן חסר. סרקו את קוד ה־QR מחדש." />
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return <ErrorScreen message="שגיאת הגדרות שרת." />

  const room = await getRoomBySlug(slug)
  if (!room) return <ErrorScreen message="הסשן לא נמצא. בדקו את קוד ה־QR." />

  if (!isRoomLive(room)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-velvet-1 px-4" dir="rtl">
        <div className="ev-rise flex w-full max-w-sm flex-col items-center gap-5 rounded-[22px] border border-velvet-3 bg-velvet-2 p-6 text-center">
          <RoomBrand title={room.title} clientName={room.client_name} logoPath={room.logo_path} size="lg" align="center" />
          <Notice>{NOT_LIVE_MESSAGE[room.status]}</Notice>
        </div>
      </main>
    )
  }

  // The facilitator explains the rules in the room; the phone only asks for a name.
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-velvet-1 px-[14px] py-8" dir="rtl">
      <div className="ev-rise flex w-full max-w-[430px] flex-col gap-8">
        <RoomBrand title={room.title} clientName={room.client_name} logoPath={room.logo_path} size="lg" align="center" />
        <JoinWrapper roomId={room.id} roomSlug={room.slug} />
      </div>
    </main>
  )
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-velvet-1 px-4" dir="rtl">
      <div className="ev-rise w-full max-w-sm rounded-[22px] border border-velvet-3 bg-velvet-2 p-6 text-center">
        <Notice tone="error">{message}</Notice>
      </div>
    </main>
  )
}
