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

vi.mock('@/lib/blob', () => ({
  getDateKey: vi.fn(() => '2025-02-08'),
  recipesExistForDate: vi.fn(),
  uploadRecipes: vi.fn(),
  uploadImage: vi.fn(),
}))

vi.mock('@/lib/ai/generate-recipe', () => ({
  generateRecipe: vi.fn(),
}))

vi.mock('@/lib/ai/generate-recipe-image', () => ({
  generateAndOptimizeRecipeImage: vi.fn(),
}))

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}))

import { recipesExistForDate, uploadRecipes, uploadImage } from '@/lib/blob'
import { revalidatePath } from 'next/cache'
import { generateRecipe } from '@/lib/ai/generate-recipe'
import { generateAndOptimizeRecipeImage } from '@/lib/ai/generate-recipe-image'

describe('GET /api/cron/generate-recipes', () => {
  const originalEnv = process.env
  const CRON_SECRET = 'test-cron-secret'

  beforeEach(() => {
    process.env = { ...originalEnv }
    vi.mocked(recipesExistForDate).mockResolvedValue(false)
    vi.mocked(generateRecipe).mockResolvedValue(mockRecipeOutput as never)
    vi.mocked(generateAndOptimizeRecipeImage).mockResolvedValue(Buffer.from('image'))
    vi.mocked(uploadImage).mockResolvedValue('https://blob.example/image.webp')
    vi.mocked(uploadRecipes).mockResolvedValue({ url: 'https://blob.example/recipes.json' })
  })

  afterEach(() => {
    process.env = originalEnv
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

  it('returns 500 when required env vars are missing', async () => {
    process.env.CRON_SECRET = CRON_SECRET
    delete process.env.BLOB_READ_WRITE_TOKEN
    delete process.env.OPENAI_API_KEY

    const request = new Request('http://localhost:3000/api/cron/generate-recipes', {
      headers: { authorization: `Bearer ${CRON_SECRET}` },
    })
    const response = await GET(request)
    expect(response.status).toBe(500)
    const body = await response.json()
    expect(body.error).toBe('Server misconfiguration')
    expect(body.missingEnv).toEqual(
      expect.arrayContaining(['BLOB_READ_WRITE_TOKEN', 'OPENAI_API_KEY'])
    )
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
    expect(generateRecipe).toHaveBeenCalled()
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
})
