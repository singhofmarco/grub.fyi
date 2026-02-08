import { list, put } from '@vercel/blob'
import type { MealType, RecipesPayload, Variant } from './types'

export function getDateKey(date: Date = new Date()): string {
  return date.toISOString().split('T')[0]!
}

/**
 * Fetches recipes for a given date from Blob storage.
 * Uses list() to find the recipes-YYYY-MM-DD.json blob and fetches its URL.
 * Returns null if BLOB_READ_WRITE_TOKEN is missing (e.g. at build time) or on error.
 */
export async function getRecipesForDate(dateKey: string): Promise<RecipesPayload | null> {
  if (process.env.NODE_ENV === 'development') {
    try {
      const fs = await import('fs/promises')
      const path = await import('path')
      const filePath = path.join(process.cwd(), 'data', `recipes-${dateKey}.json`)
      const data = await fs.readFile(filePath, 'utf-8')
      return JSON.parse(data) as RecipesPayload
    } catch (error) {
      console.log(`No local data found for ${dateKey}`)
      return null
    }
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) return null
  try {
    const prefix = `recipes-${dateKey}`
    const { blobs } = await list({ prefix })
    const blob = blobs.find((b) => b.pathname === `${prefix}.json`)
    if (!blob?.url) return null
    const response = await fetch(blob.url)
    if (!response.ok) return null
    return (await response.json()) as RecipesPayload
  } catch {
    return null
  }
}

/**
 * Fetches today's recipes, or yesterday's as fallback if today's don't exist yet.
 */
export async function getRecipesForToday(): Promise<RecipesPayload | null> {
  const today = getDateKey()
  const data = await getRecipesForDate(today)
  if (data) return data
  const yesterday = getDateKey(new Date(Date.now() - 86400 * 1000))
  return getRecipesForDate(yesterday)
}

/**
 * Checks whether recipes for the given date already exist in Blob (idempotent cron).
 * Returns false if BLOB_READ_WRITE_TOKEN is missing.
 */
export async function recipesExistForDate(dateKey: string): Promise<boolean> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return false
  const prefix = `recipes-${dateKey}`
  const { blobs } = await list({ prefix })
  return blobs.some((b) => b.pathname === `${prefix}.json`)
}

/**
 * Uploads the full recipes payload as recipes-YYYY-MM-DD.json.
 */
export async function uploadRecipes(payload: RecipesPayload): Promise<{ url: string }> {
  const blob = await put(`recipes-${payload.date}.json`, JSON.stringify(payload), {
    access: 'public',
    addRandomSuffix: false,
  })
  return { url: blob.url }
}

/**
 * Uploads an optimized image buffer to Blob at images/YYYY-MM-DD/meal-variant.webp.
 */
export async function uploadImage(
  dateKey: string,
  mealType: MealType,
  variant: Variant,
  buffer: Buffer
): Promise<string> {
  const pathname = `images/${dateKey}/${mealType}-${variant}.webp`
  const blob = await put(pathname, buffer, {
    access: 'public',
    addRandomSuffix: false,
  })
  return blob.url
}
