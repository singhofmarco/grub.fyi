import { describe, it, expect } from 'vitest'
import {
  getRecipePrompt,
  getBulkRecipesPrompt,
  recipeOutputSchema,
  bulkRecipesOutputSchema,
} from './recipe-schema'
import type { MealType, Variant } from '../types'
import { MEAL_TYPES, VARIANTS } from '../types'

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

describe('getBulkRecipesPrompt', () => {
  it('returns a complete prompt string', () => {
    const prompt = getBulkRecipesPrompt()
    expect(prompt).toBeTruthy()
    expect(typeof prompt).toBe('string')
    expect(prompt.length).toBeGreaterThan(0)
  })

  it('includes variety requirements', () => {
    const prompt = getBulkRecipesPrompt()
    expect(prompt).toContain('maximum diversity')
    expect(prompt).toContain('variety')
    expect(prompt).toContain('repeat')
  })

  it('includes dietary variant requirements', () => {
    const prompt = getBulkRecipesPrompt()
    expect(prompt).toContain('Default')
    expect(prompt).toContain('Vegetarian')
    expect(prompt).toContain('Vegan')
    expect(prompt).toContain('No meat, poultry, or fish')
    expect(prompt).toContain('No meat, poultry, fish, eggs, dairy, or honey')
  })

  it('specifies 4 portions requirement', () => {
    const prompt = getBulkRecipesPrompt()
    expect(prompt).toContain('4 portions')
    expect(prompt).toContain('4 servings')
  })

  it('includes US and metric measurement requirements', () => {
    const prompt = getBulkRecipesPrompt()
    expect(prompt).toContain('US measurements')
    expect(prompt).toContain('metric')
    expect(prompt).toContain('cups, tbsp, tsp, oz')
    expect(prompt).toContain('g, ml')
  })

  it('specifies step count requirement', () => {
    const prompt = getBulkRecipesPrompt()
    expect(prompt).toContain('4-8 clear steps')
  })

  it('mentions all meal types', () => {
    const prompt = getBulkRecipesPrompt()
    expect(prompt).toContain('breakfast')
    expect(prompt).toContain('lunch')
    expect(prompt).toContain('dinner')
    expect(prompt).toContain('snack')
  })
})

describe('bulkRecipesOutputSchema', () => {
  const validRecipe = {
    title: 'Test Recipe',
    description: 'A delicious test recipe.',
    ingredients_us: [{ name: 'Flour', quantity: '2', unit: 'cups' }],
    ingredients_metric: [{ name: 'Flour', quantity: '240', unit: 'g' }],
    steps: ['Step 1', 'Step 2', 'Step 3'],
    portions: 4,
  }

  const createValidBulkRecipes = () => {
    const recipes: Record<string, typeof validRecipe> = {}
    for (const meal of MEAL_TYPES) {
      for (const variant of VARIANTS) {
        const key = `${meal}_${variant}`
        recipes[key] = { ...validRecipe, title: `${key} Recipe` }
      }
    }
    return recipes
  }

  it('validates all 12 recipe variants (4 meals × 3 variants)', () => {
    const bulkRecipes = createValidBulkRecipes()
    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(Object.keys(result.data)).toHaveLength(12)
    }
  })

  it('validates breakfast variants', () => {
    const bulkRecipes = createValidBulkRecipes()
    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.breakfast_default).toBeDefined()
      expect(result.data.breakfast_vegetarian).toBeDefined()
      expect(result.data.breakfast_vegan).toBeDefined()
    }
  })

  it('validates lunch variants', () => {
    const bulkRecipes = createValidBulkRecipes()
    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.lunch_default).toBeDefined()
      expect(result.data.lunch_vegetarian).toBeDefined()
      expect(result.data.lunch_vegan).toBeDefined()
    }
  })

  it('validates dinner variants', () => {
    const bulkRecipes = createValidBulkRecipes()
    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.dinner_default).toBeDefined()
      expect(result.data.dinner_vegetarian).toBeDefined()
      expect(result.data.dinner_vegan).toBeDefined()
    }
  })

  it('validates snack variants', () => {
    const bulkRecipes = createValidBulkRecipes()
    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.snack_default).toBeDefined()
      expect(result.data.snack_vegetarian).toBeDefined()
      expect(result.data.snack_vegan).toBeDefined()
    }
  })

  it('rejects when a required variant is missing', () => {
    const bulkRecipes = createValidBulkRecipes()
    // Intentionally deleting required property
    delete (bulkRecipes as any).breakfast_default

    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)
    expect(result.success).toBe(false)
  })

  it('rejects when a recipe has invalid portions', () => {
    const bulkRecipes = createValidBulkRecipes()
    // Intentionally setting invalid value
    ;(bulkRecipes as any).breakfast_default = { ...validRecipe, portions: 0 }

    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)
    expect(result.success).toBe(false)
  })

  it('rejects when a recipe is missing required fields', () => {
    const bulkRecipes = createValidBulkRecipes()
    // Intentionally setting invalid value
    ;(bulkRecipes as any).lunch_vegetarian = { title: 'Incomplete' }

    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)
    expect(result.success).toBe(false)
  })

  it('rejects when ingredients are missing required properties', () => {
    const bulkRecipes = createValidBulkRecipes()
    // Intentionally setting invalid value (missing unit in ingredient)
    ;(bulkRecipes as any).dinner_vegan = {
      ...validRecipe,
      ingredients_us: [{ name: 'Flour', quantity: '2' }],
    }

    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)
    expect(result.success).toBe(false)
  })

  it('accepts recipes with multiple ingredients', () => {
    const bulkRecipes = createValidBulkRecipes()
    bulkRecipes.snack_default = {
      ...validRecipe,
      ingredients_us: [
        { name: 'Flour', quantity: '2', unit: 'cups' },
        { name: 'Sugar', quantity: '1', unit: 'tbsp' },
        { name: 'Butter', quantity: '1/2', unit: 'cup' },
      ],
      ingredients_metric: [
        { name: 'Flour', quantity: '240', unit: 'g' },
        { name: 'Sugar', quantity: '15', unit: 'g' },
        { name: 'Butter', quantity: '115', unit: 'g' },
      ],
    }

    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)
    expect(result.success).toBe(true)
  })

  it('accepts recipes with multiple steps', () => {
    const bulkRecipes = createValidBulkRecipes()
    bulkRecipes.breakfast_vegan = {
      ...validRecipe,
      steps: [
        'Prepare ingredients',
        'Mix dry ingredients',
        'Add wet ingredients',
        'Cook on medium heat',
        'Flip halfway through',
        'Serve warm',
      ],
    }

    const result = bulkRecipesOutputSchema.safeParse(bulkRecipes)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.breakfast_vegan.steps).toHaveLength(6)
    }
  })
})
