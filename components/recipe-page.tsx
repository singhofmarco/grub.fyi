'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Tabs,
  TabList,
  Tab,
  TabPanel,
  Select,
  Label,
  Button,
  SelectValue,
  Popover,
  ListBox,
  ListBoxItem,
} from 'react-aria-components'
import { motion, AnimatePresence } from 'framer-motion'
import type { MealType, Variant } from '@/lib/types'
import type { RecipesPayload } from '@/lib/types'
import { MEAL_TYPES, VARIANTS } from '@/lib/types'
import { RecipeCard } from './recipe-card'
import { ChevronDownIcon } from 'lucide-react'

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
}

const VARIANT_LABELS: Record<Variant, string> = {
  default: 'Classic',
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
}

const VARIANT_DESCRIPTIONS: Record<Variant, string> = {
  default: 'Traditional recipes with all ingredients',
  vegetarian: 'Plant-based with dairy & eggs',
  vegan: 'Purely plant-based goodness',
}

function getDefaultMealFromLocalTime(): MealType {
  const hour = new Date().getHours()
  if (hour >= 5 && hour < 11) return 'breakfast'
  if (hour >= 11 && hour < 15) return 'lunch'
  if (hour >= 15 && hour < 21) return 'dinner'
  return 'snack'
}

function parseMealFromUrl(value: string | null): MealType | null {
  if (value && MEAL_TYPES.includes(value as MealType)) return value as MealType
  return null
}

function parseVariantFromUrl(value: string | null): Variant | null {
  if (value && VARIANTS.includes(value as Variant)) return value as Variant
  return null
}

interface RecipePageProps {
  payload: RecipesPayload
}

