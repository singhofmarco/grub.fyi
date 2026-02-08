import { timingSafeEqual } from 'crypto'
import { NextResponse } from 'next/server'
import { getDateKey, recipesExistForDate, uploadRecipes, uploadImage } from '@/lib/blob'
import { generateRecipe } from '@/lib/ai/generate-recipe'
import { generateAndOptimizeRecipeImage } from '@/lib/ai/generate-recipe-image'
import type { MealType, Variant } from '@/lib/types'
import { MEAL_TYPES, VARIANTS } from '@/lib/types'
import type { Recipe } from '@/lib/types'

export const maxDuration = 300

const REQUIRED_CRON_ENV = ['CRON_SECRET', 'BLOB_READ_WRITE_TOKEN', 'OPENAI_API_KEY'] as const

function verifyCronSecret(request: Request): boolean {
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  const secret = process.env.CRON_SECRET
  if (!secret || !token) return false
  if (token.length !== secret.length) return false
  const a = Buffer.from(token, 'utf8')
  const b = Buffer.from(secret, 'utf8')
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function GET(request: Request) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const missing = REQUIRED_CRON_ENV.filter((key) => !process.env[key])
  if (missing.length > 0) {
    return NextResponse.json(
      { error: 'Server misconfiguration', missingEnv: missing },
      { status: 500 }
    )
  }
  const dateKey = getDateKey()
  if (await recipesExistForDate(dateKey)) {
    return NextResponse.json({
      ok: true,
      message: 'Recipes already exist for today',
      date: dateKey,
    })
  }
  const recipes: Record<MealType, Record<Variant, Recipe>> = {} as Record<
    MealType,
    Record<Variant, Recipe>
  >
  for (const mealType of MEAL_TYPES) {
    recipes[mealType] = {} as Record<Variant, Recipe>
    for (const variant of VARIANTS) {
      try {
        const recipeOutput = await generateRecipe(mealType, variant)
        const imageBuffer = await generateAndOptimizeRecipeImage(recipeOutput.title)
        const imageUrl = await uploadImage(dateKey, mealType, variant, imageBuffer)
        const recipe: Recipe = {
          title: recipeOutput.title,
          description: recipeOutput.description,
          image_url: imageUrl,
          ingredients_us: recipeOutput.ingredients_us,
          ingredients_metric: recipeOutput.ingredients_metric,
          steps: recipeOutput.steps,
          portions: recipeOutput.portions,
        }
        recipes[mealType][variant] = recipe
      } catch (err) {
        console.error(`Failed to generate recipe ${mealType}/${variant}:`, err)
        return NextResponse.json(
          {
            error: 'Recipe generation failed',
            mealType,
            variant,
            cause: err instanceof Error ? err.message : String(err),
          },
          { status: 500 }
        )
      }
    }
  }
  try {
    await uploadRecipes({ date: dateKey, recipes })
  } catch (err) {
    console.error('Failed to upload recipes JSON:', err)
    return NextResponse.json(
      {
        error: 'Upload failed',
        cause: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    )
  }
  return NextResponse.json({
    ok: true,
    message: 'Recipes generated and uploaded',
    date: dateKey,
  })
}
