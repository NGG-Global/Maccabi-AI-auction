import { redirect } from 'next/navigation'
import { getStaffSession } from '@/lib/auth/staff'
import StaffHeader from '@/components/admin/StaffHeader'
import { I18nProvider } from '@/lib/i18n/client'
import { getStaffLocale } from '@/lib/i18n/server'
import { dirOf } from '@/lib/i18n/locale'

/** Staff area: every page below needs a staff session (the proxy checks too). */
export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const session = await getStaffSession()
  if (!session) redirect('/admin/login')
  const locale = await getStaffLocale()
  return (
    <I18nProvider locale={locale}>
      <div className="flex min-h-screen flex-col bg-page" dir={dirOf(locale)} lang={locale}>
        <StaffHeader email={session.email} />
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-16 pt-2 sm:px-6">{children}</main>
      </div>
    </I18nProvider>
  )
}
