import { describe, it, expect, vi, beforeEach } from 'vitest'
import { generateAndOptimizeRecipeImage } from './generate-recipe-image'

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
      ingredients: [
        { name: 'Sourdough', quantity: '2', unit: 'slices' },
        { name: 'Avocado', quantity: '1', unit: 'ripe' },
      ],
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
      ingredients: [
        { name: 'Spaghetti', quantity: '200', unit: 'g' },
        { name: 'Tomato', quantity: '2', unit: 'cups' },
        { name: 'Basil', quantity: '1', unit: 'bunch' },
      ],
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
      ingredients: [{ name: 'Egg', quantity: '1', unit: '' }],
    })

    expect(Buffer.isBuffer(result)).toBe(true)
    expect(result).toEqual(mockOptimizedBuffer)
  })
})
