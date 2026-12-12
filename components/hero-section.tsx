'use client'

import { motion } from 'framer-motion'
import { Archive, ChefHat, Leaf, RefreshCw, Sparkles } from 'lucide-react'
import { CurrentDay } from './current-day'
import { CountdownTimer } from './countdown-timer'
import { formatDemoDate, isDemoMode } from '@/lib/demo-mode'

interface HeroSectionProps {
  /**
   * Optional date key (YYYY-MM-DD) from the recipes payload.
   * If provided, will show whether recipes are from today or yesterday.
   */
  dateKey?: string
}

export function HeroSection({ dateKey }: HeroSectionProps) {
  const demo = isDemoMode()

  return (
    <section className="mx-auto max-w-4xl px-4 pt-6 pb-4 sm:px-6 sm:pt-8 sm:pb-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
        className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-accent/5 p-6 shadow-sm sm:p-8"
      >
        {/* Subtle animated background gradient */}
        <div className="absolute inset-0 overflow-hidden opacity-30">
          <motion.div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, var(--color-primary) 0%, transparent 50%)',
              opacity: 0.08,
            }}
            animate={{
              x: ['-30%', '30%', '-30%'],
            }}
            transition={{
              duration: 8,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        </div>

        <div className="relative z-10">
          {/* Date display at the top */}
          <div className="mb-4">
            {demo && dateKey ? (
              <p className="flex items-center gap-2 font-serif text-sm font-medium text-muted-foreground sm:text-base">
                <Archive className="h-4 w-4" aria-hidden />
                <span>
                  Archived demo · Recipes from{' '}
                  <time dateTime={dateKey}>{formatDemoDate(dateKey)}</time>
                </span>
              </p>
            ) : (
              <CurrentDay dateKey={dateKey} />
            )}
          </div>

          <div className="mb-3 flex items-center gap-2">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10"
            >
              <ChefHat className="h-5 w-5 text-primary" />
            </motion.div>
            <h1 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              Daily Recipe Inspiration
            </h1>
          </div>

          {demo ? (
            <p className="mb-4 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-relaxed">
              grub.fyi generated a fresh set of recipes with AI every day—breakfast, lunch, dinner,
              and snacks. Daily generation is switched off now, so this demo shows one saved day.
            </p>
          ) : (
            <>
              <p className="mb-4 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-relaxed">
                Can&apos;t decide what to cook? Fresh recipes delivered every day—breakfast, lunch,
                dinner, and snacks. These recipes refresh daily, so check back tomorrow for new
                inspiration.
              </p>

              {/* Countdown timer */}
              <div className="mb-4">
                <CountdownTimer dateKey={dateKey} />
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground sm:text-sm">
            <div className="flex items-center gap-1.5">
              <Leaf className="h-4 w-4 text-primary" />
              <span>Vegetarian & Vegan options</span>
            </div>
            {!demo && (
              <div className="flex items-center gap-1.5">
                <RefreshCw className="h-4 w-4 text-primary" />
                <span>New recipes daily</span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>AI-powered variety</span>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  )
}
