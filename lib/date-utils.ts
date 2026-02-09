/**
 * Date and time utility functions for displaying time-based information
 */

/**
 * Formats the current date as a readable string (e.g., "Monday, February 9")
 */
export function formatCurrentDate(): string {
  const now = new Date()
  return now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Formats a date key (YYYY-MM-DD) as a readable string
 */
export function formatDateKey(dateKey: string): string {
  const date = new Date(dateKey + 'T00:00:00')
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Gets a short date format (e.g., "Feb 9")
 */
export function formatShortDate(dateKey?: string): string {
  const date = dateKey ? new Date(dateKey + 'T00:00:00') : new Date()
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Checks if a date key (YYYY-MM-DD) is today
 */
export function isToday(dateKey: string): boolean {
  const today = new Date().toISOString().split('T')[0]
  return dateKey === today
}

/**
 * Checks if a date key is yesterday
 */
export function isYesterday(dateKey: string): boolean {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayKey = yesterday.toISOString().split('T')[0]
  return dateKey === yesterdayKey
}

/**
 * Calculates time remaining until midnight (next day)
 * Returns an object with hours and minutes
 */
export function getTimeUntilMidnight(): { hours: number; minutes: number; seconds: number } {
  const now = new Date()
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  const diff = midnight.getTime() - now.getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)
  return { hours, minutes, seconds }
}

/**
 * Formats time until midnight as a readable string
 * Returns "Xh Ym" format, or "Xm" if less than an hour
 */
export function formatTimeUntilMidnight(): string {
  const { hours, minutes } = getTimeUntilMidnight()
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

/**
 * Cron job is scheduled to run at 5 AM UTC (0 5 * * *)
 * This corresponds to midnight EST (UTC-5) during standard time
 * Checks if we're past the scheduled time (5 AM UTC) for today
 */
export function isPastScheduledTime(): boolean {
  const now = new Date()
  const utcHour = now.getUTCHours()
  const utcMinutes = now.getUTCMinutes()

  // If it's past 5 AM UTC, recipes should have been generated
  return utcHour > 5 || (utcHour === 5 && utcMinutes > 0)
}

/**
 * Checks if recipes are delayed - meaning it's past the scheduled time (5 AM UTC)
 * but we're still showing yesterday's recipes
 */
export function areRecipesDelayed(dateKey: string | undefined): boolean {
  if (!dateKey) return false
  if (isToday(dateKey)) return false // If showing today's recipes, not delayed
  return isPastScheduledTime() && isYesterday(dateKey)
}
