import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { verifyCronSecret } from '@/lib/cron-auth'
import { isDemoMode } from '@/lib/demo-mode'
import { getDateKey, recipesExistForDate, uploadRecipes, uploadImage } from '@/lib/blob'
import { generateAllRecipes } from '@/lib/ai/generate-recipe'
import { generateAndOptimizeRecipeImage } from '@/lib/ai/generate-recipe-image'
import type { MealType, Variant } from '@/lib/types'
import { MEAL_TYPES, VARIANTS } from '@/lib/types'
import type { Recipe } from '@/lib/types'

export const maxDuration = 300

const REQUIRED_CRON_ENV = ['CRON_SECRET', 'BLOB_READ_WRITE_TOKEN', 'OPENAI_API_KEY'] as const

export async function GET(request: Request) {
  // The demo serves saved recipes only, so it never calls the models.
  if (isDemoMode()) {
    return NextResponse.json(
      { error: 'Recipe generation is disabled in demo mode' },
      { status: 404 }
    )
  }

  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const dateKey = getDateKey()
  if (await recipesExistForDate(dateKey)) {
    return NextResponse.json({
      ok: true,
      message: 'Recipes already exist for today',
      date: dateKey,
    })
  }

  // Generate all recipes in a single AI call
  let bulkRecipes
  try {
    bulkRecipes = await generateAllRecipes()
  } catch (err) {
    console.error('Failed to generate bulk recipes:', err)
    return NextResponse.json(
      {
        error: 'Bulk recipe generation failed',
        cause: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    )
  }

  // Map the bulk output to the structured format and generate images
  const recipes: Record<MealType, Record<Variant, Recipe>> = {} as Record<
    MealType,
    Record<Variant, Recipe>
  >

  for (const mealType of MEAL_TYPES) {
    recipes[mealType] = {} as Record<Variant, Recipe>
    for (const variant of VARIANTS) {
      const key = `${mealType}_${variant}` as keyof typeof bulkRecipes
      const recipeOutput = bulkRecipes[key]

      try {
        // Generate image for this recipe
        const imageBuffer = await generateAndOptimizeRecipeImage({
          title: recipeOutput.title,
          ingredients: recipeOutput.ingredients_us,
        })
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
        console.error(`Failed to generate image for ${mealType}/${variant}:`, err)
        return NextResponse.json(
          {
            error: 'Image generation failed',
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
  revalidatePath('/')
  return NextResponse.json({
    ok: true,
    message: 'Recipes generated and uploaded',
    date: dateKey,
  })
}
