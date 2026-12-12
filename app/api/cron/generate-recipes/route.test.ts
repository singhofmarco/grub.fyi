import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { GET } from './route'

const mockRecipeOutput = {
  title: 'Test Recipe',
  description: 'A test recipe.',
  ingredients_us: [{ name: 'Flour', quantity: '1', unit: 'cup' }],
  ingredients_metric: [{ name: 'Flour', quantity: '120', unit: 'g' }],
  steps: ['Step 1'],
  portions: 2,
}

const MEAL_VARIANT_KEYS = [
  'breakfast_default',
  'breakfast_vegetarian',
  'breakfast_vegan',
  'lunch_default',
  'lunch_vegetarian',
  'lunch_vegan',
  'dinner_default',
  'dinner_vegetarian',
  'dinner_vegan',
  'snack_default',
  'snack_vegetarian',
  'snack_vegan',
] as const

function mockBulkRecipes() {
  return Object.fromEntries(
    MEAL_VARIANT_KEYS.map((key) => [key, { ...mockRecipeOutput, title: `${key} Recipe` }])
  ) as Record<(typeof MEAL_VARIANT_KEYS)[number], typeof mockRecipeOutput>
}

vi.mock('@/lib/blob', () => ({
  getDateKey: vi.fn(() => '2025-02-08'),
  recipesExistForDate: vi.fn(),
  uploadRecipes: vi.fn(),
  uploadImage: vi.fn(),
}))

vi.mock('@/lib/ai/generate-recipe-image', () => ({
  generateAndOptimizeRecipeImage: vi.fn(),
}))

vi.mock('@/lib/ai/generate-recipe', () => ({
  generateAllRecipes: vi.fn(),
}))

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}))

import { recipesExistForDate, uploadRecipes, uploadImage } from '@/lib/blob'
import { revalidatePath } from 'next/cache'
import { generateAndOptimizeRecipeImage } from '@/lib/ai/generate-recipe-image'
import { generateAllRecipes } from '@/lib/ai/generate-recipe'

