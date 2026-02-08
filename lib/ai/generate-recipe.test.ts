import { describe, it, expect, vi, beforeEach } from 'vitest'
import { generateAllRecipes } from './generate-recipe'
import { MEAL_TYPES, VARIANTS } from '../types'
import type { BulkRecipesOutput } from './recipe-schema'

// Mock the AI SDK
vi.mock('ai', () => ({
  generateText: vi.fn(),
  Output: {
    object: vi.fn((config) => config),
  },
}))

vi.mock('@ai-sdk/openai', () => ({
  openai: vi.fn(() => 'mocked-model'),
}))

import { generateText } from 'ai'

describe('generateAllRecipes', () => {
  const mockRecipeOutput = {
    title: 'Test Recipe',
    description: 'A delicious test recipe.',
    ingredients_us: [
      { name: 'Flour', quantity: '2', unit: 'cups' },
      { name: 'Sugar', quantity: '1', unit: 'tbsp' },
    ],
    ingredients_metric: [
      { name: 'Flour', quantity: '240', unit: 'g' },
      { name: 'Sugar', quantity: '15', unit: 'g' },
    ],
    steps: ['Mix ingredients.', 'Cook until done.', 'Serve hot.'],
    portions: 4,
  }

  const createMockBulkRecipes = (): BulkRecipesOutput => {
    const recipes: Partial<BulkRecipesOutput> = {}
    for (const meal of MEAL_TYPES) {
      for (const variant of VARIANTS) {
        const key = `${meal}_${variant}` as keyof BulkRecipesOutput
        recipes[key] = {
          ...mockRecipeOutput,
          title: `${meal} ${variant} Recipe`,
        }
      }
    }
    return recipes as BulkRecipesOutput
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns all 12 recipe variants (4 meals × 3 variants)', async () => {
    const mockBulkRecipes = createMockBulkRecipes()
    vi.mocked(generateText).mockResolvedValue({
      output: mockBulkRecipes,
    } as never)

    const result = await generateAllRecipes()

    expect(result).toBeDefined()
    expect(Object.keys(result)).toHaveLength(12)

    // Verify all meal types and variants are present
    for (const meal of MEAL_TYPES) {
      for (const variant of VARIANTS) {
        const key = `${meal}_${variant}` as keyof BulkRecipesOutput
        expect(result[key]).toBeDefined()
        expect(result[key].title).toContain(meal)
        expect(result[key].title).toContain(variant)
      }
    }
  })

  it('calls generateText with correct model and schema', async () => {
    const mockBulkRecipes = createMockBulkRecipes()
    vi.mocked(generateText).mockResolvedValue({
      output: mockBulkRecipes,
    } as never)

    await generateAllRecipes()

    expect(generateText).toHaveBeenCalledOnce()
    const call = vi.mocked(generateText).mock.calls[0][0]

    expect(call).toMatchObject({
      model: 'mocked-model',
      prompt: expect.stringContaining('Generate a complete day'),
      output: expect.objectContaining({
        name: 'DailyRecipes',
        description: expect.stringContaining('variety and dietary options'),
      }),
    })
  })

  it('includes prompt with variety requirements', async () => {
    const mockBulkRecipes = createMockBulkRecipes()
    vi.mocked(generateText).mockResolvedValue({
      output: mockBulkRecipes,
    } as never)

    await generateAllRecipes()

    const call = vi.mocked(generateText).mock.calls[0][0]
    expect(call.prompt).toContain('maximum diversity')
    expect(call.prompt).toContain('vegetarian')
    expect(call.prompt).toContain('vegan')
    expect(call.prompt).toContain('US measurements')
    expect(call.prompt).toContain('metric')
  })

  it('returns recipes with correct structure', async () => {
    const mockBulkRecipes = createMockBulkRecipes()
    vi.mocked(generateText).mockResolvedValue({
      output: mockBulkRecipes,
    } as never)

    const result = await generateAllRecipes()

    // Check breakfast_default as sample
    expect(result.breakfast_default).toMatchObject({
      title: expect.any(String),
      description: expect.any(String),
      ingredients_us: expect.any(Array),
      ingredients_metric: expect.any(Array),
      steps: expect.any(Array),
      portions: expect.any(Number),
    })

    // Verify ingredients structure
    expect(result.breakfast_default.ingredients_us[0]).toMatchObject({
      name: expect.any(String),
      quantity: expect.any(String),
      unit: expect.any(String),
    })
  })

  it('throws error when AI generation fails', async () => {
    const mockError = new Error('AI service unavailable')
    vi.mocked(generateText).mockRejectedValue(mockError)

    await expect(generateAllRecipes()).rejects.toThrow('AI service unavailable')
  })

  it('returns recipes with portions set to 4', async () => {
    const mockBulkRecipes = createMockBulkRecipes()
    vi.mocked(generateText).mockResolvedValue({
      output: mockBulkRecipes,
    } as never)

    const result = await generateAllRecipes()

    // Verify all recipes have 4 portions
    for (const meal of MEAL_TYPES) {
      for (const variant of VARIANTS) {
        const key = `${meal}_${variant}` as keyof BulkRecipesOutput
        expect(result[key].portions).toBe(4)
      }
    }
  })

  it('returns recipes with both US and metric ingredients', async () => {
    const mockBulkRecipes = createMockBulkRecipes()
    vi.mocked(generateText).mockResolvedValue({
      output: mockBulkRecipes,
    } as never)

    const result = await generateAllRecipes()

    // Check each recipe has both measurement systems
    for (const meal of MEAL_TYPES) {
      for (const variant of VARIANTS) {
        const key = `${meal}_${variant}` as keyof BulkRecipesOutput
        const recipe = result[key]

        expect(recipe.ingredients_us).toBeDefined()
        expect(recipe.ingredients_us.length).toBeGreaterThan(0)
        expect(recipe.ingredients_metric).toBeDefined()
        expect(recipe.ingredients_metric.length).toBeGreaterThan(0)
      }
    }
  })

  it('returns recipes with cooking steps', async () => {
    const mockBulkRecipes = createMockBulkRecipes()
    vi.mocked(generateText).mockResolvedValue({
      output: mockBulkRecipes,
    } as never)

    const result = await generateAllRecipes()

    // Verify all recipes have steps
    for (const meal of MEAL_TYPES) {
      for (const variant of VARIANTS) {
        const key = `${meal}_${variant}` as keyof BulkRecipesOutput
        const recipe = result[key]

        expect(recipe.steps).toBeDefined()
        expect(recipe.steps.length).toBeGreaterThan(0)
        expect(recipe.steps[0]).toBeTypeOf('string')
      }
    }
  })
})