export function RecipePage({ payload }: RecipePageProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const mealFromUrl = parseMealFromUrl(searchParams.get('meal'))
  const variantFromUrl = parseVariantFromUrl(searchParams.get('variant'))

  const [variant, setVariant] = useState<Variant>(() => variantFromUrl ?? 'default')
  const [units, setUnits] = useState<'us' | 'metric'>('us')
  const [shareFeedback, setShareFeedback] = useState(false)
  const [selectedMeal, setSelectedMeal] = useState<MealType>(
    () => mealFromUrl ?? getDefaultMealFromLocalTime()
  )

  useEffect(() => {
    if (searchParams.get('meal') === null && searchParams.get('variant') === null) {
      const meal = getDefaultMealFromLocalTime()
      router.replace(`?meal=${meal}&variant=default`, { scroll: false })
    }
  }, [router, searchParams])

  const copyUrl = useCallback(() => {
    const url = typeof window !== 'undefined' ? window.location.href : ''
    void navigator.clipboard.writeText(url).then(() => {
      setShareFeedback(true)
      setTimeout(() => setShareFeedback(false), 2000)
    })
  }, [])

  const updateUrl = useCallback(
    (meal: MealType, v: Variant) => {
      const params = new URLSearchParams()
      params.set('meal', meal)
      params.set('variant', v)
      router.replace(`?${params.toString()}`, { scroll: false })
    },
    [router]
  )

  const handleVariantChange = useCallback(
    (v: Variant) => {
      setVariant(v)
      updateUrl(selectedMeal, v)
    },
    [selectedMeal, updateUrl]
  )

  const handleMealChange = useCallback(
    (key: React.Key) => {
      const meal = key as MealType
      setSelectedMeal(meal)
      updateUrl(meal, variant)
    },
    [variant, updateUrl]
  )

  const tabRefs = useRef<Record<MealType, HTMLElement | null>>({
    breakfast: null,
    lunch: null,
    dinner: null,
    snack: null,
  })

  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 })
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null)
  const [showMobileIndicator, setShowMobileIndicator] = useState(false)
  const mobileContentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const selectedTab = tabRefs.current[selectedMeal]
    if (selectedTab) {
      setIndicatorStyle({
        left: selectedTab.offsetLeft,
        width: selectedTab.offsetWidth,
      })
    }
  }, [selectedMeal])

  useEffect(() => {
    const handleScroll = () => {
      if (mobileContentRef.current) {
        const rect = mobileContentRef.current.getBoundingClientRect()
        // Show indicator when recipe card starts going off screen (top is above viewport)
        setShowMobileIndicator(rect.top < 100)
      }
    }

    handleScroll() // Check initial state
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleSwipe = useCallback(
    (direction: 'left' | 'right') => {
      const currentIndex = MEAL_TYPES.indexOf(selectedMeal)
      let nextIndex: number

      if (direction === 'left') {
        // Swipe left = next meal
        nextIndex = (currentIndex + 1) % MEAL_TYPES.length
      } else {
        // Swipe right = previous meal
        nextIndex = (currentIndex - 1 + MEAL_TYPES.length) % MEAL_TYPES.length
      }

      const nextMeal = MEAL_TYPES[nextIndex]
      setSelectedMeal(nextMeal)
      updateUrl(nextMeal, variant)
    },
    [selectedMeal, variant, updateUrl]
  )

  return (
    <div className="mx-auto max-w-4xl">
      {/* Recipe Type Selector */}
      <div className="px-4 pt-4 pb-5 sm:px-6 sm:pt-6 sm:pb-6">
        <h2 className="mb-3 font-serif text-base font-medium text-foreground/80 sm:mb-4 sm:text-lg">
          Choose Your Style
        </h2>
        <div
          className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:gap-3"
          role="group"
          aria-label="Recipe type"
        >
          {VARIANTS.map((v) => (
            <motion.button
              key={v}
              type="button"
              onClick={() => handleVariantChange(v)}
              className="group relative overflow-hidden rounded-xl border px-4 py-3 text-left outline-none ring-offset-2 ring-offset-background transition-shadow focus-visible:ring-2 focus-visible:ring-primary sm:px-5 sm:py-3"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              aria-pressed={variant === v}
            >
              <motion.div
                className="absolute inset-0"
                style={{ backgroundColor: 'var(--color-primary)' }}
                initial={false}
                animate={{
                  opacity: variant === v ? 1 : 0,
                }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
              />
              <div className="relative z-10">
                <div
                  className={`font-serif text-base font-medium transition-colors sm:text-base ${
                    variant === v
                      ? 'text-primary-foreground'
                      : 'text-foreground group-hover:text-primary'
                  }`}
                >
                  {VARIANT_LABELS[v]}
                </div>
                <div
                  className={`mt-1 text-xs leading-snug transition-colors sm:text-xs ${
                    variant === v
                      ? 'text-primary-foreground/90'
                      : 'text-muted-foreground group-hover:text-foreground/70'
                  }`}
                >
                  {VARIANT_DESCRIPTIONS[v]}
                </div>
              </div>
              {variant !== v && (
                <motion.div
                  className="absolute inset-0"
                  style={{ backgroundColor: 'hsl(var(--muted) / 0.3)' }}
                  initial={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                />
              )}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Mobile Meal Selector */}
      <div className="px-4 sm:px-6 lg:hidden">
        <Select
          selectedKey={selectedMeal}
          onSelectionChange={(key) => {
            if (key) handleMealChange(key)
          }}
          aria-label="Select meal type"
        >
          <Label className="mb-2 block font-serif text-base font-medium text-foreground/80">
            Meal Type
          </Label>
          <Button className="group relative flex w-full items-center justify-between gap-2 rounded-lg border border-border-subtle bg-card px-4 py-3 text-left font-serif text-base font-medium text-foreground shadow-sm outline-none ring-offset-2 ring-offset-background transition-all hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary">
            <SelectValue />
            <ChevronDownIcon className="size-4 text-muted-foreground shrink-0" />
          </Button>
          <Popover className="w-[--trigger-width] overflow-hidden rounded-lg border border-border-subtle bg-card shadow-lg">
            <ListBox className="max-h-80 overflow-auto p-1 outline-none">
              {MEAL_TYPES.map((mealType) => (
                <ListBoxItem
                  key={mealType}
                  id={mealType}
                  textValue={MEAL_LABELS[mealType]}
                  className="cursor-pointer rounded-md px-4 py-3 font-serif text-base text-foreground outline-none transition-colors hover:bg-muted selected:bg-primary selected:text-primary-foreground focus-visible:bg-muted"
                >
                  {MEAL_LABELS[mealType]}
                </ListBoxItem>
              ))}
            </ListBox>
          </Popover>
        </Select>
      </div>

      {/* Desktop Tabs - Integrated with Card */}
      <Tabs
        selectedKey={selectedMeal}
        onSelectionChange={handleMealChange}
        className="hidden w-full lg:block"
        aria-label="Meal type"
      >
        <div className="px-4 sm:px-6">
          <div className="relative overflow-visible rounded-t-lg border border-b-0 border-border-subtle bg-card shadow-sm">
            <TabList className="relative flex">
              {MEAL_TYPES.map((mealType) => (
                <Tab
                  key={mealType}
                  id={mealType}
                  ref={(el) => {
                    tabRefs.current[mealType] = el
                  }}
                  className="relative z-10 flex-1 cursor-pointer px-6 py-4 text-center font-serif text-sm font-medium text-muted-foreground outline-none ring-offset-2 ring-offset-background transition-colors first:rounded-tl-lg last:rounded-tr-lg hover:text-foreground selected:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="relative z-10">{MEAL_LABELS[mealType]}</span>
                </Tab>
              ))}
            </TabList>

            {/* Tab indicator */}
            <motion.div
              className="absolute bottom-0 left-0 h-0.5"
              style={{ backgroundColor: 'var(--color-primary)' }}
              initial={false}
              animate={{
                left: indicatorStyle.left,
                width: indicatorStyle.width,
              }}
              transition={{
                type: 'spring',
                stiffness: 380,
                damping: 35,
              }}
            />
          </div>
        </div>

        {MEAL_TYPES.map((mealType) => (
          <TabPanel
            key={mealType}
            id={mealType}
            className="overflow-visible px-4 focus:outline-none sm:px-6"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${mealType}-${variant}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{
                  duration: 0.25,
                  ease: [0.23, 1, 0.32, 1],
                }}
              >
                <RecipeCard
                  recipe={payload.recipes[mealType][variant]}
                  units={units}
                  onUnitsChange={setUnits}
                  onShare={copyUrl}
                  shareFeedback={shareFeedback}
                />
              </motion.div>
            </AnimatePresence>
          </TabPanel>
        ))}
      </Tabs>

      {/* Mobile Content */}
      <div className="lg:hidden">
        <div ref={mobileContentRef} className="px-4 pt-4 sm:px-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedMeal}-${variant}`}
              initial={{
                opacity: 0,
                x: swipeDirection === 'left' ? 50 : swipeDirection === 'right' ? -50 : 0,
                y: swipeDirection ? 0 : 8,
              }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{
                opacity: 0,
                x: swipeDirection === 'left' ? -50 : swipeDirection === 'right' ? 50 : 0,
                y: swipeDirection ? 0 : -8,
              }}
              transition={{
                duration: 0.25,
                ease: [0.23, 1, 0.32, 1],
              }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => {
                const threshold = 50
                const velocity = info.velocity.x

                if (Math.abs(velocity) > 500 || Math.abs(info.offset.x) > threshold) {
                  const direction = info.offset.x > 0 ? 'right' : 'left'
                  setSwipeDirection(direction)
                  handleSwipe(direction)
                }
              }}
              className="touch-pan-y cursor-grab active:cursor-grabbing"
            >
              <RecipeCard
                recipe={payload.recipes[selectedMeal][variant]}
                units={units}
                onUnitsChange={setUnits}
                onShare={copyUrl}
                shareFeedback={shareFeedback}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Swipe Indicator Dots - Always visible, positioned differently based on scroll */}
        <AnimatePresence mode="wait">
          {!showMobileIndicator ? (
            // Connected to card when not scrolled
            <motion.div
              key="static-indicator"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="px-4 sm:px-6"
            >
              <div className="rounded-b-lg border-x border-b border-border-subtle bg-card">
                <div className="flex items-center justify-center gap-3 px-4 py-4 sm:px-6">
                  {MEAL_TYPES.map((mealType) => (
                    <button
                      key={mealType}
                      type="button"
                      onClick={() => {
                        setSelectedMeal(mealType)
                        updateUrl(mealType, variant)
                      }}
                      className="group flex items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-full px-2.5 py-1.5 transition-colors hover:bg-muted/50"
                      aria-label={`Switch to ${MEAL_LABELS[mealType]}`}
                    >
                      <motion.div
                        className="h-1.5 rounded-full transition-colors"
                        animate={{
                          width: selectedMeal === mealType ? 6 : 6,
                          backgroundColor:
                            selectedMeal === mealType
                              ? 'var(--color-primary)'
                              : 'var(--color-border-subtle)',
                        }}
                        transition={{
                          type: 'spring',
                          stiffness: 400,
                          damping: 30,
                        }}
                      />
                      <span
                        className={`text-xs font-medium transition-colors ${
                          selectedMeal === mealType ? 'text-primary' : 'text-muted-foreground'
                        }`}
                      >
                        {MEAL_LABELS[mealType]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            // Sticky overlay when scrolled
            <motion.div
              key="overlay-indicator"
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 30,
              }}
              className="sticky bottom-0 z-30 border-t border-border-subtle bg-background/95 backdrop-blur-sm shadow-[0_-4px_6px_-1px_rgb(0_0_0_/0.05)]"
            >
              <div className="flex items-center justify-center gap-3 px-4 py-4 sm:px-6">
                {MEAL_TYPES.map((mealType) => (
                  <button
                    key={mealType}
                    type="button"
                    onClick={() => {
                      setSelectedMeal(mealType)
                      updateUrl(mealType, variant)
                    }}
                    className="group flex items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-full px-2.5 py-1.5 transition-colors hover:bg-muted/50"
                    aria-label={`Switch to ${MEAL_LABELS[mealType]}`}
                  >
                    <motion.div
                      className="h-1.5 rounded-full transition-colors"
                      animate={{
                        width: selectedMeal === mealType ? 6 : 6,
                        backgroundColor:
                          selectedMeal === mealType
                            ? 'var(--color-primary)'
                            : 'var(--color-border-subtle)',
                      }}
                      transition={{
                        type: 'spring',
                        stiffness: 400,
                        damping: 30,
                      }}
                    />
                    <span
                      className={`text-xs font-medium transition-colors ${
                        selectedMeal === mealType ? 'text-primary' : 'text-muted-foreground'
                      }`}
                    >
                      {MEAL_LABELS[mealType]}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
