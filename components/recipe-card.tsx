'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button, NumberField, Label, Group, Input } from 'react-aria-components'
import { motion, AnimatePresence } from 'framer-motion'
import type { Recipe } from '@/lib/types'
import { CheckIcon, Lightbulb, LightbulbOff, MinusIcon, PlusIcon, ShareIcon } from 'lucide-react'
import { isToday } from '@/lib/date-utils'

// Convert decimal to fraction display (US only, metric uses decimals)
function formatQuantity(quantity: string, useMetric: boolean): string {
  const num = parseFloat(quantity)
  if (Number.isNaN(num)) return quantity

  // Handle whole numbers
  if (Number.isInteger(num)) return num.toString()

  // For metric, always use decimals
  if (useMetric) {
    return num.toFixed(2).replace(/\.?0+$/, '')
  }

  // For US measurements, use fractions
  const whole = Math.floor(num)
  const decimal = num - whole

  // Common fractions mapping
  const fractions: Record<string, string> = {
    '0.25': '¼',
    '0.33': '⅓',
    '0.333': '⅓',
    '0.5': '½',
    '0.66': '⅔',
    '0.666': '⅔',
    '0.67': '⅔',
    '0.75': '¾',
    '0.125': '⅛',
    '0.375': '⅜',
    '0.625': '⅝',
    '0.875': '⅞',
  }

  // Check common fractions
  for (const [key, symbol] of Object.entries(fractions)) {
    if (Math.abs(parseFloat(key) - decimal) < 0.01) {
      return whole > 0 ? `${whole}${symbol}` : symbol
    }
  }

  // If no match, return formatted decimal
  return num.toFixed(2).replace(/\.?0+$/, '')
}

interface RecipeCardProps {
  recipe: Recipe
  units: 'us' | 'metric'
  onUnitsChange: (units: 'us' | 'metric') => void
  onShare: () => void
  shareFeedback: boolean
  /**
   * Optional date key (YYYY-MM-DD) from the recipes payload.
   * Used to show "Today" badge if recipe is from today.
   */
  dateKey?: string
}