describe('GET /api/cron/generate-recipes', () => {
  const originalEnv = process.env
  const CRON_SECRET = 'test-cron-secret'

  beforeEach(() => {
    process.env = { ...originalEnv }
    vi.clearAllMocks()
    vi.mocked(recipesExistForDate).mockResolvedValue(false)
    vi.mocked(generateAllRecipes).mockResolvedValue(mockBulkRecipes() as never)
    vi.mocked(generateAndOptimizeRecipeImage).mockResolvedValue(Buffer.from('image'))
    vi.mocked(uploadImage).mockResolvedValue('https://blob.example/image.webp')
    vi.mocked(uploadRecipes).mockResolvedValue({ url: 'https://blob.example/recipes.json' })
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('returns 404 in demo mode without generating anything', async () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = 'true'
    process.env.CRON_SECRET = CRON_SECRET
    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)
    expect(response.status).toBe(404)
    expect(generateAllRecipes).not.toHaveBeenCalled()
    expect(generateAndOptimizeRecipeImage).not.toHaveBeenCalled()
    expect(uploadRecipes).not.toHaveBeenCalled()
  })

  it('returns 401 without Authorization header', async () => {
    const request = new Request('http://localhost:3000/api/cron/generate-recipes')
    const response = await GET(request)
    expect(response.status).toBe(401)
    const body = await response.json()
    expect(body).toEqual({ error: 'Unauthorized' })
  })

  it('returns 401 with wrong Bearer token', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: 'Bearer wrong-secret' },
    })
    const response = await GET(request)
    expect(response.status).toBe(401)
    const body = await response.json()
    expect(body).toEqual({ error: 'Unauthorized' })
  })

  it('returns 200 with correct Authorization and mocks', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.ok).toBe(true)
    expect(body.message).toBe('Recipes generated and uploaded')
    expect(body.date).toBe('2025-02-08')

    expect(recipesExistForDate).toHaveBeenCalledWith('2025-02-08')
    expect(generateAllRecipes).toHaveBeenCalled()
    expect(generateAndOptimizeRecipeImage).toHaveBeenCalled()
    expect(uploadImage).toHaveBeenCalled()
    expect(uploadRecipes).toHaveBeenCalled()
    expect(revalidatePath).toHaveBeenCalledWith('/')
  })

  it('calls revalidatePath after successful upload', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'
    vi.mocked(revalidatePath).mockClear()

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(revalidatePath).toHaveBeenCalledTimes(1)
    expect(revalidatePath).toHaveBeenCalledWith('/')
  })

  it('returns early with success if recipes already exist for date', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    vi.mocked(recipesExistForDate).mockResolvedValue(true)

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.ok).toBe(true)
    expect(body.message).toBe('Recipes already exist for today')
    expect(body.date).toBe('2025-02-08')

    // Should not call generation functions
    expect(generateAllRecipes).not.toHaveBeenCalled()
    expect(generateAndOptimizeRecipeImage).not.toHaveBeenCalled()
    expect(uploadRecipes).not.toHaveBeenCalled()
  })

  it('returns 500 when bulk recipe generation fails', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'

    const error = new Error('OpenAI API timeout')
    vi.mocked(generateAllRecipes).mockRejectedValue(error)

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body.error).toBe('Bulk recipe generation failed')
    expect(body.cause).toBe('OpenAI API timeout')
  })

  it('returns 500 when image generation fails for a recipe', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'

    const error = new Error('Image generation timeout')
    vi.mocked(generateAndOptimizeRecipeImage).mockRejectedValue(error)

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body.error).toBe('Image generation failed')
    expect(body.mealType).toBe('breakfast')
    expect(body.variant).toBe('default')
    expect(body.cause).toBe('Image generation timeout')
  })

  it('returns 500 when recipe upload fails', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'

    const error = new Error('Blob storage unavailable')
    vi.mocked(uploadRecipes).mockRejectedValue(error)

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body.error).toBe('Upload failed')
    expect(body.cause).toBe('Blob storage unavailable')
  })

  it('generates images for all 12 recipe variants', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(200)
    // 12 calls: 4 meals × 3 variants
    expect(generateAndOptimizeRecipeImage).toHaveBeenCalledTimes(12)
    expect(uploadImage).toHaveBeenCalledTimes(12)
  })

  it('calls image generator with title and ingredients for each recipe', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'

    const bulkRecipes = mockBulkRecipes()
    vi.mocked(generateAllRecipes).mockResolvedValue(bulkRecipes as never)

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    await GET(request)

    expect(generateAndOptimizeRecipeImage).toHaveBeenCalledTimes(12)
    for (const key of MEAL_VARIANT_KEYS) {
      const recipe = bulkRecipes[key]
      expect(generateAndOptimizeRecipeImage).toHaveBeenCalledWith({
        title: recipe.title,
        ingredients: recipe.ingredients_us,
      })
    }
  })

  it('uploads recipes with correct structure', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(uploadRecipes).toHaveBeenCalledOnce()

    const uploadCall = vi.mocked(uploadRecipes).mock.calls[0][0]
    expect(uploadCall).toMatchObject({
      date: '2025-02-08',
      recipes: expect.objectContaining({
        breakfast: expect.any(Object),
        lunch: expect.any(Object),
        dinner: expect.any(Object),
        snack: expect.any(Object),
      }),
    })

    // Verify each meal has all variants
    expect(uploadCall.recipes.breakfast).toHaveProperty('default')
    expect(uploadCall.recipes.breakfast).toHaveProperty('vegetarian')
    expect(uploadCall.recipes.breakfast).toHaveProperty('vegan')
  })

  it('includes image URLs in uploaded recipes', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'

    vi.mocked(uploadImage).mockResolvedValue('https://blob.example/test-image.webp')

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(uploadRecipes).toHaveBeenCalledOnce()

    const uploadCall = vi.mocked(uploadRecipes).mock.calls[0][0]
    expect(uploadCall.recipes.breakfast.default.image_url).toBe(
      'https://blob.example/test-image.webp'
    )
  })

  it('handles non-Error exceptions in bulk generation', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'

    vi.mocked(generateAllRecipes).mockRejectedValue('String error')

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body.error).toBe('Bulk recipe generation failed')
    expect(body.cause).toBe('String error')
  })

  it('handles non-Error exceptions in image generation', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'

    vi.mocked(generateAndOptimizeRecipeImage).mockRejectedValue('Image service down')

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body.error).toBe('Image generation failed')
    expect(body.cause).toBe('Image service down')
  })

  it('does not call revalidatePath on failure', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-token'
    process.env.OPENAI_API_KEY = 'test-openai-key'
    vi.mocked(revalidatePath).mockClear()

    vi.mocked(generateAllRecipes).mockRejectedValue(new Error('Generation failed'))

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)

    expect(response.status).toBe(500)
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})
