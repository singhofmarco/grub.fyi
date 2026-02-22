import type { Metadata, Viewport } from 'next'
import { Inter, Lora, Roboto_Mono } from 'next/font/google'
import './globals.css'
import { getBaseUrl } from '@/lib/site'
import { ThemeScript } from '@/components/theme-script'
import { TastebudsCta } from '@/components/tastebuds-cta'
import { Analytics } from '@vercel/analytics/react'

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
})

const lora = Lora({
  variable: '--font-lora',
  subsets: ['latin'],
})

const robotoMono = Roboto_Mono({
  variable: '--font-roboto-mono',
  subsets: ['latin'],
})

const SITE_NAME = 'grub.fyi'
const DEFAULT_DESCRIPTION =
  'AI-generated daily recipes for breakfast, lunch, dinner, and snack. Vegetarian and vegan options. From the makers of Tastebuds AI.'

export const metadata: Metadata = {
  metadataBase: new URL(getBaseUrl()),
  title: { default: `${SITE_NAME} — Daily recipes`, template: `%s | ${SITE_NAME}` },
  description: DEFAULT_DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'en',
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Daily recipes`,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — Daily recipes`,
    description: DEFAULT_DESCRIPTION,
  },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  maximumScale: 1.0,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${lora.variable} ${robotoMono.variable}`}
    >
      <head>
        <ThemeScript />
      </head>
      <body className={`antialiased min-h-screen flex flex-col bg-background text-foreground`}>
        <main className="flex-1">{children}</main>
        <TastebudsCta />
        <Analytics />
      </body>
    </html>
  )
}
