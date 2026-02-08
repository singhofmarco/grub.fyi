'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Tabs, TabList, Tab, TabPanel } from 'react-aria-components'
import { motion, AnimatePresence } from 'framer-motion'
import type { MealType, Variant } from '@/lib/types'
import type { RecipesPayload } from '@/lib/types'
import { MEAL_TYPES, VARIANTS } from '@/lib/types'
import { RecipeCard } from './recipe-card'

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

  useEffect(() => {
    const selectedTab = tabRefs.current[selectedMeal]
    if (selectedTab) {
      setIndicatorStyle({
        left: selectedTab.offsetLeft,
        width: selectedTab.offsetWidth,
      })
    }
  }, [selectedMeal])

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
                className="absolute inset-0 bg-primary"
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
                  className="absolute inset-0 bg-muted/30"
                  initial={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                />
              )}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Meal Tabs */}
      <Tabs
        selectedKey={selectedMeal}
        onSelectionChange={handleMealChange}
        className="w-full"
        aria-label="Meal type"
      >
        <div className="px-4 sm:px-6 lg:mb-6 sticky top-14 z-20 bg-background/95 backdrop-blur-sm border-b border-border-subtle  shadow-sm lg:relative lg:top-0 lg:border-b-0 lg:bg-transparent lg:backdrop-blur-none lg:shadow-none">
          <div className="relative ">
            <TabList className="relative flex gap-1 sm:gap-2 py-2 lg:py-0">
              {MEAL_TYPES.map((mealType) => (
                <Tab
                  key={mealType}
                  id={mealType}
                  ref={(el) => {
                    tabRefs.current[mealType] = el
                  }}
                  className="relative z-10 flex-1 cursor-pointer rounded-t-lg px-3 py-3 text-center font-serif text-sm font-medium text-muted-foreground outline-none ring-offset-2 ring-offset-background transition-colors hover:text-foreground data-[selected]:text-foreground focus-visible:ring-2 focus-visible:ring-primary sm:flex-none sm:px-6 sm:py-3 sm:text-sm"
                >
                  <span className="relative z-10">{MEAL_LABELS[mealType]}</span>
                </Tab>
              ))}
            </TabList>

            {/* Animated Tab Indicator */}
            <motion.div
              className="absolute bottom-0 h-0.5 rounded-full bg-primary shadow-[0_0_8px_rgba(217,119,6,0.3)]"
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

            {/* Tab Background */}
            <motion.div
              className="absolute top-2 h-[calc(100%-8px)] rounded-t-lg bg-muted/40 lg:top-0 lg:h-full"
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

            <div className="absolute bottom-0 left-0 right-0 h-px bg-border-subtle lg:block" />
          </div>
        </div>

        {MEAL_TYPES.map((mealType) => (
          <TabPanel
            key={mealType}
            id={mealType}
            className="focus:outline-none sm:px-6 pt-4 lg:pt-0 lg:mb-6"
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
    </div>
  )
}
