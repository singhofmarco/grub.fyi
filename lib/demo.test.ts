import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import path from 'path'
import { demoImagePath, getDemoRecipes, toDemoPayload } from './demo'
import { getRobots, isDemoMode } from './demo-mode'
import { MEAL_TYPES, VARIANTS } from './types'
import type { Recipe, RecipesPayload } from './types'

function recipe(title: string): Recipe {
  return {
    title,
    description: 'A recipe.',
    image_url: `https://blob.example/${title}.webp`,
    ingredients_us: [{ name: 'Flour', quantity: '1', unit: 'cup' }],
    ingredients_metric: [{ name: 'Flour', quantity: '120', unit: 'g' }],
    steps: ['Mix.'],
    portions: 2,
  }
}

function payload(): RecipesPayload {
  const recipes = Object.fromEntries(
    MEAL_TYPES.map((meal) => [
      meal,
      Object.fromEntries(VARIANTS.map((variant) => [variant, recipe(`${meal}-${variant}`)])),
    ])
  ) as unknown as RecipesPayload['recipes']
  return { date: '2026-02-22', recipes }
}

describe('toDemoPayload', () => {
  it('points every image at the local demo images and leaves the input unchanged', () => {
    const original = payload()
    const demo = toDemoPayload(original)

    for (const meal of MEAL_TYPES) {
      for (const variant of VARIANTS) {
        expect(demo.recipes[meal][variant].image_url).toBe(demoImagePath(meal, variant))
        expect(demo.recipes[meal][variant].title).toBe(`${meal}-${variant}`)
        expect(original.recipes[meal][variant].image_url).toMatch(/^https:\/\/blob\.example\//)
      }
    }
    expect(demo.date).toBe('2026-02-22')
  })
})

describe('getDemoRecipes', () => {
  let dir: string

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'grub-demo-'))
  })

  afterAll(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('reads a complete demo file', async () => {
    const file = path.join(dir, 'complete.json')
    await writeFile(file, JSON.stringify(toDemoPayload(payload())))
    const result = await getDemoRecipes(file)
    expect(result?.date).toBe('2026-02-22')
    expect(result?.recipes.dinner.vegan.image_url).toBe('/demo/images/dinner-vegan.webp')
  })

  it('returns null when the file is missing', async () => {
    expect(await getDemoRecipes(path.join(dir, 'missing.json'))).toBeNull()
  })

  it('returns null for invalid JSON or an incomplete day', async () => {
    const broken = path.join(dir, 'broken.json')
    await writeFile(broken, '{ not json')
    expect(await getDemoRecipes(broken)).toBeNull()

    const incomplete = payload() as unknown as { recipes: Record<string, unknown> }
    delete incomplete.recipes.snack
    const partial = path.join(dir, 'partial.json')
    await writeFile(partial, JSON.stringify(incomplete))
    expect(await getDemoRecipes(partial)).toBeNull()
  })
})

describe('isDemoMode', () => {
  const original = process.env.NEXT_PUBLIC_DEMO_MODE

  afterAll(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_DEMO_MODE
    else process.env.NEXT_PUBLIC_DEMO_MODE = original
  })

  it('is on only when NEXT_PUBLIC_DEMO_MODE is "true"', () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = 'true'
    expect(isDemoMode()).toBe(true)
    process.env.NEXT_PUBLIC_DEMO_MODE = '1'
    expect(isDemoMode()).toBe(false)
    delete process.env.NEXT_PUBLIC_DEMO_MODE
    expect(isDemoMode()).toBe(false)
  })
})

describe('getRobots', () => {
  const original = process.env.NEXT_PUBLIC_DEMO_MODE

  afterAll(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_DEMO_MODE
    else process.env.NEXT_PUBLIC_DEMO_MODE = original
  })

  it('blocks indexing in demo mode and allows it otherwise', () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = 'true'
    expect(getRobots()).toEqual({ index: false, follow: false })
    delete process.env.NEXT_PUBLIC_DEMO_MODE
    expect(getRobots()).toEqual({ index: true, follow: true })
  })
})
