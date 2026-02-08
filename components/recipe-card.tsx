'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button, NumberField, Label, Group, Input } from 'react-aria-components'
import { motion, AnimatePresence } from 'framer-motion'
import type { Recipe } from '@/lib/types'

interface RecipeCardProps {
  recipe: Recipe
  units: 'us' | 'metric'
  onUnitsChange: (units: 'us' | 'metric') => void
  onShare: () => void
  shareFeedback: boolean
}

export function RecipeCard({
  recipe,
  units,
  onUnitsChange,
  onShare,
  shareFeedback,
}: RecipeCardProps) {
  const baseIngredients = units === 'us' ? recipe.ingredients_us : recipe.ingredients_metric
  const basePortions = recipe.portions
  const [portionScale, setPortionScale] = useState(1)
  const [isScreenLocked, setIsScreenLocked] = useState(false)
  const [wakeLock, setWakeLock] = useState<WakeLockSentinel | null>(null)

  // Scale ingredients based on portion multiplier
  const scaledPortions = Math.round(basePortions * portionScale)
  const ingredients = baseIngredients.map((ing) => ({
    ...ing,
    quantity: ((q) => (Number.isNaN(q) ? ing.quantity : String(q * portionScale)))(
      parseFloat(ing.quantity)
    ),
  }))

  // Wake Lock API for keeping screen on
  const requestWakeLock = useCallback(async () => {
    if ('wakeLock' in navigator) {
      try {
        const lock = await navigator.wakeLock.request('screen')
        setWakeLock(lock)
        setIsScreenLocked(true)

        lock.addEventListener('release', () => {
          setIsScreenLocked(false)
        })
      } catch (err) {
        console.error('Wake Lock request failed:', err)
      }
    }
  }, [])

  const releaseWakeLock = useCallback(async () => {
    if (wakeLock) {
      await wakeLock.release()
      setWakeLock(null)
      setIsScreenLocked(false)
    }
  }, [wakeLock])

  const toggleWakeLock = useCallback(() => {
    if (isScreenLocked) {
      void releaseWakeLock()
    } else {
      void requestWakeLock()
    }
  }, [isScreenLocked, requestWakeLock, releaseWakeLock])

  // Release wake lock on unmount
  useEffect(() => {
    return () => {
      if (wakeLock) {
        void wakeLock.release()
      }
    }
  }, [wakeLock])

  return (
    <article className="rounded-[var(--radius-lg)] border border-border-subtle bg-card shadow-sm overflow-hidden">
      <div className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
        {/* Left column: image + ingredients */}
        <div className="flex flex-col gap-6">
          <motion.div
            className="relative aspect-square w-full overflow-hidden rounded-[var(--radius-md)] border border-border-subtle"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          >
            {recipe.image_url ? (
              <img
                src={recipe.image_url}
                alt={recipe.title}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="h-full w-full bg-muted" aria-hidden />
            )}
          </motion.div>

          <section className="flex flex-col gap-3" aria-labelledby="ingredients-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="ingredients-heading"
                className="font-serif text-xl font-semibold text-foreground"
              >
                Ingredients
              </h2>

              {/* Portion Scale Control */}
              <NumberField
                value={portionScale}
                onChange={setPortionScale}
                minValue={0.5}
                maxValue={10}
                step={0.5}
                formatOptions={{ minimumFractionDigits: 0, maximumFractionDigits: 1 }}
                className="flex items-center gap-2"
              >
                <Label className="text-xs font-medium text-muted-foreground">Scale</Label>
                <Group className="relative inline-flex items-center overflow-hidden rounded-lg border border-border-subtle bg-background shadow-sm">
                  <Button
                    slot="decrement"
                    className="h-8 px-2.5 text-foreground outline-none transition-colors hover:bg-muted focus-visible:bg-muted"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    >
                      <path d="M5 12h14" />
                    </svg>
                  </Button>
                  <Input className="w-12 border-x border-border-subtle bg-card px-2 py-1.5 text-center text-sm font-medium tabular-nums text-foreground outline-none" />
                  <Button
                    slot="increment"
                    className="h-8 px-2.5 text-foreground outline-none transition-colors hover:bg-muted focus-visible:bg-muted"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    >
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </Button>
                </Group>
              </NumberField>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={portionScale}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.2 }}
                className="text-xs text-muted-foreground"
              >
                Yields {scaledPortions} {scaledPortions === 1 ? 'portion' : 'portions'}
              </motion.div>
            </AnimatePresence>

            <AnimatePresence mode="wait">
              <motion.ul
                key={`${portionScale}-${units}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="list-none space-y-3 divide-border-subtle rounded-[var(--radius-sm)] border border-border-subtle bg-background p-4"
              >
                {ingredients.map((ingredient, index) => (
                  <li
                    key={ingredient?.name ? `${ingredient.name}-${index}` : index}
                    className="flex items-baseline justify-between gap-4 text-sm"
                  >
                    <span className="min-w-0 flex-1 truncate text-foreground capitalize">
                      {ingredient?.name ?? ''}
                    </span>
                    <span className="shrink-0 text-sm font-medium tabular-nums text-primary">
                      {ingredient.quantity} {ingredient.unit}
                    </span>
                  </li>
                ))}
              </motion.ul>
            </AnimatePresence>
          </section>
        </div>

        {/* Right column: title, meta, description, steps */}
        <div className="flex flex-col gap-4">
          <motion.h1
            className="font-serif text-2xl font-semibold text-foreground sm:text-3xl"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
          >
            {recipe.title}
          </motion.h1>

          <motion.p
            className="text-sm leading-relaxed text-muted-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.15 }}
          >
            {recipe.description}
          </motion.p>

          <div className="flex flex-wrap gap-2">
            <Button
              onPress={onShare}
              className="group relative inline-flex items-center gap-1.5 overflow-hidden rounded-lg border border-border-subtle bg-[var(--color-btn-secondary-bg)] px-3.5 py-2 text-sm font-medium text-[var(--color-btn-secondary-foreground)] outline-none ring-offset-2 ring-offset-background transition-all hover:bg-[var(--color-btn-secondary-hover)] hover:shadow-sm focus-visible:ring-2 focus-visible:ring-primary"
            >
              <AnimatePresence mode="wait">
                <motion.span
                  key={shareFeedback ? 'copied' : 'share'}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.15 }}
                >
                  {shareFeedback ? 'Copied!' : 'Share'}
                </motion.span>
              </AnimatePresence>
            </Button>
          </div>

          <section className="mt-2 flex flex-col gap-3" aria-labelledby="steps-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="steps-heading" className="font-serif text-xl font-semibold text-foreground">
                Steps
              </h2>
              <Button
                onPress={toggleWakeLock}
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-lg border px-3.5 py-2 text-sm font-medium outline-none ring-offset-2 ring-offset-background transition-all focus-visible:ring-2 focus-visible:ring-primary data-[pressed]:scale-95"
                style={{
                  borderColor: isScreenLocked
                    ? 'var(--color-primary)'
                    : 'var(--color-border-subtle)',
                  backgroundColor: isScreenLocked
                    ? 'var(--color-primary)'
                    : 'var(--color-btn-secondary-bg)',
                  color: isScreenLocked
                    ? 'var(--color-primary-foreground)'
                    : 'var(--color-btn-secondary-foreground)',
                }}
              >
                <motion.svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                  animate={{ rotate: isScreenLocked ? 0 : 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {isScreenLocked ? (
                    <>
                      <circle cx="12" cy="12" r="5" fill="currentColor" opacity="0.2" />
                      <circle cx="12" cy="12" r="5" />
                    </>
                  ) : (
                    <>
                      <circle cx="12" cy="12" r="5" />
                      <line x1="12" y1="1" x2="12" y2="3" />
                      <line x1="12" y1="21" x2="12" y2="23" />
                      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                      <line x1="1" y1="12" x2="3" y2="12" />
                      <line x1="21" y1="12" x2="23" y2="12" />
                      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                    </>
                  )}
                </motion.svg>
                {isScreenLocked ? 'Screen On' : 'Keep screen on'}
              </Button>
            </div>
            <ol role="list" className="space-y-5 py-4">
              {recipe.steps.map((step, index) => (
                <motion.li
                  key={`step-${index}`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.05 * index, ease: [0.23, 1, 0.32, 1] }}
                  className="flex gap-4 text-sm leading-relaxed text-foreground"
                >
                  <span className="step-number shrink-0" aria-hidden>
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 pt-0.5">{step}</span>
                </motion.li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {/* Units toggle - sleek design matching tabs */}
      <div className="border-t border-border-subtle bg-muted/20 px-6 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-serif text-sm text-muted-foreground">Measurements:</span>
          <div className="flex gap-2" role="group" aria-label="Measurement units">
            <motion.button
              type="button"
              onClick={() => onUnitsChange('us')}
              className="group relative overflow-hidden rounded-lg border px-4 py-1.5 text-sm font-medium outline-none ring-offset-2 ring-offset-background transition-shadow focus-visible:ring-2 focus-visible:ring-primary"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              aria-pressed={units === 'us'}
            >
              <motion.div
                className="absolute inset-0 bg-primary"
                initial={false}
                animate={{
                  opacity: units === 'us' ? 1 : 0,
                }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
              />
              <span
                className={`relative z-10 transition-colors ${
                  units === 'us'
                    ? 'text-primary-foreground'
                    : 'text-foreground group-hover:text-primary'
                }`}
              >
                US
              </span>
              {units !== 'us' && (
                <motion.div
                  className="absolute inset-0 bg-muted/30"
                  initial={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                />
              )}
            </motion.button>

            <motion.button
              type="button"
              onClick={() => onUnitsChange('metric')}
              className="group relative overflow-hidden rounded-lg border px-4 py-1.5 text-sm font-medium outline-none ring-offset-2 ring-offset-background transition-shadow focus-visible:ring-2 focus-visible:ring-primary"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              aria-pressed={units === 'metric'}
            >
              <motion.div
                className="absolute inset-0 bg-primary"
                initial={false}
                animate={{
                  opacity: units === 'metric' ? 1 : 0,
                }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
              />
              <span
                className={`relative z-10 transition-colors ${
                  units === 'metric'
                    ? 'text-primary-foreground'
                    : 'text-foreground group-hover:text-primary'
                }`}
              >
                Metric
              </span>
              {units !== 'metric' && (
                <motion.div
                  className="absolute inset-0 bg-muted/30"
                  initial={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                />
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </article>
  )
}
