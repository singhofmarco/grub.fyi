import { describe, it, expect } from 'vitest'
import { getRecipePrompt, recipeOutputSchema } from './recipe-schema'
import type { MealType, Variant } from '../types'

describe('getRecipePrompt', () => {
  const mealTypes: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']
  const variants: Variant[] = ['default', 'vegetarian', 'vegan']

  it.each(mealTypes)('includes the meal type "%s" in the prompt', (mealType) => {
    const prompt = getRecipePrompt(mealType, 'default')
    expect(prompt).toContain(mealType)
    expect(prompt).toMatch(/Generate a single .* recipe\./)
  })

  it.each(variants)('includes variant-specific instruction for "%s"', (variant) => {
    const prompt = getRecipePrompt('breakfast', variant)
    if (variant === 'default') {
      expect(prompt).toContain('any ingredients (meat, fish, dairy')
    }
    if (variant === 'vegetarian') {
      expect(prompt).toContain('vegetarian')
      expect(prompt).toContain('no meat, poultry, or fish')
    }
    if (variant === 'vegan') {
      expect(prompt).toContain('vegan')
      expect(prompt).toContain('no meat, poultry, fish, eggs, dairy, or honey')
    }
  })

  it('includes US and metric measurement requirement', () => {
    const prompt = getRecipePrompt('lunch', 'default')
    expect(prompt).toContain('US measurements')
    expect(prompt).toContain('metric')
  })

  it('includes step count and description requirements', () => {
    const prompt = getRecipePrompt('dinner', 'vegetarian')
    expect(prompt).toContain('4-8 clear steps')
    expect(prompt).toContain('title')
    expect(prompt).toContain('description')
  })
})

describe('recipeOutputSchema', () => {
  const validRecipe = {
    title: 'Scrambled Eggs',
    description: 'Fluffy eggs with a touch of butter.',
    ingredients_us: [{ name: 'Eggs', quantity: '4', unit: 'large' }],
    ingredients_metric: [{ name: 'Eggs', quantity: '4', unit: 'large' }],
    steps: ['Beat eggs.', 'Cook in butter over low heat.', 'Season and serve.'],
    portions: 2,
  }

  it('parses a valid recipe', () => {
    const result = recipeOutputSchema.safeParse(validRecipe)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.title).toBe('Scrambled Eggs')
      expect(result.data.portions).toBe(2)
      expect(result.data.ingredients_us).toHaveLength(1)
      expect(result.data.steps).toHaveLength(3)
    }
  })

  it('rejects portions less than 1', () => {
    const result = recipeOutputSchema.safeParse({ ...validRecipe, portions: 0 })
    expect(result.success).toBe(false)
  })

  it('rejects non-integer portions', () => {
    const result = recipeOutputSchema.safeParse({ ...validRecipe, portions: 2.5 })
    expect(result.success).toBe(false)
  })

  it('rejects missing title', () => {
    const { title: _, ...rest } = validRecipe
    const result = recipeOutputSchema.safeParse(rest)
    expect(result.success).toBe(false)
  })

  it('rejects invalid ingredient shape (missing unit)', () => {
    const invalid = {
      ...validRecipe,
      ingredients_us: [{ name: 'Eggs', quantity: '4' }],
      ingredients_metric: [{ name: 'Eggs', quantity: '4' }],
    }
    const result = recipeOutputSchema.safeParse(invalid)
    expect(result.success).toBe(false)
  })
})
