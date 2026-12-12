/**
 * Saves one day of recipes to public/demo, which demo mode serves.
 *
 *   pnpm demo:export 2026-02-22   Copy a day generated earlier from Vercel Blob
 *                                 (needs BLOB_READ_WRITE_TOKEN)
 *   pnpm demo:generate            Generate a new day with OpenAI (needs OPENAI_API_KEY)
 *
 * Both read .env.local if it exists. Files are written to a temporary folder first
 * and swapped in at the end, so a failed run leaves the existing demo untouched.
 */
import { mkdir, rename, rm, writeFile } from 'fs/promises'
import path from 'path'
import { list } from '@vercel/blob'
import { generateAllRecipes } from '@/lib/ai/generate-recipe'
import { generateAndOptimizeRecipeImage } from '@/lib/ai/generate-recipe-image'
import { getDateKey } from '@/lib/blob'
import { DEMO_DIR, demoImagePath, toDemoPayload } from '@/lib/demo'
import { MEAL_TYPES, VARIANTS } from '@/lib/types'
import type { MealType, Recipe, RecipesPayload, Variant } from '@/lib/types'

const TMP_DIR = `${DEMO_DIR}.tmp`

function requireEnv(name: string): void {
  if (!process.env[name]) {
    throw new Error(`${name} is not set. Add it to .env.local or the environment.`)
  }
}

async function writeImage(mealType: MealType, variant: Variant, image: Buffer): Promise<void> {
  const file = path.join(TMP_DIR, demoImagePath(mealType, variant).replace(/^\/demo\//, ''))
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, image)
  console.log(`  ${mealType}/${variant} (${Math.round(image.length / 1024)} KB)`)
}

async function exportFromBlob(date: string): Promise<RecipesPayload> {
  requireEnv('BLOB_READ_WRITE_TOKEN')
  const pathname = `recipes-${date}.json`
  const { blobs } = await list({ prefix: `recipes-${date}` })
  const blob = blobs.find((b) => b.pathname === pathname)
  if (!blob) throw new Error(`No ${pathname} in Blob storage.`)

  const payload = (await (await fetch(blob.url)).json()) as RecipesPayload
  console.log(`Downloading images for ${date}:`)
  for (const mealType of MEAL_TYPES) {
    for (const variant of VARIANTS) {
      const response = await fetch(payload.recipes[mealType][variant].image_url)
      if (!response.ok) {
        throw new Error(`Image for ${mealType}/${variant} failed: HTTP ${response.status}`)
      }
      await writeImage(mealType, variant, Buffer.from(await response.arrayBuffer()))
    }
  }
  return payload
}

async function generateNew(): Promise<RecipesPayload> {
  requireEnv('OPENAI_API_KEY')
  const date = getDateKey()
  console.log('Generating recipes...')
  const bulk = await generateAllRecipes()

  console.log('Generating images:')
  const recipes = {} as RecipesPayload['recipes']
  for (const mealType of MEAL_TYPES) {
    recipes[mealType] = {} as Record<Variant, Recipe>
    for (const variant of VARIANTS) {
      const output = bulk[`${mealType}_${variant}`]
      const image = await generateAndOptimizeRecipeImage({
        title: output.title,
        ingredients: output.ingredients_us,
      })
      await writeImage(mealType, variant, image)
      recipes[mealType][variant] = {
        title: output.title,
        description: output.description,
        image_url: '',
        ingredients_us: output.ingredients_us,
        ingredients_metric: output.ingredients_metric,
        steps: output.steps,
        portions: output.portions,
      }
    }
  }
  return { date, recipes }
}

async function main(): Promise<void> {
  const [command, date] = process.argv.slice(2)
  if (command === 'export' && !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
    throw new Error('Usage: pnpm demo:export YYYY-MM-DD')
  }
  if (command !== 'export' && command !== 'generate') {
    throw new Error('Usage: pnpm demo:export YYYY-MM-DD | pnpm demo:generate')
  }

  await rm(TMP_DIR, { recursive: true, force: true })
  try {
    const payload = command === 'export' ? await exportFromBlob(date!) : await generateNew()
    await writeFile(
      path.join(TMP_DIR, 'recipes.json'),
      `${JSON.stringify(toDemoPayload(payload), null, 2)}\n`
    )
    await rm(DEMO_DIR, { recursive: true, force: true })
    await rename(TMP_DIR, DEMO_DIR)
    console.log(`Saved recipes from ${payload.date} to public/demo.`)
  } catch (error) {
    await rm(TMP_DIR, { recursive: true, force: true })
    throw error
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
