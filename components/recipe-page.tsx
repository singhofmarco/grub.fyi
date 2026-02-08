'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Tabs, TabList, Tab, TabPanel } from 'react-aria-components'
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
  default: 'Default',
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span id="variant-label" className="sr-only">
          Recipe type
        </span>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="variant-label">
          {VARIANTS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => handleVariantChange(v)}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
                variant === v
                  ? 'border-border bg-primary text-primary-foreground shadow-sm'
                  : 'border-border-subtle bg-[var(--color-btn-secondary-bg)] text-[var(--color-btn-secondary-foreground)] hover:border-border hover:bg-[var(--color-btn-secondary-hover)]'
              }`}
            >
              {VARIANT_LABELS[v]}
            </button>
          ))}
        </div>
      </div>
      <Tabs
        selectedKey={selectedMeal}
        onSelectionChange={handleMealChange}
        className="w-full"
        aria-label="Meal type"
      >
        <TabList className="recipe-tab-list flex gap-1 border-b border-border-subtle">
          {MEAL_TYPES.map((mealType) => (
            <Tab
              key={mealType}
              id={mealType}
              className="recipe-tab relative cursor-pointer px-4 py-3 text-sm font-medium text-muted-foreground outline-none transition-colors duration-200 hover:text-foreground data-[selected]:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              {MEAL_LABELS[mealType]}
            </Tab>
          ))}
        </TabList>
        {MEAL_TYPES.map((mealType) => (
          <TabPanel key={mealType} id={mealType} className="animate-recipe-tab pt-6">
            <RecipeCard
              recipe={payload.recipes[mealType][variant]}
              units={units}
              onUnitsChange={setUnits}
              onShare={copyUrl}
              shareFeedback={shareFeedback}
            />
          </TabPanel>
        ))}
      </Tabs>
    </div>
  )
}
