'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from 'react-aria-components'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, X } from 'lucide-react'
import { EmailSignupForm } from './email-signup-form'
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

  // Listen for visibility changes (when tab becomes visible/hidden)
  useEffect(() => {
    window.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [handleVisibilityChange])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="relative overflow-hidden border-b border-border bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5"
          role="region"
          aria-label="Tastebuds AI announcement"
        >
          {/* Animated shine effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent"
            animate={{
              x: ['-100%', '200%'],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: 'linear',
              repeatDelay: 2,
            }}
          />

          <div className="relative mx-auto max-w-5xl px-4 py-4">
            <div className="flex items-start gap-4">
              {/* Icon */}
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                className="hidden pt-0.5 sm:block"
              >
                <Sparkles className="h-5 w-5 text-primary" />
              </motion.div>

              {/* Content */}
              <div className="flex-1 space-y-3">
                <div className="text-sm">
                  <span className="font-semibold text-foreground">Launching Feb 16:</span>{' '}
                  <a
                    href={TASTEBUDS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline decoration-primary/30 underline-offset-2 transition-colors hover:decoration-primary"
                  >
                    Tastebuds AI
                  </a>{' '}
                  <span className="text-muted-foreground">
                    — Generate unlimited custom recipes instantly
                  </span>
                </div>

                <EmailSignupForm size="compact" className="max-w-md" />
              </div>

              {/* Dismiss button */}
              <Button
                onPress={() => {
                  dismissBanner()
                  setVisible(false)
                }}
                aria-label="Dismiss banner"
                className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
