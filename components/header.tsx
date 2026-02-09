'use client'

import { MoonStarIcon, SunMedium } from 'lucide-react'
import Link from 'next/link'
import { Button } from 'react-aria-components'
import type { ReactNode } from 'react'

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

interface HeaderProps {
  mobileTabBar?: ReactNode
}

export function Header({ mobileTabBar }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto max-w-4xl">
        {/* Top row with logo and theme toggle */}
        <div className="flex h-14 items-center justify-between px-4 sm:px-6">
          <Link href="/" className="font-serif text-xl font-medium text-foreground no-underline">
            grub.fyi
          </Link>
          <ThemeToggle />
        </div>

        {/* Mobile tab navigation (rendered when provided) */}
        {mobileTabBar && (
          <div className="border-t border-border-subtle bg-muted/30 lg:hidden">{mobileTabBar}</div>
        )}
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
