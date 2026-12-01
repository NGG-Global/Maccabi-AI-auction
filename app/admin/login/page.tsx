import { redirect } from 'next/navigation'
import { getStaffSession } from '@/lib/auth/staff'
import LoginForm from './LoginForm'
import { I18nProvider } from '@/lib/i18n/client'
import { getStaffLocale } from '@/lib/i18n/server'

interface Props {
  searchParams: Promise<{ next?: string }>
}

export default async function AdminLoginPage({ searchParams }: Props) {
  const { next } = await searchParams
  const safeNext = next && next.startsWith('/admin') && !next.startsWith('//') ? next : '/admin'
  if (await getStaffSession()) redirect(safeNext)
  return (
    <I18nProvider locale={await getStaffLocale()}>
      <LoginForm next={safeNext} />
    </I18nProvider>
  )
}
