import type { Metadata, Viewport } from 'next'
import { Inter, Lora, Roboto_Mono } from 'next/font/google'
import './globals.css'
import { ThemeScript } from '@/components/theme-script'
import { Header } from '@/components/header'
import { HeroSection } from '@/components/hero-section'
import { TastebudsBanner } from '@/components/tastebuds-banner'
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

export const metadata: Metadata = {
  title: 'grub.fyi — Daily recipes',
  description:
    'AI-generated daily recipes for breakfast, lunch, dinner, and snack. Vegetarian and vegan options. From the makers of Tastebuds AI.',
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
        <Header />
        <TastebudsBanner />
        <HeroSection />
        <main className="flex-1">{children}</main>
        <TastebudsCta />
        <Analytics />
      </body>
    </html>
  )
}
