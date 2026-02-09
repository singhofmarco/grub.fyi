'use client'

import { MoonStarIcon, SunMedium } from 'lucide-react'
import Link from 'next/link'
import { Button } from 'react-aria-components'

function getTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light'
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function setTheme(theme: 'light' | 'dark') {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark')
    localStorage.setItem('theme', 'dark')
  } else {
    document.documentElement.classList.remove('dark')
    localStorage.setItem('theme', 'light')
  }
}

export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="font-serif text-xl font-medium text-foreground no-underline">
          grub.fyi
        </Link>
        <ThemeToggle />
      </div>
    </header>
  )
}

function ThemeToggle() {
  return (
    <Button
      aria-label="Toggle dark mode"
      onPress={() => setTheme(getTheme() === 'dark' ? 'light' : 'dark')}
      className="rounded-md p-2 text-icon hover:bg-btn-quiet-hover hover:text-icon-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <SunMedium className="h-5 w-5 dark:hidden" />
      <MoonStarIcon className="hidden h-5 w-5 dark:block" />
    </Button>
  )
}
