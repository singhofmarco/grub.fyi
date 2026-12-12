import { readFile } from 'fs/promises'
import path from 'path'
import { MEAL_TYPES, VARIANTS } from './types'
import type { MealType, RecipesPayload, Variant } from './types'

/** Where the demo data lives: recipes.json plus images/<meal>-<variant>.webp. */
export const DEMO_DIR = path.join(process.cwd(), 'public', 'demo')
export const DEMO_RECIPES_FILE = path.join(DEMO_DIR, 'recipes.json')

/** Public URL path of a demo image, served from public/demo/images. */
export function demoImagePath(mealType: MealType, variant: Variant): string {
  return `/demo/images/${mealType}-${variant}.webp`
}

/** Returns a copy of the payload whose image URLs point at the local demo images. */
export function toDemoPayload(payload: RecipesPayload): RecipesPayload {
  const recipes = structuredClone(payload.recipes)
  for (const mealType of MEAL_TYPES) {
    for (const variant of VARIANTS) {
      recipes[mealType][variant].image_url = demoImagePath(mealType, variant)
    }
  }
  return { date: payload.date, recipes }
}

function isRecipesPayload(value: unknown): value is RecipesPayload {
  if (typeof value !== 'object' || value === null) return false
  const { date, recipes } = value as Partial<RecipesPayload>
  if (typeof date !== 'string' || typeof recipes !== 'object' || recipes === null) return false
  return MEAL_TYPES.every((meal) =>
    VARIANTS.every((variant) => typeof recipes[meal]?.[variant]?.title === 'string')
  )
}

/**
 * Reads the saved demo day. Returns null if the file is missing or incomplete,
 * so the page can show an empty state instead of failing.
 */
export async function getDemoRecipes(
  file: string = DEMO_RECIPES_FILE
): Promise<RecipesPayload | null> {
  try {
    const data: unknown = JSON.parse(await readFile(file, 'utf-8'))
    return isRecipesPayload(data) ? data : null
  } catch {
    return null
  }
}
