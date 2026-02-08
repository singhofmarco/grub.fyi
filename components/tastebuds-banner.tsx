'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from 'react-aria-components'
import { TASTEBUDS_URL } from '@/lib/constants'

const STORAGE_KEY = 'grub-tastebuds-banner-dismissed'
const DISMISS_DAYS = 7

function wasDismissedRecently(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return false
    const timestamp = Number(raw)
    if (Number.isNaN(timestamp)) return false
    const days = (Date.now() - timestamp) / (86400 * 1000)
    return days < DISMISS_DAYS
  } catch {
    return false
  }
}

function dismissBanner() {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()))
  } catch {
    // ignore
  }
}

export function TastebudsBanner() {
  const [visible, setVisible] = useState(false)

  const handleVisibilityChange = useCallback(() => {
    setVisible(!wasDismissedRecently())
  }, [])

  useEffect(() => {
    window.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [handleVisibilityChange])

  if (!visible) return null

  return (
    <div
      className="border-b border-border bg-accent px-4 py-2 text-center text-sm text-accent-foreground"
      role="region"
      aria-label="Tastebuds AI announcement"
    >
      <span>
        Love these recipes?{' '}
        <a
          href={TASTEBUDS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium underline underline-offset-2 hover:opacity-90"
        >
          Tastebuds AI
        </a>{' '}
        lets you generate any recipe — launching Feb 16.
      </span>{' '}
      <Button
        onPress={() => {
          dismissBanner()
          setVisible(false)
        }}
        aria-label="Dismiss banner"
        className="ml-2 inline align-baseline rounded p-1 font-medium underline underline-offset-2 hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        Dismiss
      </Button>
    </div>
  )
}