export function RecipeCard({
  recipe,
  units,
  onUnitsChange,
  onShare,
  shareFeedback,
  dateKey,
}: RecipeCardProps) {
  const baseIngredients = units === 'us' ? recipe.ingredients_us : recipe.ingredients_metric
  const basePortions = recipe.portions
  const [portions, setPortions] = useState(4)
  const [isScreenLocked, setIsScreenLocked] = useState(false)
  const [wakeLock, setWakeLock] = useState<WakeLockSentinel | null>(null)

  // Calculate scale factor based on desired portions vs base portions
  const scale = portions / basePortions
  const ingredients = baseIngredients.map((ing) => ({
    ...ing,
    quantity: ((q) => (Number.isNaN(q) ? ing.quantity : String(q * scale)))(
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
    <article className="rounded-t-lg border-x border-t border-border-subtle bg-card shadow-sm overflow-hidden lg:rounded-t-none lg:border lg:border-t-0 lg:mb-6 will-change-auto">
      <div className="flex flex-col lg:grid lg:grid-cols-[1fr_1.1fr] lg:gap-10">
        {/* Image - Mobile: 1st, Desktop: Left column */}
        <motion.div
          className="relative aspect-4/3 w-full overflow-hidden lg:order-1 lg:aspect-square lg:rounded-md lg:border lg:border-border-subtle lg:m-6 lg:mb-0"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
        >
          {recipe.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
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

        {/* Title, Description, Share - Mobile: 2nd-4th, Desktop: Right column top */}
        <div className="order-2 flex flex-col gap-4 px-4 pt-4 sm:px-6 sm:pt-6 lg:order-2 lg:px-0 lg:pr-6 lg:pt-6 lg:pb-4">
          <div className="flex items-start justify-between gap-3">
            <motion.h1
              className="font-serif text-2xl font-semibold leading-tight text-foreground sm:text-3xl lg:text-3xl"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
            >
              {recipe.title}
            </motion.h1>
            {dateKey && isToday(dateKey) && (
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.2 }}
                className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
              >
                Today
              </motion.span>
            )}
          </div>

          <motion.p
            className="text-sm leading-relaxed text-muted-foreground sm:text-base"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.15 }}
          >
            {recipe.description}
          </motion.p>

          <div className="flex flex-wrap gap-2">
            <Button
              onPress={onShare}
              className="group relative overflow-hidden rounded-lg border border-border-subtle bg-btn-secondary-bg px-4 py-2.5 text-sm font-medium text-btn-secondary-foreground outline-none ring-offset-2 ring-offset-background transition-all hover:bg-btn-secondary-hover hover:shadow-sm focus-visible:ring-2 focus-visible:ring-primary active:scale-95 sm:px-5"
            >
              <AnimatePresence mode="wait">
                <motion.span
                  key={shareFeedback ? 'copied' : 'share'}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center gap-1.5"
                >
                  {shareFeedback ? (
                    <CheckIcon className="size-4 text-muted-foreground shrink-0" />
                  ) : (
                    <ShareIcon className="size-4 text-muted-foreground shrink-0" />
                  )}
                  {shareFeedback ? 'Copied Link' : 'Share'}
                </motion.span>
              </AnimatePresence>
            </Button>
          </div>
        </div>

        {/* Ingredients - Mobile: 5th, Desktop: Left column */}
        <section
          className="order-3 flex flex-col gap-3 px-4 pb-4 sm:pb-6 pt-6 sm:px-6 lg:order-3 lg:pl-6 lg:pr-0 lg:pt-4"
          aria-labelledby="ingredients-heading"
        >
          <div className="flex  items-center justify-between gap-3">
            <h2
              id="ingredients-heading"
              className="font-serif text-xl font-semibold text-foreground sm:text-2xl"
            >
              Ingredients
            </h2>

            {/* Portions Control */}
            <NumberField
              value={portions}
              onChange={setPortions}
              minValue={1}
              maxValue={20}
              step={1}
              formatOptions={{ minimumFractionDigits: 0, maximumFractionDigits: 0 }}
              aria-label="Portion scaler"
              className="flex items-center gap-2"
            >
              <Group className="relative inline-flex items-center overflow-hidden rounded-full border border-border-subtle bg-muted/30 shadow-sm">
                <Button
                  slot="decrement"
                  className="h-8 px-2.5 text-foreground outline-none transition-all hover:bg-muted/50 focus-visible:bg-muted active:scale-95 sm:h-9 sm:px-3"
                >
                  <MinusIcon className="size-3.5 text-muted-foreground shrink-0 sm:size-4" />
                </Button>
                <div className="flex items-center gap-1.5 px-3 sm:px-3.5">
                  <Input
                    disabled
                    className="w-7 bg-transparent px-0 py-1 text-center text-sm font-semibold text-foreground outline-none sm:w-8"
                    suppressHydrationWarning
                  />
                  <span className="text-xs font-medium text-muted-foreground">portions</span>
                </div>
                <Button
                  slot="increment"
                  className="h-8 px-2.5 text-foreground outline-none transition-all hover:bg-muted/50 focus-visible:bg-muted active:scale-95 sm:h-9 sm:px-3"
                >
                  <PlusIcon className="size-3.5 text-muted-foreground shrink-0 sm:size-4" />
                </Button>
              </Group>
            </NumberField>
          </div>

          <AnimatePresence mode="wait">
            <motion.ul
              key={`${portions}-${units}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="list-none space-y-2.5 pt-2 lg:pt-5"
            >
              {ingredients.map((ingredient, index) => (
                <motion.li
                  key={ingredient?.name ? `${ingredient.name}-${index}` : index}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, delay: 0.02 * index, ease: [0.23, 1, 0.32, 1] }}
                  className="flex items-baseline gap-3 text-sm sm:text-base"
                >
                  <span className="flex items-baseline gap-1.5 shrink-0 min-w-[4.5rem] sm:min-w-[5rem]">
                    <span className="font-semibold tabular-nums text-primary">
                      {formatQuantity(ingredient.quantity, units === 'metric')}
                    </span>
                    <span className="text-xs text-muted-foreground">{ingredient.unit}</span>
                  </span>
                  <span className="min-w-0 flex-1 text-foreground capitalize leading-relaxed">
                    {ingredient?.name ?? ''}
                  </span>
                </motion.li>
              ))}
            </motion.ul>
          </AnimatePresence>
        </section>

        {/* Steps - Mobile: 6th, Desktop: Right column */}
        <section
          className="order-4 flex flex-col gap-3 px-4 pb-6 pt-6 sm:px-6 sm:pb-8 lg:order-4 lg:pl-0 lg:pr-6 lg:pt-3"
          aria-labelledby="steps-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <h2
              id="steps-heading"
              className="font-serif text-xl font-semibold text-foreground sm:text-2xl"
            >
              Steps
            </h2>
            <Button
              onPress={toggleWakeLock}
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-lg border px-3.5 py-2 text-xs font-medium outline-none ring-offset-2 ring-offset-background transition-all focus-visible:ring-2 focus-visible:ring-primary active:scale-95 sm:px-4 sm:py-2.5 sm:text-sm"
              style={{
                borderColor: isScreenLocked ? 'var(--color-primary)' : 'var(--color-border-subtle)',
                backgroundColor: isScreenLocked
                  ? 'var(--color-primary)'
                  : 'var(--color-btn-secondary-bg)',
                color: isScreenLocked
                  ? 'var(--color-primary-foreground)'
                  : 'var(--color-btn-secondary-foreground)',
              }}
            >
              {isScreenLocked ? (
                <Lightbulb className="size-4 text-primary-foreground fill-amber-400 shrink-0" />
              ) : (
                <LightbulbOff className="size-4 text-muted-foreground shrink-0" />
              )}
              <span>{isScreenLocked ? 'Screen On' : 'Keep screen on'}</span>
            </Button>
          </div>
          <ol role="list" className="space-y-5 py-2 sm:py-4">
            {recipe.steps.map((step, index) => (
              <motion.li
                key={`step-${index}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.05 * index, ease: [0.23, 1, 0.32, 1] }}
                className="flex gap-3 text-sm leading-relaxed text-foreground sm:gap-4 sm:text-base"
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
                className="absolute inset-0"
                style={{ backgroundColor: 'var(--color-primary)' }}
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
                  className="absolute inset-0"
                  style={{ backgroundColor: 'hsl(var(--muted) / 0.3)' }}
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
                className="absolute inset-0"
                style={{ backgroundColor: 'var(--color-primary)' }}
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
                  className="absolute inset-0"
                  style={{ backgroundColor: 'hsl(var(--muted) / 0.3)' }}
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
