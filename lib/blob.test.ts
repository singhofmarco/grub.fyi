import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { list, put } from '@vercel/blob'
import type { ListBlobResultBlob } from '@vercel/blob'
import {
  getDateKey,
  getRecipesForDate,
  getRecipesForToday,
  recipesExistForDate,
  uploadRecipes,
  uploadImage,
} from '../lib/blob'
import type { RecipesPayload } from '../lib/types'

vi.mock('@vercel/blob', () => ({
  list: vi.fn(),
  put: vi.fn(),
}))

function mockBlob(pathname: string, url: string): ListBlobResultBlob {
  return {
    pathname,
    url,
    downloadUrl: url,
    size: 0,
    uploadedAt: new Date(),
    etag: '',
  }
}

describe('getDateKey', () => {
  it('returns YYYY-MM-DD for the given date', () => {
    expect(getDateKey(new Date('2025-02-08T12:00:00Z'))).toBe('2025-02-08')
    expect(getDateKey(new Date('2024-12-31T23:59:59Z'))).toBe('2024-12-31')
  })

  it('uses current date when no argument is passed', () => {
    const key = getDateKey()
    expect(key).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('getRecipesForDate', () => {
  const originalEnv = process.env
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    process.env = { ...originalEnv, BLOB_READ_WRITE_TOKEN: 'test-token' }
  })

  afterEach(() => {
    process.env = originalEnv
    globalThis.fetch = originalFetch
  })

  it('returns null when BLOB_READ_WRITE_TOKEN is missing', async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN
    const result = await getRecipesForDate('2025-02-08')
    expect(result).toBeNull()
  })

  it('calls list with prefix recipes-{dateKey} and returns payload when blob exists', async () => {
    vi.mocked(list).mockResolvedValue({
      blobs: [mockBlob('recipes-2025-02-08.json', 'https://blob.example/recipes-2025-02-08.json')],
      cursor: undefined,
      hasMore: false,
    })
    const payload = { date: '2025-02-08', recipes: {} }
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => payload,
    })

    const result = await getRecipesForDate('2025-02-08')

    expect(list).toHaveBeenCalledWith({ prefix: 'recipes-2025-02-08' })
    expect(result).toEqual(payload)
  })

  it('returns null when list finds no matching blob', async () => {
    vi.mocked(list).mockResolvedValue({
      blobs: [],
      cursor: undefined,
      hasMore: false,
    })

    const result = await getRecipesForDate('2025-02-08')

    expect(result).toBeNull()
  })

  it('returns null when blob pathname does not match exact file', async () => {
    vi.mocked(list).mockResolvedValue({
      blobs: [mockBlob('recipes-2025-02-08-other.json', 'https://blob.example/x.json')],
      cursor: undefined,
      hasMore: false,
    })

    const result = await getRecipesForDate('2025-02-08')

    expect(result).toBeNull()
  })

  it('returns null when fetch is not ok', async () => {
    vi.mocked(list).mockResolvedValue({
      blobs: [mockBlob('recipes-2025-02-08.json', 'https://blob.example/recipes-2025-02-08.json')],
      cursor: undefined,
      hasMore: false,
    })
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false })

    const result = await getRecipesForDate('2025-02-08')

    expect(result).toBeNull()
  })
})

describe('recipesExistForDate', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv, BLOB_READ_WRITE_TOKEN: 'test-token' }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('returns false when BLOB_READ_WRITE_TOKEN is missing', async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN
    const result = await recipesExistForDate('2025-02-08')
    expect(result).toBe(false)
  })

  it('returns true when recipes blob exists', async () => {
    vi.mocked(list).mockResolvedValue({
      blobs: [mockBlob('recipes-2025-02-08.json', 'https://blob.example/r.json')],
      cursor: undefined,
      hasMore: false,
    })

    const result = await recipesExistForDate('2025-02-08')

    expect(result).toBe(true)
  })

  it('returns false when no recipes blob', async () => {
    vi.mocked(list).mockResolvedValue({
      blobs: [],
      cursor: undefined,
      hasMore: false,
    })

    const result = await recipesExistForDate('2025-02-08')

    expect(result).toBe(false)
  })
})

describe('uploadRecipes', () => {
  it('calls put with correct pathname and JSON body', async () => {
    const payload: RecipesPayload = {
      date: '2025-02-08',
      recipes: {} as RecipesPayload['recipes'],
    }
    vi.mocked(put).mockResolvedValue({
      url: 'https://blob.example/recipes-2025-02-08.json',
      pathname: 'recipes-2025-02-08.json',
    } as Awaited<ReturnType<typeof put>>)

    const result = await uploadRecipes(payload)

    expect(put).toHaveBeenCalledWith(
      'recipes-2025-02-08.json',
      JSON.stringify(payload),
      expect.objectContaining({ access: 'public', addRandomSuffix: false })
    )
    expect(result.url).toBe('https://blob.example/recipes-2025-02-08.json')
  })
})

describe('uploadImage', () => {
  it('calls put with path images/{dateKey}/{meal}-{variant}.webp', async () => {
    vi.mocked(put).mockResolvedValue({
      url: 'https://blob.example/images/2025-02-08/breakfast-default.webp',
      pathname: 'images/2025-02-08/breakfast-default.webp',
    } as Awaited<ReturnType<typeof put>>)
    const buffer = Buffer.from('fake-webp')

    const result = await uploadImage('2025-02-08', 'breakfast', 'default', buffer)

    expect(put).toHaveBeenCalledWith(
      'images/2025-02-08/breakfast-default.webp',
      buffer,
      expect.objectContaining({ access: 'public', addRandomSuffix: false })
    )
    expect(result).toBe('https://blob.example/images/2025-02-08/breakfast-default.webp')
  })
})

describe('getRecipesForToday', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv, BLOB_READ_WRITE_TOKEN: 'test-token' }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('returns today data when getRecipesForDate(today) returns payload', async () => {
    const todayKey = new Date().toISOString().split('T')[0]!
    vi.mocked(list).mockResolvedValue({
      blobs: [
        mockBlob(`recipes-${todayKey}.json`, `https://blob.example/recipes-${todayKey}.json`),
      ],
      cursor: undefined,
      hasMore: false,
    })
    const payload = { date: todayKey, recipes: {} }
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => payload,
    })

    const result = await getRecipesForToday()

    expect(result).toEqual(payload)
  })

  it('falls back to yesterday when today has no recipes', async () => {
    const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().split('T')[0]!
    vi.mocked(list)
      .mockResolvedValueOnce({
        blobs: [],
        cursor: undefined,
        hasMore: false,
      })
      .mockResolvedValueOnce({
        blobs: [
          mockBlob(`recipes-${yesterday}.json`, `https://blob.example/recipes-${yesterday}.json`),
        ],
        cursor: undefined,
        hasMore: false,
      })
    const payload = { date: yesterday, recipes: {} }
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => payload,
    })

    const result = await getRecipesForToday()

    expect(result).toEqual(payload)
  })
})
