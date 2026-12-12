import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  DEFAULT_IMAGE_MODEL,
  generateAndOptimizeRecipeImage,
  getImageModelId,
} from './generate-recipe-image'

const mockImageUint8 = new Uint8Array([0x89, 0x50, 0x4e, 0x47])
const mockOptimizedBuffer = Buffer.from('optimized-webp')

vi.mock('ai', () => ({
  generateImage: vi.fn(),
}))

vi.mock('sharp', () => ({
  default: vi.fn(() => ({
    resize: vi.fn().mockReturnThis(),
    webp: vi.fn().mockReturnThis(),
    toBuffer: vi.fn().mockResolvedValue(mockOptimizedBuffer),
  })),
}))

import { generateImage } from 'ai'

describe('generateAndOptimizeRecipeImage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(generateImage).mockResolvedValue({
      image: { uint8Array: mockImageUint8 },
    } as never)
  })

  it('builds prompt with title and ingredients', async () => {
    const result = await generateAndOptimizeRecipeImage({
      title: 'Avocado Toast',
      ingredients: [{ name: 'Sourdough' }, { name: 'Avocado' }],
    })

    expect(generateImage).toHaveBeenCalledTimes(1)
    const call = vi.mocked(generateImage).mock.calls[0][0]
    expect(call.prompt).toBe(
      'Professional food photography of Avocado Toast, featuring Sourdough, Avocado. Appetizing, natural lighting, shallow depth of field, on a clean plate or bowl.'
    )
    expect(result).toEqual(mockOptimizedBuffer)
  })

  it('builds prompt with title only when ingredients are empty', async () => {
    await generateAndOptimizeRecipeImage({
      title: 'Simple Salad',
      ingredients: [],
    })

    expect(generateImage).toHaveBeenCalledTimes(1)
    const call = vi.mocked(generateImage).mock.calls[0][0]
    expect(call.prompt).toBe(
      'Professional food photography of Simple Salad, appetizing, natural lighting, shallow depth of field, on a clean plate or bowl.'
    )
  })

  it('includes all ingredient names in prompt', async () => {
    await generateAndOptimizeRecipeImage({
      title: 'Pasta',
      ingredients: [{ name: 'Spaghetti' }, { name: 'Tomato' }, { name: 'Basil' }],
    })

    const call = vi.mocked(generateImage).mock.calls[0][0]
    expect(call.prompt).toContain('Pasta')
    expect(call.prompt).toContain('Spaghetti')
    expect(call.prompt).toContain('Tomato')
    expect(call.prompt).toContain('Basil')
    expect(call.prompt).toContain('featuring')
  })

  it('returns buffer from sharp optimization', async () => {
    const result = await generateAndOptimizeRecipeImage({
      title: 'Test',
      ingredients: [{ name: 'Egg' }],
    })

    expect(Buffer.isBuffer(result)).toBe(true)
    expect(result).toEqual(mockOptimizedBuffer)
  })
})

describe('getImageModelId', () => {
  const original = process.env.OPENAI_IMAGE_MODEL

  afterEach(() => {
    if (original === undefined) delete process.env.OPENAI_IMAGE_MODEL
    else process.env.OPENAI_IMAGE_MODEL = original
  })

  it('defaults to gpt-image-2', () => {
    delete process.env.OPENAI_IMAGE_MODEL
    expect(getImageModelId()).toBe(DEFAULT_IMAGE_MODEL)
    expect(DEFAULT_IMAGE_MODEL).toBe('gpt-image-2')
  })

  it('uses OPENAI_IMAGE_MODEL when set', () => {
    process.env.OPENAI_IMAGE_MODEL = 'gpt-image-2.6-flare'
    expect(getImageModelId()).toBe('gpt-image-2.6-flare')
  })
})
