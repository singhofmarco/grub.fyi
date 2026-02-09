'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Tabs, TabList, Tab, TabPanel, SelectionIndicator } from 'react-aria-components'
import { motion, AnimatePresence } from 'framer-motion'
import type { MealType, Variant } from '@/lib/types'
import type { RecipesPayload } from '@/lib/types'
import { MEAL_TYPES, VARIANTS } from '@/lib/types'
import { RecipeCard } from './recipe-card'
import { Header } from './header'
import { HeroSection } from './hero-section'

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

// Shared variant selector component
interface VariantSelectorProps {
  variant: Variant
  onVariantChange: (v: Variant) => void
}

function VariantSelector({ variant, onVariantChange }: VariantSelectorProps) {
  return (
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
            onClick={() => onVariantChange(v)}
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
  )
}

// Shared animated recipe content component
interface AnimatedRecipeContentProps {
  mealType: MealType
  variant: Variant
  recipe: any
  units: 'us' | 'metric'
  onUnitsChange: (units: 'us' | 'metric') => void
  onShare: () => void
  shareFeedback: boolean
  dateKey?: string
}

function AnimatedRecipeContent({
  mealType,
  variant,
  recipe,
  units,
  onUnitsChange,
  onShare,
  shareFeedback,
  dateKey,
}: AnimatedRecipeContentProps) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${mealType}-${variant}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{
          duration: 0.2,
          ease: [0.23, 1, 0.32, 1],
        }}
        style={{ willChange: 'opacity' }}
      >
        <RecipeCard
          recipe={recipe}
          units={units}
          onUnitsChange={onUnitsChange}
          onShare={onShare}
          shareFeedback={shareFeedback}
          dateKey={dateKey}
        />
      </motion.div>
    </AnimatePresence>
  )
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

  return (
    <>
      {/* Mobile Layout */}
      <div className="lg:hidden">
        <Tabs
          selectedKey={selectedMeal}
          onSelectionChange={handleMealChange}
          aria-label="Meal type"
        >
          {/* Header with integrated tabs */}
          <Header
            mobileTabBar={
              <div className="px-4 py-3 sm:px-6 sm:py-3.5">
                <div className="relative">
                  <TabList className="relative flex rounded-xl bg-muted/80 dark:bg-background p-1">
                    {MEAL_TYPES.map((mealType) => (
                      <Tab
                        key={mealType}
                        id={mealType}
                        className="group relative z-10 flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-center text-sm font-medium text-muted-foreground outline-none transition-colors data-selected:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      >
                        <span className="relative z-10">{MEAL_LABELS[mealType]}</span>
                        <SelectionIndicator className="absolute inset-0 rounded-lg bg-card shadow-sm ring-1 ring-border-subtle motion-safe:transition-[translate,width]" />
                      </Tab>
                    ))}
                  </TabList>
                </div>
              </div>
            }
          />
          <HeroSection dateKey={payload.date} />

          {/* Variant Selector */}
          <VariantSelector variant={variant} onVariantChange={handleVariantChange} />

          {/* Mobile tab panels */}
          {MEAL_TYPES.map((mealType) => (
            <TabPanel key={mealType} id={mealType} className="px-4 pt-4 focus:outline-none sm:px-6">
              <AnimatedRecipeContent
                mealType={mealType}
                variant={variant}
                recipe={payload.recipes[mealType][variant]}
                units={units}
                onUnitsChange={setUnits}
                onShare={copyUrl}
                shareFeedback={shareFeedback}
                dateKey={payload.date}
              />
            </TabPanel>
          ))}
        </Tabs>
      </div>

      {/* Desktop Layout */}
      <div className="hidden lg:block">
        <Header />
        <div className="mx-auto max-w-4xl">
          <HeroSection dateKey={payload.date} />
          {/* Variant Selector */}
          <VariantSelector variant={variant} onVariantChange={handleVariantChange} />

          {/* Desktop Tabs - Integrated with Card */}
          <Tabs
            selectedKey={selectedMeal}
            onSelectionChange={handleMealChange}
            className="w-full"
            aria-label="Meal type"
          >
            <div className="px-4 sm:px-6">
              <div className="relative overflow-visible rounded-t-lg border border-b-0 border-border-subtle bg-card shadow-sm will-change-auto">
                <TabList className="relative flex">
                  {MEAL_TYPES.map((mealType) => (
                    <Tab
                      key={mealType}
                      id={mealType}
                      className="relative flex-1 cursor-pointer px-6 py-4 text-center font-serif text-sm font-medium text-muted-foreground outline-none ring-offset-2 ring-offset-background transition-colors first:rounded-tl-lg last:rounded-tr-lg hover:text-foreground data-selected:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <SelectionIndicator className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary motion-safe:transition-[translate,width]" />
                      <span className="">{MEAL_LABELS[mealType]}</span>
                    </Tab>
                  ))}
                </TabList>
              </div>
            </div>

            <div className="relative px-4 sm:px-6">
              {MEAL_TYPES.map((mealType) => (
                <TabPanel
                  key={mealType}
                  id={mealType}
                  className="overflow-visible pt-4 lg:pt-0 focus:outline-none"
                >
                  <AnimatedRecipeContent
                    mealType={mealType}
                    variant={variant}
                    recipe={payload.recipes[mealType][variant]}
                    units={units}
                    onUnitsChange={setUnits}
                    onShare={copyUrl}
                    shareFeedback={shareFeedback}
                  />
                </TabPanel>
              ))}
            </div>
          </Tabs>
        </div>
      </div>
    </>
  )
}
