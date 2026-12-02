import type { Metadata, Viewport } from 'next'
import { Fredoka, Heebo } from 'next/font/google'
import './globals.css'

// "Board Game" type: Fredoka everywhere (it has Hebrew), Heebo as the fallback.
// See design-kit/DESIGN.md.
const fredoka = Fredoka({
  subsets: ['hebrew', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-fredoka',
  display: 'swap',
})

// Heebo only covers glyphs Fredoka lacks, so it is not preloaded: phones
// download it only if a page needs it (saves ~42 KB per phone on join).
const heebo = Heebo({
  subsets: ['hebrew', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-heebo',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  // One title for both languages: the root layout is shared by Hebrew and English rooms.
  title: 'המכירה הפומבית · The Auction — NGG',
  description: 'מכירה פומבית חיה לסדנאות של NGG · A live auction game for NGG workshops',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#dff3e9',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={`${fredoka.variable} ${heebo.variable} h-full`}>
      <body className="min-h-full bg-page text-ink antialiased">{children}</body>
    </html>
  )
}
